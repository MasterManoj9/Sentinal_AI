import secrets
from fastapi.testclient import TestClient
from sentinel_ai.main import app
from unittest.mock import patch


def account():
    c = TestClient(app)
    cred = dict(name=secrets.token_hex(6), password=secrets.token_hex(12))
    t = c.post("/auth/register", json=cred).json()["token"]
    c.headers["Authorization"] = "Bearer " + t
    return c


def test_scope():
    c = account()
    assert TestClient(app).get("/audit/recent").status_code == 401
    with patch("sentinel_ai.prime.route") as send:
        assert (
            c.post("/chat", json={"message": "password=synthetic"}).json()["decision"]
            == "BLOCK"
        )
        send.assert_not_called()
    assert "synthetic" not in c.get("/audit/recent").text
    assert account().get("/audit/recent").json()["count"] == 0
    c.post("/logout")
    assert c.get("/me").status_code == 401


def test_paths():
    c = account()
    for q, a in [
        ("hello", "ALLOW"),
        ("demo@example.org demo@example.org", "REDACT"),
        ("confidential design", "LOCAL_ONLY"),
        ("possibly sensitive record", "REVIEW"),
    ]:
        with patch("httpx.post", side_effect=TimeoutError):
            result = c.post("/query", json={"query": q}).json()
        assert result["decision"] == a
        if a in ("ALLOW", "REDACT"):
            assert result["payload"]["prompt"] == result["protected"]
            assert "demo@" not in result["protected"]
        else:
            assert not result["payload"]
    assert c.get("/audit/verify").json()["verified"]


def test_documents():
    c = account()
    assert c.post("/inspect", files={"file": b"%PDF-bad"}).status_code == 422
    r = c.post("/inspect", files={"file": b"demo@example.org"}).json()
    assert "demo@" not in r[0]["protected"]


def test_policy():
    c = account()
    p = dict(rules=[dict(entity="employee", decision="REVIEW")])
    assert c.post("/policies/simulate", json=p).json()[0]["decision"] == "REVIEW"
    assert c.get("/policies").json() == []
    assert c.post("/policies/publish", json=p).is_success
    assert c.post("/query", json={"query": "EMP-0001"}).json()["decision"] == "REVIEW"
    i = c.get("/cases/review_requests").json()[0]["id"]
    assert c.post(
        f"/cases/review_requests/{i}", json=dict(status="REJECTED", note="restricted")
    ).is_success


def test_tamper():
    from sentinel_ai.store import db

    c = account()
    c.post("/query", json={"query": "hello"})
    org = c.get("/me").json()["org"]
    with db() as conn:
        conn.execute("update audit_events set data='{}' where org=?", (org,))
    assert c.get("/audit/verify").json() == {"verified": False}


def test_permissions_and_recovery():
    c = account()
    cred = dict(name=secrets.token_hex(8), password=secrets.token_hex(12))
    assert c.post("/members/employee", json=cred).is_success
    e = TestClient(app)
    e.headers["Authorization"] = (
        "Bearer " + e.post("/auth/login", json=cred).json()["token"]
    )
    assert e.get("/audit/stats").status_code == 403
    assert e.post("/policies/publish", json={"rules": []}).status_code == 403
    assert e.post("/members/admin", json=cred).status_code == 403
    code = e.post("/recovery-code").json()["one_time_code"]
    reset = dict(cred, code=code, password=secrets.token_hex(16))
    assert e.post("/reset", json=reset).is_success
    assert e.post("/reset", json=reset).status_code == 401
    assert e.get("/me").status_code == 401


def test_concurrent():
    from concurrent.futures import ThreadPoolExecutor

    c = account()
    with ThreadPoolExecutor(4) as pool:
        assert all(
            pool.map(
                lambda i: c.post("/query", json={"query": "hello"}).is_success, range(8)
            )
        )
    assert c.get("/audit/recent").json()["count"] == 8
    assert c.get("/audit/verify").json()["verified"]


def test_unknown_destination():
    c = account()
    with patch("sentinel_ai.prime.route") as send:
        x = c.post(
            "/query", json={"query": "hello", "requested_model": "foreign"}
        ).json()
        assert x["decision"] == "BLOCK" and "foreign" not in str(x)
        send.assert_not_called()


def test_notify():
    from sentinel_ai.sdk import notify

    records = []
    notify({"risk": "high", "note": "private"}, records.append)
    assert records == [{"event": "incident", "severity": "high"}]


def test_demo():
    c = account()
    assert list(c.get("/demo").json()["summary"].values()) == [
        "BLOCK",
        "REDACT",
        "BLOCK",
    ]
    with patch("sentinel_ai.prime.detect_phi", side_effect=TimeoutError):
        assert c.post("/query", json={"query": "hello"}).json()["state"] == "TIMEOUT"


def test_docx():
    from docx import Document
    import io

    d = Document()
    d.add_paragraph("Contact demo@example.org")
    b = io.BytesIO()
    d.save(b)
    c = account()
    r = c.post("/inspect", files={"file": b.getvalue()})
    assert r.is_success and "demo@" not in r.text


def test_guest_no_live_calls_or_storage(monkeypatch):
    c = TestClient(app)
    monkeypatch.setenv("SENTINEL_MODE", "production")
    monkeypatch.setenv("ENABLE_CASCADE", "yes")
    with (
        patch("sentinel_ai.prime.route") as route,
        patch("sentinel_ai.main.db") as database,
    ):
        for query, action in [
            ("hello", "ALLOW"),
            ("Email demo@example.org", "REDACT"),
            ("password=demo", "BLOCK"),
            ("confidential memo", "LOCAL_ONLY"),
            ("possibly sensitive file", "REVIEW"),
        ]:
            result = c.post("/guest/query", json={"query": query}).json()
            assert result["decision"] == action
            assert "audit_id" not in result
            if action in ["ALLOW", "REDACT"]:
                assert result["payload"]["prompt"] == result["protected"]
                assert "demo@" not in str(result)
            else:
                assert result["payload"] is None
        assert (
            c.post("/guest/query", json={"query": "hello", "restore": True}).status_code
            == 422
        )
        assert (
            c.post(
                "/guest/query", json={"query": "password=example", "support": True}
            ).json()["decision"]
            == "BLOCK"
        )
        assert c.post("/guest/query", json={"query": "x" * 1601}).status_code == 422
        route.assert_not_called()
        database.assert_not_called()
    assert c.post("/query", json={"query": "hello"}).status_code == 401


def test_missing_auth_before_private_storage():
    with patch("sentinel_ai.main.db") as database:
        assert TestClient(app).get("/audit/recent").status_code == 401
        database.assert_not_called()


def test_tools_and_prime_require_signin():
    guest = TestClient(app)
    assert guest.get("/assets/results.json").status_code == 404
    assert guest.get("/evaluation").status_code == 401
    assert guest.post("/chat", json={"message": "hello"}).status_code == 401
    with patch("sentinel_ai.main.Prime") as engine:
        r = guest.post("/guest/query", json={"query": "hello", "support": True}).json()
        assert r["response"] == "Please sign in to use PRIME."
        engine.assert_not_called()
    c = account()
    assert "hybrid" in c.get("/evaluation").json()["test"]
    assert (
        "audit record" in c.post("/chat", json={"message": "audit"}).json()["response"]
    )


def test_google_identity(monkeypatch):
    c = TestClient(app)
    monkeypatch.delenv("GOOGLE_CLIENT_ID", raising=False)
    assert c.post("/auth/google", json={"credential": "fake"}).status_code == 503
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "unit-test")
    with patch("google.oauth2.id_token.verify_oauth2_token", side_effect=ValueError):
        assert c.post("/auth/google", json={"credential": "fake"}).status_code == 401
    with patch(
        "google.oauth2.id_token.verify_oauth2_token",
        return_value={"sub": "example-owner"},
    ) as check:
        ids = []
        for _ in range(2):
            t = c.post("/auth/google", json={"credential": "synthetic"}).json()["token"]
            ids.append(
                c.get("/me", headers={"Authorization": "Bearer " + t}).json()["id"]
            )
        assert check.call_args.args[2] == "unit-test" and ids[0] == ids[1]


def test_workspace_and_document_limits():
    c = account()
    assert TestClient(app).get("/workspace/status").status_code == 401
    assert c.get("/workspace/status").json()["database"] in {"PostgreSQL", "SQLite"}
    body = ("Example sentence. " * 1050 + "Email demo@example.org").encode()
    result = c.post("/inspect", files={"file": ("example.txt", body)})
    assert result.status_code == 200
    assert len(result.json()) >= 2
    assert c.get("/audit/verify").json()["verified"]
    assert c.get("/audit/recent").json()["count"] == len(result.json())
    assert "demo@example.org" not in result.json()[-1]["protected"]
    for data, code in [(b"", 422), (b"a\0b", 422), (b"x"*5000001, 413)]:
        assert c.post("/inspect", files={"file": ("example.txt", data)}).status_code == code
