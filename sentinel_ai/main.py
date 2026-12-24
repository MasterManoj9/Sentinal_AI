from sentinel_ai import __version__
# sentinel_ai/main.py
# FastAPI application for Sentinel AI.
# Exposes the Prime compliance gate as a REST API with endpoints for
# query processing, audit retrieval, health checks, and demo scenarios.

import os
from collections import OrderedDict

from fastapi import FastAPI, Request, Depends, Header
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel, Field, ConfigDict
from sentinel_ai.prime import Prime
from sentinel_ai.scenarios import run_all_scenarios
from sentinel_ai.store import (
    KEY,
    POSTGRES_URL,
    db,
    rows,
    save,
    verify,
    MODE,
    ROLES,
    require,
    digest,
    password,
    time,
    secrets,
    sqlite3,
    hmac,
    HTTPException,
    json,
)
from pathlib import Path

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in os.getenv("TRUSTED_ORIGINS","").split(",") if o.strip().startswith(("https://","http://localhost:", "http://127.0.0.1:"))],
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)
root = Path(__file__).resolve().parent.parent
app.mount("/assets", StaticFiles(directory=root / "static"))


# Per-process ceiling on costly signup, login and anonymous checks.
_attempts = OrderedDict()


def rate_limited(request):
    if MODE == "testing" or not request.client:
        return False
    path = request.url.path
    if path not in {
        "/auth/login",
        "/auth/register",
        "/auth/google",
        "/reset",
        "/invitations/accept",
        "/guest/query",
    }:
        return False
    key = (request.client.host, path, int(time.monotonic() // 60))
    _attempts[key] = _attempts.get(key, 0) + 1
    if len(_attempts) > 10000:
        _attempts.popitem(last=False)
    return _attempts[key] > (90 if path == "/guest/query" else 12)


@app.middleware("http")
async def guard(request: Request, call_next):
    try:
        if request.method == "POST":
            if rate_limited(request):
                return JSONResponse({"detail": "Try again in a minute"}, 429)
            limit = 5100000 if request.url.path == "/inspect" else 65536
            if (
                "content-length" not in request.headers
                or "transfer-encoding" in request.headers
                or not 0 <= int(request.headers["content-length"]) <= limit
            ):
                return JSONResponse({}, 413)
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["X-Frame-Options"] = "DENY"
        return response
    except Exception:
        return JSONResponse({"detail": "Service unavailable"}, 503)


@app.exception_handler(RequestValidationError)
async def invalid(request, exc):
    return JSONResponse({"detail": "Invalid input"}, 422)


@app.get("/")
def ui():
    return FileResponse(root / "static" / "index.html")


@app.get("/health")
def health():
    return dict(
        status="ok",
        agent="PRIME",
        project="Sentinel AI",
        google_client_id=os.getenv("GOOGLE_CLIENT_ID", ""),
        temporary_storage=not POSTGRES_URL and os.getenv("TEMPORARY_STORAGE") == "yes",
        version=__version__,
        guest_demo=True,
        mock_inference=MODE in ("demo", "testing", "development")
        or os.getenv("MOCK_INFERENCE") == "yes",
        workspace_ready=len(KEY) >= 32,
        signup=MODE in ("demo", "testing", "development")
        or os.getenv("REGISTRATION") == "enabled",
        mode=MODE,
        context="spaCy required"
        if os.getenv("LOCAL_NER") == "spacy"
        else "local rule-based only",
        hindsight=False,
        cascadeflow=os.getenv("ENABLE_CASCADE") == "yes" and MODE == "production",
        policy_framework="HIPAA",
    )


class Credentials(BaseModel):
    name: str = Field(
        pattern=r"^[\p{L}\p{N}_-][\p{L}\p{M}\p{N} _.-]{0,46}[\p{L}\p{M}\p{N}_-]$"
    )
    password: str = Field(min_length=12, max_length=128)


def member(c, cred, org, role):
    uid = secrets.token_hex(16)
    try:
        c.execute(
            "insert into organization_members values(?,?,?,?,?)",
            (uid, org, cred.name, password(cred.password, uid), role),
        )
    except sqlite3.IntegrityError:
        raise HTTPException(409, "Account unavailable")
    return uid


def issue_session(c, uid):
    check_active(c, uid)
    token = secrets.token_urlsafe(40)
    c.execute("delete from sessions where expires<?", (time.time(),))
    c.execute(
        "insert into sessions values(?,?,?)",
        (digest(token), uid, time.time() + 3600),
    )
    return {"token": token}


class GoogleCredential(BaseModel):
    credential: str = Field(min_length=1, max_length=8192)


def verify_google(token, client_id):
    from google.oauth2.id_token import verify_oauth2_token
    from google.auth.transport.requests import Request as GoogleRequest

    try:
        claims = verify_oauth2_token(token, GoogleRequest(), client_id)
    except Exception:
        raise HTTPException(401, "Google verification failed") from None
    require(bool(claims.get("sub")), 401)
    return claims["sub"]


@app.post("/auth/google")
def google_login(body: GoogleCredential):
    client_id = os.getenv("GOOGLE_CLIENT_ID")
    require(client_id, 503)
    identity = digest(verify_google(body.credential, client_id))
    with db() as c:
        existing = c.execute(
            "select member from google_accounts where subject=?", (identity,)
        ).fetchone()
        if existing:
            return issue_session(c, existing["member"])
        require(health()["signup"])
        org = secrets.token_hex(16)
        c.execute("insert into organizations values(?)", (org,))
        uid = secrets.token_hex(16)
        # Reserved namespace prevents matching Google accounts to local names or emails.
        c.execute(
            "insert into organization_members values(?,?,?,?,?)",
            (uid, org, "Google:" + uid[:12], "", "owner"),
        )
        c.execute("insert into google_accounts values(?,?)", (identity, uid))
        return issue_session(c, uid)


@app.post("/auth/{action}")
def auth(action: str, cred: Credentials):
    with db() as c:
        if action == "register":
            require(
                MODE in ("testing", "development", "demo")
                or os.getenv("REGISTRATION") == "enabled"
            )
            org = secrets.token_hex(16)
            c.execute("insert into organizations values(?)", (org,))
            uid = member(c, cred, org, "owner")
        else:
            require(action == "login")
            r = c.execute(
                "select * from organization_members where name=?", (cred.name,)
            ).fetchone()
            require(
                r
                and hmac.compare_digest(
                    password(cred.password, r["id"]), r["password"]
                ),
                401,
            )
            uid = r["id"]
        return issue_session(c, uid)


def session(authorization: str = Header("")):
    require(authorization.startswith("Bearer ") and len(authorization) > 7, 401)
    with db() as c:
        r = c.execute(
            "select id,org,name,role from organization_members join sessions on member=id where token=? and expires>?",
            (digest(authorization.removeprefix("Bearer ")), time.time()),
        ).fetchone()
        require(r, 401)
        check_active(c, r["id"])
        return dict(r)


user = Depends(session)


@app.get("/workspace/status")
def workspace_status(u=user):
    import shutil
    return dict(database="PostgreSQL" if POSTGRES_URL else "SQLite",temporary=health()["temporary_storage"],
        groq=bool(os.getenv("GROQ_API_KEY")), checked=time.time(),
        google=bool(os.getenv("GOOGLE_CLIENT_ID")),ocr=bool(shutil.which("tesseract")),
        mock=health()["mock_inference"],cascade=health()["cascadeflow"],models=Prime(hindsight_enabled=False).config.approved_models)



@app.post("/workspace/check-local")
def check_local(u=user):
    """Probe the fixed loopback service without sending prompts or credentials."""
    import httpx
    require(u["role"] in ROLES[:2])
    started = time.perf_counter()
    try:
        response = httpx.get("http://127.0.0.1:11434/api/tags", timeout=2, trust_env=False)
        models = response.raise_for_status().json()["models"]
        status = "available" if any(m["name"].split(":")[0]=="llama3.1" for m in models) else "connected"
    except Exception:
        status = "unavailable"
    return dict(status=status, checked=time.time(), latency_ms=(time.perf_counter()-started)*1000)


def stored_report():
    try:
        raw = json.loads((root / "sentinel_ai" / "results.json").read_text())
        summary = {k:raw[k] for k in ("date","version") if isinstance(raw[k],str)}
        import re
        require(bool(re.fullmatch(r"synthetic-[0-9.]+",summary["version"])),503)
        summary["date"] = time.strftime("%Y-%m-%d",time.strptime(summary["date"][:10],"%Y-%m-%d"))
        keys = "tp fp tn fn precision recall f1 fpr fnr entity_recall mean_ms median_ms p95_ms policy_accuracy completeness context_preservation routing_accuracy mock_requests exposed blocked_sent local_sent".split()
        def metrics(v):
            return {k:v[k] for k in keys if type(v.get(k)) in (int,float)}
        for split in ("dev","test"):
            summary[split] = {}
            for method in ("baseline","context_rules","hybrid"):
                v = raw[split][method]
                item = metrics(v)
                require(all(k in item for k in ("tp","tn","fp","fn","precision","recall","f1")),503)
                item["groups"] = {g:metrics(x) for g,x in v["groups"].items()
                                  if g in "india health developer finance corporate multilingual mixed clean en hi te".split()}
                summary[split][method] = item
        return summary
    except Exception:
        raise HTTPException(503,"Evaluation unavailable") from None


@app.get("/benchmarks")
def public_metrics():
    return stored_report()


@app.get("/evaluation")
def evaluation(u=user):
    return stored_report()


@app.post("/recovery-code")
def recovery_code(u=user):
    code = secrets.token_urlsafe(32)
    with db() as c:
        c.execute(
            "insert into recovery values(?,?) on conflict(member) do update set code=excluded.code", (u["id"], digest(code))
        )
        c.execute("insert into recovery_expiry values(?,?) on conflict(member) do update set expires=excluded.expires", (u["id"], time.time()+86400*30))
    return {"one_time_code": code}


class Reset(Credentials):
    code: str


@app.post("/reset")
def reset(r: Reset):
    with db() as c:
        member = c.execute(
            "select member from recovery join organization_members on member=id where name=? and code=?",
            (r.name, digest(r.code)),
        ).fetchone()
        require(member, 401)
        uid = member["member"]
        expiry = c.execute("select expires from recovery_expiry where member=?", (uid,)).fetchone()
        require(not expiry or expiry["expires"] > time.time(), 401)
        require(c.execute("delete from recovery where member=? and code=? returning member", (uid,digest(r.code))).fetchone(),401)
        c.execute(
            "update organization_members set password=? where id=?",
            (password(r.password, uid), uid),
        )
        c.execute("delete from sessions where member=?", (uid,))

        return {"reset": True}


@app.get("/me")
def me(u=user):
    return u


@app.post("/logout")
def logout(authorization: str = Header(""), u=user):
    with db() as c:
        c.execute(
            "delete from sessions where token=?",
            (digest(authorization.removeprefix("Bearer ")),),
        )
    return {"signed_out": True}


@app.post("/members/{role}")
def create(role: str, cred: Credentials, u=user):
    require(u["role"] == "owner" and role in ROLES[1:])
    with db() as c:
        return {"id": member(c, cred, u["org"], role)}


@app.get("/members")
def members(u=user):
    require(u["role"] in ROLES[:2])
    with db() as c:
        return [
            dict(r)
            for r in c.execute(
                "select id,name,role,coalesce(state,'active') as state from organization_members left join access_state on member=id where org=?", (u["org"],)
            )
        ]


class GuestPrompt(BaseModel):
    model_config = ConfigDict(extra="forbid")
    query: str = Field(min_length=1, max_length=1600)
    support: bool = False


@app.post("/guest/query")
def guest_query(q: GuestPrompt):
    """Stateless preview. No membership, persistent history, or live inference."""
    from sentinel_ai.router import mock_inference

    require(bool(q.query.strip()), 422)
    if q.support:
        return {
            "decision": "BLOCK",
            "response": "Please sign in to use PRIME.",
            "status": "withheld",
            "payload": None,
        }
    start = time.perf_counter()
    result = Prime(hindsight_enabled=False).process(q.query, "guest", execute=False)
    result.pop("audit_id", None)
    if result["decision"] in ("REDACT", "ALLOW") and result["protected"]:
        before = time.perf_counter()
        result.update(mock_inference(result["protected"]))
        result["timings"]["mock"] = (time.perf_counter()-before)*1000
    elif result["decision"] == "LOCAL_ONLY":
        result.update(
            status="withheld",
            response="Local processing requires a configured workspace. No model was called.",
        )
    result["latency_ms"] = (time.perf_counter()-start)*1000
    return result


class QueryRequest(BaseModel):
    query: str = Field(min_length=1, max_length=10000)
    client_id: str = "self"
    requested_model: str | None = None
    execute: bool = True
    restore: bool = False


def process(q, u):
    return process_many([q], u)[0]


def process_many(queries, u):
    """Use one policy snapshot and commit all sections of an inspection together."""
    require(u["role"] != "auditor")
    org = u["org"]
    with db() as c:
        policies = rows(c, org, "policy_versions")
        policy = next((x for x in policies if x["published"]), {})
        days = policy.get("days", 7)
        c.execute(
            "delete from decision_history where org=? and stamp<?",
            (org, time.time() - 86400 * days),
        )
        history = [
            dict(decision=x["decision"], client_id=u["id"])
            for x in rows(c, org, "decision_history")
            if x["client_id"] == u["id"] and x["state"] == "SENSITIVE"
        ][:5]
    results = []
    events = []
    for q in queries:
        require(not q.restore or u["role"] in ROLES[:2])
        result = Prime(hindsight_enabled=False).process(
            q.query,
            u["id"],
            q.requested_model,
            execute=q.execute,
            role=u["role"],
            restore=q.restore,
            rules=[rule for rule in policy.get("rules", []) if rule.get("enabled",True)],
            history=history if MODE == "production" else [],
        )
        event = {
            k: result[k]
            for k in (
                "audit_id",
                "decision",
                "risk",
                "latency_ms",
                "categories",
                "status",
                "state",
                "reason",
                "entity_count",
                "redacted",
            "model_used",
            )
        }
        event.update(client_id=u["id"], timestamp=time.time(), version=policy.get("id", 0))
        results.append(result)
        events.append(event)
    with db() as c:
        for q, result, event in zip(queries, results, events):
            save(c, org, "audit_events", event)
            if q.execute and policy.get("days", 7):
                save(c, org, "decision_history", event)
            if result["decision"] in ("BLOCK", "REVIEW"):
                save(
                    c,
                    org,
                    "incidents" if result["decision"] == "BLOCK" else "review_requests",
                    dict(event, resolution="PENDING"),
                )
    return results


@app.post("/query")
def query(q: QueryRequest, u=user):
    return process(q, u)


class Chat(BaseModel):
    message: str = Field(min_length=1, max_length=9900)


@app.post("/chat")
def chat(q: Chat, u=user):
    r = process(
        QueryRequest(query="Answer this Sentinel AI privacy gateway FAQ. " + q.message),
        u,
    )
    if r["decision"] in ("ALLOW", "REDACT") and r["status"] in ("mock", "disabled"):
        question = r["protected"].lower()
        r["response"] = next(
            (
                answer
                for term, answer in [
                    ("incident", "Pending cases await review. Investigating records an active investigation. Approval never resends a prompt."),
                    ("metric", "Overview counts request decisions. Current open incidents and reviews are shown separately."),
                    ("integration", "Integrations reports configuration. Only a successful provider call demonstrates connectivity."),
                    ("redact", "Redaction replaces detected values with placeholders. Review the result for omissions."),
                    (
                        "audit",
                        "Guest checks are temporary. Signed-in workspace requests have an audit record that authorized members can verify.",
                    ),
                    (
                        "document",
                        "Open Document Inspector in a signed-in workspace to check extracted text. Only use synthetic documents.",
                    ),
                    (
                        "policy",
                        "Prime checks sensitive data locally. Administrators can simulate and publish stricter rules in Policy Studio.",
                    ),
                    (
                        "local",
                        "Local-only prompts are withheld in the guest demo. Workspaces can use Ollama on the server without a cloud fallback.",
                    ),
                    (
                        "sign",
                        "You can try the guest gate without an account. Sign in for organization policies, documents and audit history.",
                    ),
                ]
                if term in question
            ),
            "I’m PRIME. I check prompts for sensitive data and explain privacy controls. Ask me about audits, documents, policies or local processing.",
        )
        r["status"] = "local FAQ"
    return r


@app.get("/demo")
def demo(u=user):
    require(MODE != "production")
    results = run_all_scenarios()
    return dict(
        status="completed",
        results=results,
        scenarios_run=len(results),
        summary=dict(
            zip(
                [
                    "scenario_1_block_phi",
                    "scenario_2_redact_medical",
                    "scenario_3_attack_noncompliant",
                ],
                [x["decision"] for x in results],
            )
        ),
    )


@app.get("/audit/{view}")
@app.get("/audit/client/{client_id}")
def audit(view: str = "recent", client_id: str = "", limit: int = 100, since: float = 0, until: float = 1e12, offset: int = 0, u=user):
    require(u["role"] != "employee")
    with db() as c:
        if view in ("verify","integrity"):
            valid = verify(c,u["org"])
            if view == "verify":
                return {"verified":valid}
            count = c.execute("select count(*) as n from audit_events where org=?", (u["org"],)).fetchone()["n"]
            return dict(verified=valid, records=count, checked=time.time())
        if view != "stats" and not client_id:
            recent = c.execute(
                "select id,data from audit_events where org=? and stamp>=? and stamp<? order by id desc limit ? offset ?",
                (u["org"],since,until,max(1,min(limit,1000)),max(0,offset)))
            entries = [dict(json.loads(x["data"]),id=x["id"]) for x in recent]
            return dict(entries=entries,count=len(entries))
        data = [dict(json.loads(r["data"]),id=r["id"]) for r in c.execute(
            "select id,data from audit_events where org=? and stamp>=? and stamp<? order by id desc",
            (u["org"],since,until))]
        if view == "stats":
            from collections import Counter
            data = [x for x in data if x["decision"] not in ("POLICY","MEMBERSHIP")]
            pending = sum(x["resolution"]=="PENDING" and x["timestamp"]>time.time()-86400 for x in rows(c,u["org"],"review_requests"))
            active = sum(x["resolution"]!="RESOLVED" for x in rows(c,u["org"],"incidents"))
            day = lambda x: time.strftime("%Y-%m-%d",time.gmtime(x["timestamp"]))
            return dict(
                total_events=len(data), pending=pending, active=active,
                daily=Counter(day(x) for x in data),
                blocks=Counter(day(x) for x in data if x["decision"]=="BLOCK"),
                destinations=Counter(x.get("status","unknown") for x in data),
                recommendations=[
                    "Review repeated " + k + " findings"
                    for k, n in Counter(
                        k for x in data for k in x["categories"]
                    ).items()
                    if n >= 3
                ],
                decisions=Counter(x["decision"] for x in data),
                sensitive=sum(bool(x["categories"]) for x in data),
                entities=Counter(k for x in data for k in x["categories"]),
                mean_ms=sum(x["latency_ms"] for x in data) / max(1, len(data)),
            )
        entries = [x for x in data if not client_id or x["client_id"] == client_id][
            max(0,offset): max(0,offset)+max(1, min(limit, 1000))
        ]
        return dict(entries=entries, count=len(entries))


from fastapi import File, UploadFile


@app.post("/inspect")
def inspect_document(file: UploadFile=File(), u=user):
    from .documents import extract,sections,DocumentError,MAX_BYTES
    require(u["role"]!="auditor")
    if file.size and file.size>MAX_BYTES:raise HTTPException(413,"Choose a file of 5 MB or less.")
    try:
        if Path(file.filename or "").suffix.lower() not in {"",".pdf",".docx",".csv",".txt",".jpg",".jpeg",".png"}:
            raise DocumentError("Unsupported file type.")
        pages=extract(file.file.read(MAX_BYTES+1))
        parts=[(i,part) for i,page in enumerate(pages,1) for part in sections(page)]
    except DocumentError as exc:
        raise HTTPException(422,str(exc)) from None
    except Exception:
        raise HTTPException(422,"Unable to read the file. Check the format, encoding or password protection.") from None
    finally:
        file.file.close()
    queries = [QueryRequest(query=text, execute=False) for _, text in parts]
    results = process_many(queries, u)
    return [dict(result, page=i) for (i, _), result in zip(parts, results)]


from typing import Literal


class Rule(BaseModel):
    model_config = ConfigDict(extra="forbid")
    entity: str = Field(pattern="^[a-z_]{2,32}$")
    decision: Literal["BLOCK", "REVIEW", "LOCAL_ONLY", "REDACT"]
    role: Literal["*", "owner", "admin", "employee", "analyst"] = "*"
    priority: int = 0
    enabled: bool = True


class Policy(BaseModel):
    model_config = ConfigDict(extra="forbid")
    rules: list[Rule] = Field(max_length=100)
    days: int = Field(default=7, ge=0, le=90)


@app.get("/policies")
def versions(u=user):
    with db() as c:
        return rows(c, u["org"], "policy_versions")


@app.post("/policies/{action}")
def update(action: Literal["draft", "publish", "simulate"], p: Policy, u=user):
    require(u["role"] in ROLES[:2])
    rules = sorted(
        [r.model_dump() for r in p.rules if r.enabled],
        key=lambda r: (
            -r["priority"],
            ["BLOCK", "REVIEW", "LOCAL_ONLY", "REDACT"].index(r["decision"]),
        ),
    )
    seen = {}
    for rule in rules:
        key = (rule["entity"], rule["role"], rule["priority"])
        require(seen.setdefault(key,rule["decision"]) == rule["decision"],422)
    if action == "simulate":
        return [
            Prime().process(
                t, "simulation", execute=False, rules=rules, role="employee"
            )
            for t in (
                "EMP-0001",
                "demo@example.org",
                "confidential memo",
                "student 1111",
                "salary 100",
                "demo@upi",
            )
        ]
    with db() as c:
        i = save(
            c,
            u["org"],
            "policy_versions",
            dict(rules=rules+[r.model_dump() for r in p.rules if not r.enabled], published=action == "publish", days=p.days),
        )
        save(
            c,
            u["org"],
            "audit_events",
            dict(
                decision="POLICY",
                version=i,
                timestamp=time.time(),
                categories=[],
                latency_ms=0,
                client_id=u["id"],
            ),
        )
        if action == "publish":
            c.execute(
                "delete from decision_history where org=? and stamp<?",
                (u["org"], time.time() - 86400 * p.days),
            )
        return {"version": i}


@app.get("/cases/{table}")
def cases(table: Literal["incidents", "review_requests"], u=user):
    require(u["role"] != "employee")
    with db() as c:
        records = rows(c, u["org"], table)
        for x in records:
            if (
                x["resolution"] == "PENDING"
                and table == "review_requests"
                and x["timestamp"] < time.time() - 86400
            ):
                x["resolution"] = "EXPIRED"
        return records


class Resolution(BaseModel):
    status: Literal["APPROVED", "REJECTED", "RESOLVED", "INVESTIGATING"]
    note: Literal["verified", "false positive", "restricted", "pending evidence"]


@app.post("/cases/{table}/{i}")
def resolve(
    table: Literal["incidents", "review_requests"], i: int, r: Resolution, u=user
):
    require(u["role"] in ROLES[:3])
    with db() as c:
        row = c.execute(
            f"select data from {table} where id=? and org=?", (i, u["org"])
        ).fetchone()
        require(row, 404)
        data = json.loads(row["data"])
        if table == "review_requests":
            require(
                data["resolution"] == "PENDING"
                and data["timestamp"] > time.time() - 86400
                and r.status in ("APPROVED", "REJECTED")
            )
        else:
            require(data["resolution"] != "RESOLVED" and r.status in ("RESOLVED", "INVESTIGATING"))
        data.update(resolution=r.status, assigned=u["id"])
        data.setdefault("timeline", []).append(
            dict(r.model_dump(), actor=u["id"], timestamp=time.time())
        )
        c.execute(
            f"update {table} set data=? where id=? and org=?",
            (json.dumps(data), i, u["org"]),
        )
        return data

def check_active(c, uid):
    state = c.execute("select state from access_state where member=?", (uid,)).fetchone()
    require(not state or state["state"] == "active", 401)


def membership_event(c, u, action, reference):
    save(c, u["org"], "audit_events", dict(
        decision="MEMBERSHIP", categories=[], reason=action, reference=reference,
        client_id=u["id"], timestamp=time.time(), latency_ms=0))


class Invitation(BaseModel):
    role: Literal["admin", "analyst", "employee", "auditor"]


@app.post("/invitations")
def invite(body: Invitation, u=user):
    require(u["role"] == "owner")
    code = secrets.token_urlsafe(32)
    with db() as c:
        c.execute("insert into invitations values(?,?,?,?,?)",
                  (digest(code), u["org"], body.role, time.time()+86400, "pending"))
        membership_event(c, u, "Invitation issued for " + body.role, digest(code)[:12])
    return {"code": code}


@app.get("/invitations")
def list_invites(u=user):
    require(u["role"] == "owner")
    with db() as c:
        return [dict(reference=r["code"][:12], role=r["role"], expires=r["expires"],
                     state="expired" if r["state"]=="pending" and r["expires"]<time.time() else r["state"])
                for r in c.execute("select * from invitations where org=? order by expires desc", (u["org"],))]


class Acceptance(Credentials):
    code: str = Field(min_length=32,max_length=100)


@app.post("/invitations/accept")
def accept_invite(body: Acceptance):
    with db() as c:
        row = c.execute("update invitations set state='accepted' where code=? and expires>? and state='pending' returning org,role",
                        (digest(body.code), time.time())).fetchone()
        require(row, 401)
        uid = member(c, body, row["org"], row["role"])
        membership_event(c, {"id":uid,"org":row["org"]}, "Invitation accepted", uid)
        return issue_session(c,uid)


@app.post("/invitations/revoke/{ref}")
def revoke_invite(ref: str, u=user):
    require(u["role"]=="owner" and len(ref)==12)
    with db() as c:
        require(c.execute("update invitations set state='revoked' where org=? and substr(code,1,12)=? and state='pending' returning role",
                          (u["org"],ref)).fetchone(),404)
        membership_event(c,u,"Invitation revoked",ref)
    return {"revoked":True}


class Access(Invitation):
    state: Literal["active","suspended","revoked"]


@app.post("/access/{uid}")
def access(uid:str, body: Access, u=user):
    require(u["role"]=="owner")
    with db() as c:
        require(c.execute("update organization_members set role=? where org=? and id=? and role!='owner' returning id",
                          (body.role,u["org"],uid)).fetchone(),403)
        require(c.execute("insert into access_state values(?,?) on conflict(member) do update set state=excluded.state where access_state.state!='revoked' returning member",
                          (uid,body.state)).fetchone(),403)
        c.execute("delete from sessions where member=?", (uid,))
        membership_event(c,u,"Access changed to "+body.role+" / "+body.state,uid)
    return {"updated":True}


@app.post("/sessions/end")
def end_sessions(u=user):
    with db() as c:
        c.execute("delete from sessions where member=?", (u["id"],))
    return {"signed_out":True}


class PasswordChange(BaseModel):
    current: str = Field(max_length=128)
    replacement: str = Field(min_length=12,max_length=128)


@app.post("/password")
def change_password(body:PasswordChange, u=user):
    with db() as c:
        uid = u["id"]
        require(c.execute("update organization_members set password=? where id=? and password=? returning id",
                          (password(body.replacement,uid),uid,password(body.current,uid))).fetchone(),403)
        c.execute("delete from sessions where member=?", (uid,))
        c.execute("delete from recovery where member=?", (uid,))
    return {"signed_out":True}
