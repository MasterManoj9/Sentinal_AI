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

## Guest dashboard update

TESTED locally. Guest gate and support chat, nine examples, highlighting, mock payload capture, public evaluation and workspace navigation. 64 tests passed including restricted guest routes. See RENDER.md for release prerequisites.
