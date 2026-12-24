"""Run browser checks against a fresh loopback SQLite workspace."""
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time

if __name__ == "__main__":
    Path(".venv").mkdir(exist_ok=True)
    env = dict(os.environ, SENTINEL_MODE="testing", TEST_POSTGRES_URL="",
               SUPABASE_DB_URL="", GOOGLE_CLIENT_ID="", GROQ_API_KEY="",
               HINDSIGHT_ENABLED="false", HINDSIGHT_API_KEY="", LOCAL_NER="rules",
               POLICY_FILE="policies/hipaa.json", AUDIT_KEY="")
    with tempfile.TemporaryDirectory() as folder:
        env["SENTINEL_DB"] = str(Path(folder) / "test.sqlite3")
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 8765))
        server = subprocess.Popen([sys.executable, "-m", "uvicorn", "sentinel_ai.main:app",
                                   "--host", "127.0.0.1", "--port", "8765", "--no-access-log"], env=env)
        try:
            for _ in range(100):
                if server.poll() is not None:
                    raise RuntimeError("Test server failed")
                try:
                    with socket.create_connection(("127.0.0.1",8765),timeout=.2):
                        break
                except OSError:
                    time.sleep(.1)
            else:
                raise RuntimeError("Test server startup timed out")
            for suite in ("browser", "release"):
                subprocess.run(["node", f"tests/{suite}.cjs"], env=env, check=True)
        finally:
            server.terminate()
            server.wait(timeout=10)
