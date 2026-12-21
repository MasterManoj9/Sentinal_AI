# Sentinel AI 2.0
**Use AI without exposing what matters.**

Local preview for KAINOS. Prime checks prompts for identifiers, medical details and secrets, applies organization policy and captures a protected mock request. Use synthetic data only. Detection can miss sensitive information.

[Existing Render site](https://sentinal-ai-a8ig.onrender.com/) · [Release checks](docs/RENDER.md)

On the updated dashboard, choose **Try an example** and **Execute Query**. Guest text goes to the Sentinel server for inspection. Only a mock provider receives protected guest text. No session, private workspace or persistent audit record is used. The guest endpoint accepts up to 1,600 characters in the query field of POST /guest/query. Use synthetic examples only. Open Explore tools to find the public evaluation and private workspace tools.

## Quick start
Windows PowerShell
```powershell
py -3.12 -m venv .venv-app
.\.venv-app\Scripts\python.exe -m pip install -r requirements.txt
.\.venv-app\Scripts\python.exe demo.py
```

Ubuntu or WSL
```bash
python3.12 -m venv .venv-app
.venv-app/bin/python -m pip install -r requirements.txt
.venv-app/bin/python demo.py
```

Open http://127.0.0.1:8000 and create an organization with a unique demo username and a password of 12 or more characters. The app keeps its own demo database and key under ~/.sentinel-demo. Save a recovery code in Settings. The browser keeps the session token in memory until reload. Sign out to revoke it.

## Architecture and API
FastAPI serves static HTML, CSS and JS. Prime runs local regex and contextual checks, evaluates HIPAA-derived rules plus versioned organization restrictions, merges spans and rescans protected text. BLOCK and REVIEW withhold the request. LOCAL_ONLY uses loopback Ollama with no fallback. The playground shows JSON received by an in-process HTTP mock. All inferred answers go through another scan.

POST /auth/register and /auth/login accept name and password. Use Authorization Bearer with the returned token. GET /me verifies a session. POST /logout revokes it. POST /recovery-code rotates the reset code. POST /reset requires name, new password and code.

POST /query accepts query, execute, requested_model and restore. Set execute false for a preview. Server membership replaces client_id. POST /chat takes message. POST /inspect takes multipart file. GET /demo runs legacy scenarios in demo mode. GET /health reports configuration only.

GET /audit/recent, /audit/stats, /audit/client/{id} and /audit/verify require an authorized role. GET /members and POST /members/{role} manage membership. GET /policies and POST /policies/{simulate,draft,publish} manage versions. Reload a historical version and publish to roll back. GET /cases/{incidents,review_requests} lists cases. POST to the same path plus /{id} with status and note updates the timeline. Review approval records a human assessment and never releases content automatically.

See [engineering report](docs/FINAL_ENGINEERING_REPORT.md), [limitations](docs/KNOWN_LIMITATIONS.md), [benchmark](docs/BENCHMARK.md), [competition walkthrough](docs/kainos/DEMO_SCRIPT.md) and [extension guide](browser-extension/README.md).
