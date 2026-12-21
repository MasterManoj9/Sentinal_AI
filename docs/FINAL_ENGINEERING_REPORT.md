# Sentinel AI 2.0 • Final engineering report

**Local preview for synthetic demonstrations.** The upgrade is partially complete. No push, merge, production configuration change, paid call or external deployment was performed.

## Architecture and compatibility

The original FastAPI dashboard used Prime, a regex detector plus an incompatible optional cloud verification import, a HIPAA JSON policy, CascadeFlow, optional Hindsight and JSONL logging. All 34 original tests remain unchanged. The three existing demonstrations still produce BLOCK, REDACT and BLOCK.

The current gateway authenticates before processing. Membership supplies the tenant, user and role. Prime evaluates local detectors, history and organization restrictions. Error states withhold processing. A protected request passes a second scan and literal checks before the routing adapter. The mock captures the serialized HTTP body in process. A separate loopback adapter handles local requests without cloud fallback. Model output is checked before optional short-lived name restoration. API calls persist sanitized metadata to tenant-scoped SQLite tables.

The UI remains plain HTML, CSS and JavaScript with no bundler. The old interface is archived. The new UI adds session controls, inspection, policy management, review and evaluation. The manual extension has no page-reading permission. The local popup mask was exercised in Chrome. Installed extension behavior is pending.

Sensitive previews were removed from reasons. The support chatbot now uses the same protections as query processing. Client-supplied identity no longer grants access. Legacy log data was excluded from the new database. Audit IDs returned by standalone Prime are correlation values. Persistence happens in the authenticated API. The compatibility and operational boundaries are detailed in [the changelog](CHANGELOG_V2.md) and [the threat model](KNOWN_LIMITATIONS.md).

# Upgrade progress
Local branch feature/sentinel-ai-v2-kainos, based on 3d6ea49. Status refers to the listed scope. Partial rows have outstanding work.

|Phase|Status|Scope and continuation|
|---|---|---|
|0|VERIFIED|Clean baseline, isolated test environment, 34 original tests|
|1|TESTED|Fail-closed Prime, local checks, common chat processing and authenticated APIs. Live CascadeFlow unverified|
|2|PARTIALLY_BLOCKED|Indian and multilingual pattern registry. Optional spaCy adapter unverified. Expand format checks and language coverage|
|3|PARTIALLY_BLOCKED|SQLite scopes, five roles, login, logout and recovery tested. Supabase, email and PostgreSQL RLS outstanding|
|4|TESTED|Five actions, transient replacement, captured mock requests and review decisions. Verify live local inference separately|
|5|PARTIALLY_BLOCKED|Text, DOCX and malformed PDF tested. Native exports, scanned PDF and OCR coverage outstanding|
|6|PARTIALLY_BLOCKED|Popup local check tested. Verify unpacked extension login and workflows in Chrome|
|7|IMPLEMENTED|Templates, prioritized restrictions, publish, simulation, republish history. Expand destination controls and conflict UX|
|8|PARTIALLY_BLOCKED|SQLite chained events, local history, cases and stats. External checkpoints, managed retention jobs and Hindsight sync outstanding|
|9|IMPLEMENTED|Vanilla JS UI and all navigation smoke tested. Some configuration screens read-only. Add charts, push updates and organization switching|
|10|TESTED|Synthetic benchmark, two splits, three pattern modes. Broaden templates and compare trained NER on independent labels|
|11|IMPLEMENTED|Basic SDK, advisory suggestions, callback notification and review workflow. No live messaging|
|12|TESTED|Local Docker, startup script, CI definition and KAINOS materials. Hosted services untested|
|13|TESTED|62 tests, Chrome smoke checks, local container and diff checks. Further independent security review required|

Resume with real-world detection validation on independently authored synthetic cases, then identity integration, document sandboxing and audit lifecycle controls. No deployment approval is implied.

## Validation

|Check|Observed|
|---|---|
|Baseline|34 passed offline|
|Final suite|62 passed, 0 failed, 0 skipped, 0 blocked within pytest|
|Lint and syntax|Ruff F checks and JavaScript syntax passed|
|Docker|Image built locally, pip check passed, Chrome exercised the running container|
|Chrome|Registration, mock comparison and all 12 signed-in destinations opened. Playground width checked at 1440, 1280, 1024, 768 and 390 px. Desktop screenshot inspected. Other actions and layouts lack exhaustive coverage|
|Local launcher|Started using isolated home and health check|
|External|Groq, live CascadeFlow generation, Ollama inference, Hindsight, hosted auth, managed databases and cloud deployment unverified. No provider credentials used|

The [benchmark](BENCHMARK.md) generated 1,200 unique synthetic strings. The 600 held-out prompts yielded 475 true positives and 125 true negatives with no prompt errors for hybrid rules. Prompt precision, recall, F1, exact entity string recall and decision accuracy were 100% on this small patterned split. Baseline recall was 26.32% and standalone context-rule recall was 21.05%. Of 325 captured mock payloads, none contained a complete labeled sensitive string. Neither blocked nor local-only outcomes reached the mock. Detector latency averaged 0.264 ms with 0.220 ms median and 0.478 ms p95 on the recorded run. These measurements cover pattern recognition only. Narrow repeated cues, simple clean examples, shared language labels and absence of real model responses preclude generalization. Task usefulness, partial leaks and learned NER quality remain unmeasured. See [JSON](../sentinel_ai/results.json) and [CSV](results.csv).

## Run locally

From the repository root in PowerShell, use a fresh Python 3.12 environment.

```powershell
py -3.12 -m venv .venv-app
.\.venv-app\Scripts\python.exe -m pip install -r requirements.txt
.\.venv-app\Scripts\python.exe -m pytest -q
.\.venv-app\Scripts\python.exe benchmark.py
.\.venv-app\Scripts\python.exe demo.py
```

For this workspace the verification used the existing Python 3.12 interpreter with supplementary packages in .venv/tools. To rerun without reinstalling, set `$env:PYTHONPATH=".venv/tools"` and use `py -3.12 demo.py`, `py -3.12 -m pytest -q` or `py -3.12 benchmark.py`. For WSL see the [README](../README.md).

Open http://127.0.0.1:8000 and choose Create organization. Use a unique test name and a throwaway password of at least 12 characters. Process the samples in [the ten-step demonstration](kainos/DEMO_SCRIPT.md). Show the actual mock body and audit integrity check. Run the isolated detector failure test separately. Use the pitch and judge materials in [kainos](kainos/).

## Data, environment and recovery

The demo requires no manually set environment variables. The launcher creates ~/.sentinel-demo/audit.key and configures ~/.sentinel-demo/demo.sqlite3. Registration creates the schema and initial owner. The schema is initialized idempotently in sentinel_ai/store.py. Organizations have many members with constrained roles. Members have sessions and recovery codes. Organization-indexed tables hold policy versions, signed audit events, history, review requests and incidents. Additional configuration and integration tables are reserved. Profiles and roles are embedded in membership. Back up a stopped database and its matching key separately. Recover to a new directory and test /audit/verify before resuming. No legacy audit migration is automatic.

Server configuration names include SENTINEL_MODE, SENTINEL_DB, AUDIT_KEY, REGISTRATION, TRUSTED_ORIGINS, POLICY_FILE, LOCAL_NER, ENABLE_CASCADE, GROQ_API_KEY and PORT. Demo and testing isolate credentials. Development uses mock inference and needs a key. Production needs a persistent private key and writable database path. Production registration and cloud routing are opt-in. The launcher does not read .env. Never expose the key to JavaScript. Keep Ollama on 127.0.0.1 port 11434 with llama3.1 available. Container loopback is separate from the host.

For a disposable browser verification with Chrome installed, use PowerShell. This example generates a throwaway container key.

```powershell
docker build -t sentinel-kainos:local .
$env:AUDIT_KEY=py -3.12 -c "import secrets;print(secrets.token_hex(32))"
docker run --rm -d --name sentinel-local-check -e AUDIT_KEY -e SENTINEL_MODE=demo -p 127.0.0.1:8765:8000 sentinel-kainos:local
npm install --prefix .venv/browser playwright-core
$env:NODE_PATH=".venv/browser/node_modules"
node tests/browser.cjs
docker stop sentinel-local-check
```

For recurring Compose use inject a stable AUDIT_KEY with a secret manager and run docker compose up --build. The included Compose profile is for local demonstration. Hosted deployments require TLS, a durable data mount, registration controls, rate limiting, secret management and independent review. Render and Railway can use the PORT-aware Docker entrypoint after those controls are provisioned. PostgreSQL and Supabase need a separate tested migration, server token verification and tenant row policies. No connection string alone activates them.

## Remaining decisions

Obtain approval for any live integrations, select the identity provider, review retention and threat boundaries, and validate the extension and OCR workflows before a pilot. Have an independent reviewer assess redaction failure cases, tenant access and audit integrity. Review competition disclosures and secure any permissions for future data collection.

## Working tree inventory

- .env.example
- .gitignore
- Dockerfile
- README.md
- docker-compose.yml
- pyproject.toml
- requirements.txt
- sentinel_ai/__init__.py
- sentinel_ai/config.py
- sentinel_ai/detector.py
- sentinel_ai/gate.py
- sentinel_ai/main.py
- sentinel_ai/memory.py
- sentinel_ai/prime.py
- sentinel_ai/redact.py
- sentinel_ai/router.py
- sentinel_ai/scenarios.py
- static/index.html
- .dockerignore
- .github/workflows/test.yml
- benchmark.py
- browser-extension/README.md
- browser-extension/manifest.json
- browser-extension/popup.html
- browser-extension/popup.js
- demo.py
- docs/BASELINE_REPORT.md
- docs/BENCHMARK.md
- docs/CHANGELOG_V2.md
- docs/FINAL_ENGINEERING_REPORT.md
- docs/KNOWN_LIMITATIONS.md
- docs/UPGRADE_PROGRESS.md
- docs/kainos/120_SECOND_PITCH.md
- docs/kainos/3_MINUTE_PITCH.md
- docs/kainos/90_SECOND_PITCH.md
- docs/kainos/BUSINESS_MODEL.md
- docs/kainos/COMPETITOR_COMPARISON.md
- docs/kainos/DEMO_SCRIPT.md
- docs/kainos/IMPACT_MEASUREMENT.md
- docs/kainos/JUDGE_QUESTIONS.md
- docs/kainos/ORIGINAL_WORK_DISCLOSURE.md
- docs/kainos/PILOT_PLAN.md
- docs/kainos/PROBLEM_CARD.md
- docs/kainos/TECHNICAL_EXPLANATION.md
- docs/results.csv
- sentinel_ai/documents.py
- sentinel_ai/registry.py
- sentinel_ai/sdk.py
- sentinel_ai/store.py
- static/app.css
- static/app.js
- static/legacy.html
- static/results.json
- tests/browser.cjs
- tests/conftest.py
- tests/test_api.py
- tests/test_registry.py
- tests/test_v2.py
