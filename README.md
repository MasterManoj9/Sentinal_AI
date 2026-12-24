# Sentinel AI 2.1

**Use AI without exposing sensitive data.**

This local release candidate adds an interactive [guided demonstration](http://127.0.0.1:8000/#tour), public Trust Center, 17 prompt examples and six synthetic workspace previews. See the [engineering report](docs/v2.1/FINAL_REPORT.md) for verification, limitations and deployment preparation. The linked hosted service may run an earlier version.

[Open the dashboard](https://sentinal-ai-a8ig.onrender.com/) · [Run locally](#run-locally) · [Evaluation](docs/BENCHMARK.md) · [Security limitations](docs/KNOWN_LIMITATIONS.md)

Sentinel AI checks prompts before an AI provider receives them. Its gateway, **PRIME**, looks for personal details, health information, Indian identifiers and credentials. It decides whether to allow, mask, block, keep local or hold a request for human review.

Built for the KAINOS student innovation challenge, the demo shows what leaves the gateway. Try a fictional prompt and compare the original text, highlighted findings and protected text captured by the mock provider.

> Use synthetic examples only. The server receives the text you submit. Detection can miss sensitive content. The hosted demo stores accounts and activity in Supabase PostgreSQL across Render restarts. Choose a unique demo password.

## Try it in a minute

1. Start the local server below and open [Sentinel AI](http://127.0.0.1:8000/) in guest mode.
2. Choose **Email address** in the Live Intercept Gate and select **Analyze and protect**.
3. Look for **REDACT** and compare the input with the protected request. The address should become `[EMAIL_01]`.
4. Try **Restricted credential**. PRIME should block the request and show no outbound payload.
5. Select **Explore tools** to browse the workspace. Sign up with a name and a password of at least 12 characters to open a tool.

| Feature | Guest | Signed in |
|---|---|---|
| Dashboard and tool descriptions | Visible | Visible |
| Intercept Gate | Stateless mock preview | Workspace policy and audit record |
| PRIME chat | Public browser FAQ | Policy-aware FAQ |
| Documents and private workspace tools | Locked | Available according to role |
| Audit history, policies and members | Locked | Scoped to your organization and permissions |

Self-registration creates a workspace. Invitation acceptance joins the issuing workspace. A session lasts up to one hour. A reload restores the current tab’s session. Sign out to revoke the server session.

## How PRIME works

```mermaid
flowchart TD
  A[Prompt] --> B[Scan on the gateway]
  B --> C{Policy decision}
  C -->|ALLOW| D[Verify outgoing text]
  C -->|REDACT| E[Merge spans and replace identifiers]
  E --> D
  C -->|BLOCK| F[Withhold request]
  C -->|REVIEW| G[Hold for a reviewer]
  C -->|LOCAL_ONLY| H[Restrict to local processing]
  D --> I[Mock transport or configured provider]
  I --> J[Inspect response]
```

PRIME applies local patterns and contextual rules. Optional local spaCy detection requires a separately installed model. Failed mandatory checks stop processing. For signed-in users, the gateway also considers organization policy and recent decisions. Masked text is scanned again and compared with detected values before routing.

| Decision | Example | Outcome |
|---|---|---|
| ALLOW | Explain solar power. | Eligible for processing |
| REDACT | Contact demo@example.org | Replace detected details before routing |
| BLOCK | password=fictional-demo | Stop before inference |
| LOCAL_ONLY | Confidential design notes | Restrict processing to loopback Ollama. Guests see a preview only |
| REVIEW | Possibly sensitive file | Withhold the text. Signed-in requests enter the review queue |

The guest provider is an in-process HTTP mock. Set `MOCK_INFERENCE=yes` to use the same mock for eligible signed-in requests. Its captured body is the serialized request it received. Hosted cloud inference is disabled by default. PRIME can answer common product questions using local FAQ responses. A policy decision and a completed model call are separate outcomes.

## Inside the workspace

- **Overview, Live Request Monitor and Audit Explorer** show recorded activity, entity counts and integrity checks. HMAC-linked audit records can reveal edits. Independent checkpoints are needed to detect removal of recent records.
- **Secure AI Playground** shows detected spans, decisions, protected prompts and processing outcomes.
- **Document Inspector** checks extracted text. Use trusted synthetic files. Upload PDF, DOCX, TXT, CSV, PNG or JPEG files up to 5 MB and 100,000 extracted characters. PDFs support up to 20 pages including up to five pages requiring OCR. Docker includes English Tesseract. Check the extracted text for omissions, especially in tables or mixed scans. Protected downloads contain extracted text only.
- **Policy Studio and Incident Center** support simulations, published rule versions, review decisions and incident timelines. Approval does not automatically resubmit a prompt.
- **Evaluation Lab** compares three rule-based approaches on synthetic examples. Model Management and Integrations show configuration status.
- **Users and Roles** and **Settings** cover membership, permissions and recovery codes.

## Where data lives

The Render backend connects to Supabase PostgreSQL using a private login. The browser talks to FastAPI. The application checks organization membership and permissions on workspace requests. Database access policies reserve the private `sentinal` schema for the backend and database administrators.

- The database holds workspace memberships, password hashes, linked Google identity digests, sessions and recovery code digests.
- Policy versions, incident timelines, review requests and signed audit records persist. Audit records include categories, decisions, time and a member reference. They omit the original prompt and document contents.
- Decision history defaults to seven days. Policy Studio can change this window. It does not expire audit or incident records.
- Guest previews create no workspace history. The local launcher uses a separate SQLite file. See [database setup](docs/RENDER.md).

## Run locally

Use Python 3.12 from the repository root.

**Windows PowerShell**

```powershell
py -3.12 -m venv .venv-app
.\.venv-app\Scripts\python.exe -m pip install -r requirements.txt
.\.venv-app\Scripts\python.exe demo.py
```

**Linux, macOS or WSL**

```bash
python3.12 -m venv .venv-app
.venv-app/bin/python -m pip install -r requirements.txt
.venv-app/bin/python demo.py
```

Visit http://127.0.0.1:8000. The launcher creates a private demo key and SQLite database under `~/.sentinel-demo`. No AI provider key is required. The app reads process environment variables. See [.env.example](.env.example) for configuration names.

## Authentication and deployment

The browser keeps the one-hour bearer session in session storage for same-tab reloads. Sign out on shared devices. Settings generates a one-time recovery code valid for 30 days. Store it privately. Choose Forgot password on the sign-in dialog to redeem it. No email is sent.

Workspace managers can create single-use invitations under Users and Roles. Share the code privately and have the recipient choose Use invitation within 24 hours. Suspending or revoking membership invalidates sessions. Revocation is permanent. Before a PostgreSQL rollout, apply the [access migration](supabase/migrations/202612210002_access.sql) as detailed in the [checklist](docs/v2.1/DEPLOYMENT_CHECKLIST.md).

- Use a private, stable `AUDIT_KEY` and set `REGISTRATION=enabled` to allow self-service workspace creation. Use a persistent writable `SENTINEL_DB` path for durable accounts. Set `TEMPORARY_STORAGE=yes` to display the storage warning on ephemeral hosts.
- **Google sign-in** uses Google Identity Services. Create a Web application OAuth client, authorize the exact JavaScript origin and set `GOOGLE_CLIENT_ID` on the server. The control stays hidden until configured and loaded. The backend verifies ID tokens and uses the Google subject identifier for a separate account. No client secret is needed. See [Google setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid) and [token verification](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).
- Keep AI provider keys server-side. The [Render guide](docs/RENDER.md) covers the existing deployment. For Docker Compose, supply a private `AUDIT_KEY` through the environment and run `docker compose up --build`.

## API quick reference

```bash
curl -X POST http://127.0.0.1:8000/guest/query \
  -H 'Content-Type: application/json' \
  -d '{"query":"Contact demo@example.org"}'
```

| Endpoint | Purpose |
|---|---|
| GET /health | Mode and configuration flags |
| POST /guest/query | Public preview, up to 1,600 characters |
| POST /auth/register, /auth/login | Exchange name and password for a session |
| POST /auth/google | Verify a Google credential when configured |
| GET /me, POST /logout | Inspect or end a session |
| POST /query, /chat, /inspect | Protected prompts, PRIME chat and file inspection |
| GET /evaluation, /audit/stats, /audit/verify | Evaluation, workspace metrics and audit verification |

Protected endpoints require an `Authorization: Bearer <token>` header. The server resolves membership and role from the session.

## Tests and measurement

With the virtual environment active, run the following commands.

```bash
python -m pytest -q
python benchmark.py
```

The benchmark generates 1,200 synthetic prompts split evenly between development and evaluation. It measures detection, policy outcomes, latency and complete labeled strings in mock payloads. Narrow templates limit generalization. See the [methodology and results](docs/BENCHMARK.md), [extension guide](browser-extension/README.md) and [demo walkthrough](docs/kainos/DEMO_SCRIPT.md).

The implementation uses FastAPI, PostgreSQL or SQLite, vanilla JavaScript and optional provider adapters. The Python package retains its original name, `sentinel_ai`. This is a demonstration project with no regulatory certification.
