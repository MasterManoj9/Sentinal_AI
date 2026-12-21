"""Loopback-only local demonstration."""

import os, secrets
from pathlib import Path

if __name__ == "__main__":
    import uvicorn

    folder = Path.home() / ".sentinel-demo"
    folder.mkdir(exist_ok=True, mode=0o700)
    key = folder / "audit.key"
    if not key.exists():
        with key.open("x") as f:
            f.write(secrets.token_hex(32))
        key.chmod(0o600)
    os.environ.update(
        SUPABASE_DB_URL="", LOCAL_NER="rules", SENTINEL_MODE="demo",
        SENTINEL_DB=str(folder / "demo.sqlite3"),
        AUDIT_KEY=key.read_text(),
        GROQ_API_KEY="",
        HINDSIGHT_API_KEY="",
        POLICY_FILE="policies/hipaa.json",
    )
    uvicorn.run("sentinel_ai.main:app", host="127.0.0.1", port=8000, access_log=False)
