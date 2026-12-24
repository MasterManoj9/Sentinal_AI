import sqlite3, os, hashlib, hmac, json, time, secrets
from contextlib import contextmanager
from fastapi import HTTPException

MODE = os.getenv("SENTINEL_MODE", "production")
DB = os.getenv("SENTINEL_DB", "sentinel.sqlite3")
KEY = os.getenv("AUDIT_KEY", "")
if MODE in ("testing",) and not KEY:
    KEY = secrets.token_hex(32)
POSTGRES_URL = os.getenv("SUPABASE_DB_URL","") if MODE!="testing" else os.getenv("TEST_POSTGRES_URL","")
ROLES = ("owner", "admin", "analyst", "employee", "auditor")


def require(condition, status=403):
    if not condition:
        raise HTTPException(status, "Request denied")


class PostgresSession:
    """Keep the application's fixed SQL statements portable across DB-API drivers."""
    def __init__(self, connection):
        self.connection=connection
        self.audit_heads = {}

    def execute(self, statement, params=()):
        import psycopg
        try:
            return self.connection.execute(statement.replace("?", "%s"),params)
        except psycopg.errors.UniqueViolation as exc:
            raise sqlite3.IntegrityError("Already exists") from exc


if POSTGRES_URL:
    from psycopg.rows import dict_row
    from psycopg_pool import ConnectionPool

    pool = ConnectionPool(
        POSTGRES_URL, min_size=0, max_size=5, timeout=10, max_idle=120,
        kwargs=dict(connect_timeout=8, prepare_threshold=None, row_factory=dict_row,
                    sslmode="disable" if MODE == "testing" else "require"),
        open=True,
    )


@contextmanager
def db():
    require(len(KEY) >= 32, 503)
    if POSTGRES_URL:
        with pool.connection() as conn:
            conn.execute("SET LOCAL search_path TO sentinal; SET LOCAL statement_timeout TO '12s'")
            yield PostgresSession(conn)
        return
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
        c.execute("CREATE TABLE IF NOT EXISTS invitations(code text PRIMARY KEY, org text NOT NULL REFERENCES organizations, role text NOT NULL, expires double precision NOT NULL, state text NOT NULL);")
        c.execute("CREATE TABLE IF NOT EXISTS access_state(member text PRIMARY KEY REFERENCES organization_members, state text NOT NULL);")
        c.execute("CREATE TABLE IF NOT EXISTS recovery_expiry(member text PRIMARY KEY REFERENCES organization_members, expires double precision NOT NULL);")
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
    chained = isinstance(c, PostgresSession) and table == "audit_events"
    if chained and org in c.audit_heads:
        prior = c.audit_heads[org]
    else:
        if chained:
            c.execute("select id from organizations where id=? for update", (org,))
        prev = c.execute(
            f"select signature from {table} where org=? order by id desc limit 1", (org,)
        ).fetchone()
        prior = prev["signature"] if prev else ""
    mac = sign(org, prior, data)
    if chained:
        c.audit_heads[org] = mac
    return c.execute(
        f"insert into {table}(org,data,stamp,signature) values(?,?,?,?) returning id",
        (org, data, time.time(), mac),
    ).fetchone()["id"]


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
