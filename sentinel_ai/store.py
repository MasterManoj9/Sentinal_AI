import sqlite3, os, hashlib, hmac, json, time, secrets
from contextlib import contextmanager
from fastapi import HTTPException

MODE = os.getenv("SENTINEL_MODE", "production")
DB = os.getenv("SENTINEL_DB", "sentinel.sqlite3")
KEY = os.getenv("AUDIT_KEY", "")
if MODE in ("testing",) and not KEY:
    KEY = secrets.token_hex(32)
ROLES = ("owner", "admin", "analyst", "employee", "auditor")


def require(condition, status=403):
    if not condition:
        raise HTTPException(status, "Request denied")


@contextmanager
def db():
    require(len(KEY) >= 32, 503)
    c = sqlite3.connect(DB, timeout=10)
    c.row_factory = sqlite3.Row
    try:
        c.execute("pragma foreign_keys=on")
        c.execute("begin immediate")
        c.execute("create table if not exists organizations(id text primary key)")
        c.execute(
            "create table if not exists organization_members(id text primary key, org text references organizations, name text unique, password text, role text check(role in "
            + str(ROLES)
            + "))"
        )
        c.execute(
            "create table if not exists sessions(token text primary key, member text references organization_members, expires real)"
        )
        for table in (
            "audit_events",
            "policy_versions",
            "incidents",
            "review_requests",
            "decision_history",
            "retention_settings",
            "model_configurations",
            "evaluation_runs",
            "application_integrations",
        ):
            c.execute(
                f"create table if not exists {table}(id integer primary key,org text references organizations,data text,stamp real,signature text)"
            )
            c.execute(f"create index if not exists {table}_scope on {table}(org,id)")
        c.execute(
            "create table if not exists recovery(member text primary key references organization_members, code text unique)"
        )
        c.execute(
            "create table if not exists google_accounts(subject text primary key, member text unique references organization_members)"
        )
        yield c
        c.commit()
    finally:
        c.close()


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def password(raw, salt):
    return hashlib.scrypt(
        raw.encode(), salt=salt.encode(), n=32768, r=8, p=1, maxmem=67108864
    ).hex()


def sign(org, prior, data):
    return hmac.digest(
        KEY.encode(), json.dumps([org, prior, data]).encode(), "sha256"
    ).hex()


def save(c, org, table, obj):
    data = json.dumps(obj, sort_keys=True)
    prev = c.execute(
        f"select signature from {table} where org=? order by id desc limit 1", (org,)
    ).fetchone()
    mac = sign(org, prev[0] if prev else "", data)
    return c.execute(
        f"insert into {table}(org,data,stamp,signature) values(?,?,?,?)",
        (org, data, time.time(), mac),
    ).lastrowid


def rows(c, org, table):
    return [
        dict(json.loads(r["data"]), id=r["id"])
        for r in c.execute(
            f"select * from {table} where org=? order by id desc", (org,)
        )
    ]


def verify(c, org):
    prev = ""
    for r in c.execute("select * from audit_events where org=? order by id", (org,)):
        prev = sign(org, prev, r["data"])
        if not hmac.compare_digest(prev, r["signature"]):
            return False
    return True
