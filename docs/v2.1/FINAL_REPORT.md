# Sentinel AI 2.1 engineering report

**Local demonstration candidate** · feature/sentinel-ai-v2.1-professional · base d96b4eee7ecd5f557d54cbb0e904695be5c5da40. No push, merge, deployment, live database migration or provider spending. The original clean branch and commit preserve 2.0. The working tree contains the candidate.

## What changed

| 2.0 | 2.1 |
|---|---|
| Healthcare terminology for unrelated findings | Explicit data domains, entity classes, risk, action and processing outcome |
| Broad name matches and mixed masks | Bounded name captures, Unicode-aware references and numbered placeholders |
| Nine public examples and dense output | Seventeen examples, highlights, protected comparison, real mock capture and measured stages |
| Guest FAQ locked | Local public FAQ, read-only synthetic tour and workspace previews |
| Memory-only login and manager-assigned credentials | Same-tab restoration, confirmation, recovery, one-time invitations and access changes |
| Manual monitoring and terse audit status | Pausable polling, filters, metadata export, signature scope and verification time |
| Static evaluation summary | Versioned aggregate results, group breakdowns, error rates and public methodology |

Existing FastAPI routes, Prime, five decisions, twelve workspace modules, optional adapters, Google identity verification, SQLite, PostgreSQL pooling, Docker and prior history formats remain available. The existing Render URL and repository spelling are preserved. The guest demo remains separate from signed-in records.

## Phase record

| Phase | Status | Outcome |
|---|---|---|
| 0 | VERIFIED | Clean baseline, dedicated branch, 67 tests, two captures |
| 1 | TESTED | Contextual classification and reasons |
| 2 | TESTED | English, Hindi, Telugu, mixed scripts, overlaps and repeated references |
| 3 | TESTED | Failure handling, offsets, CORS, timings and policy restrictions |
| 4 | PARTIALLY_BLOCKED | Local accounts, invitations, recovery and restoration passed. Live Google consent unverified |
| 5 | TESTED | Shared palette, shield and typography |
| 6 | TESTED | Public navigation, gate, industry examples, previews and footer |
| 7 | VERIFIED | All 17 examples, stale results, mock capture and Chrome copy |
| 8 | PARTIALLY_BLOCKED | Twelve authenticated pages tested. External providers unverified |
| 9 | TESTED | Public FAQ and protected workspace chat |
| 10 | VERIFIED | Stored synthetic evaluation, JSON, CSV and Markdown |
| 11 | VERIFIED | Nine manually advanced steps on Chrome and WebKit |
| 12 | TESTED | Responsive layouts, keyboard controls, reduced motion and timing samples |
| 13 | TESTED | Two databases, two browser engines, Docker OCR and negative cases |
| 14 | VERIFIED | Local diff, limitations, issue evidence and deployment checklist |

See the [30-item issue matrix](REGRESSION_MATRIX.md), [test results](TEST_RESULTS.md), [benchmark details](BENCHMARKS.md), [security review](SECURITY_REVIEW.md), [API changes](API_CHANGES.md), [design system](DESIGN_SYSTEM.md), [limitations](KNOWN_LIMITATIONS.md) and [Render checklist](DEPLOYMENT_CHECKLIST.md).

## Verification

86 passed, zero failed and zero skipped on SQLite. The same 86 passed on disposable PostgreSQL 16. Chrome and WebKit completed both browser suites, including tablet and phone emulation. Chrome clipboard test only. Static HTML/CSS/JS requires no bundler. Docker built and passed three offline OCR samples. Real provider consent, live cloud calls, hosted migrations, production deployment and physical devices were outside this verification.

Held-out set of 600 out of 1,200 synthetic examples. Prompt precision, recall and F1 were 100% on these templates. Exact entity recall was 90.48%. Combined detector median and p95 were 0.600 and 1.175 ms. No complete labeled value observed in 325 mock captures. See BENCHMARKS.md for the multilingual label distinction and limits.

## Reproduce locally in PowerShell

From the repository root with Python 3.12, Chrome and Node installed, use a dedicated virtual environment. Keep TEST_POSTGRES_URL unset for SQLite. Never use the hosted database in tests.

```powershell
py -3.12 -m venv .venv-app
.\.venv-app\Scripts\python.exe -m pip install -r requirements.txt pytest
.\.venv-app\Scripts\python.exe demo.py
```

Open http://127.0.0.1:8000/. The existing local demo key and SQLite file live in the user’s .sentinel-demo directory. Use only synthetic inputs. In a second terminal run the following commands.

```powershell
.\.venv-app\Scripts\python.exe -m pytest -q
.\.venv-app\Scripts\python.exe benchmark.py
npm install --prefix .venv/browser playwright-core
$env:NODE_PATH = (Resolve-Path .venv/browser/node_modules).Path
$env:PLAYWRIGHT_BROWSERS_PATH = (Resolve-Path .venv/browser).Path
node .venv/browser/node_modules/playwright-core/cli.js install webkit
$env:TEST_BROWSER = "chrome"
.\.venv-app\Scripts\python.exe tests/run_browser.py
$env:TEST_BROWSER = "webkit"
.\.venv-app\Scripts\python.exe tests/run_browser.py
docker build -t sentinel-ai:local21 .
```

For PostgreSQL, create an isolated empty test database, apply both SQL files in order in transactions, and supply TEST_POSTGRES_URL privately for pytest only. The suite mutates test data and disables TLS in testing mode. The browser runner clears hosted database and provider settings.

No credentials are needed by demo.py. For service deployments review SENTINEL_MODE, AUDIT_KEY, SUPABASE_DB_URL or SENTINEL_DB, TRUSTED_ORIGINS, REGISTRATION, TEMPORARY_STORAGE, MOCK_INFERENCE, POLICY_FILE, LOCAL_NER and PORT. Optional integrations use GOOGLE_CLIENT_ID, ENABLE_CASCADE, GROQ_API_KEY, HINDSIGHT_ENABLED and HINDSIGHT_API_KEY. Never expose secrets in browser code or reports.

## Jury walkthrough

Open [the local tour](http://127.0.0.1:8000/#tour). Start demonstration and advance manually through clean, employee, PAN, developer credential, multilingual, local-only, review, provider capture and session recap. Inspect the protected text and actual mock payload on step eight. Pause, restart or exit at any time. The summary is temporary browser history. Open Benchmarks and Trust Center to explain limitations. For private workflows create a synthetic account, inspect a fictional TXT file, simulate a draft rule and check Audit Explorer. Use isolated test workspaces for publishing.

## Change inventory and review

Modified README.md, benchmark.py, pyproject.toml, docs/{BENCHMARK.md,RENDER.md,results.csv}, sentinel_ai/{__init__,detector,gate,main,prime,redact,registry,router,store}.py, sentinel_ai/results.json, static/{index.html,app.js,app.css,prime.js,prime.css} and tests/{browser.cjs,test_api.py,test_router.py}.

Added static/{system.css,shield.svg,public.js}, six static/preview-*.png files, tests/{test_upgrade.py,release.cjs,run_browser.py}, the docs/v2.1 report set and screenshots, and supabase/migrations/202612210002_access.sql. The migration adds invitations, access_state and recovery_expiry with backend-only grants. No production schema was changed. No new runtime package dependency.

```powershell
git status --short --branch --untracked-files=all
git diff --check
git diff d96b4eee7ecd5f557d54cbb0e904695be5c5da40
git ls-files --others --exclude-standard
```

Review untracked files separately. Do not include environment files, private keys or local databases. Follow DEPLOYMENT_CHECKLIST.md only after release authorization.

## Screenshots and readiness

[Baseline](baseline-home.png) · [Laptop](home-1366.png) · [Phone](home-390.png) · [Comparison](comparison.png) · [Overview](overview.png) · [Mobile inspection](mobile-inspector.png)

Suitable for a controlled KAINOS demonstration with fictional data and clearly identified simulation. A customer pilot still needs independent security and privacy review, live provider verification, backup and restore validation, stronger operational controls and representative evaluation data.

## Subsequent authorized release

After the local review, the owner requested publication. Commit 133343e was pushed to main and deployed to the existing Render service. The additive access migration was applied to Supabase. A live lookup incremented the PostgreSQL application role’s session query counter. The guest checks returned all five decisions. The initial GitHub workflow flagged two unused exception bindings. Removing them passed local Ruff and 86 tests. The original local-only statements above describe the pre-release review.
