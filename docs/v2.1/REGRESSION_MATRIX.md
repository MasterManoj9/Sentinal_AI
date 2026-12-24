# Issue closure matrix

Paths use basenames for brevity. Browser scripts are under tests. See TEST_RESULTS.md for execution scope.

| Original issue and behavior | Root cause | Correction | Files | Regression evidence | Remaining limitation | Status |
|---|---|---|---|---|---|---|
|01. Branding inconsistency between Sentinal AI and Sentinel AI. |Hardcoded spelling|Corrected visible name, retained paths|index.html, main.py, README|Chrome home|Historical material unchanged|TESTED|
|02. Weak landing-page headline: Meet Sentinal AI. |Introductory greeting|Outcome headline and gate CTA|index.html|home-1366.png|Desktop and mobile emulation|TESTED|
|03. Employee names incorrectly classified as patient_name. |Broad patient rule|Employee context key|detector.py, registry.py|test_boundaries|Explicit cues|TESTED|
|04. Generic person names incorrectly classified as patient_name. |Generic NER mapping|Person type and context|detector.py|test_boundaries|Optional NER unverified|PARTIALLY_BLOCKED|
|05. Passwords incorrectly described as Protected Health Information. |Healthcare default reason|Credential-specific block|gate.py|test_sensitive|Pattern based|TESTED|
|06. Indian PAN identifiers incorrectly described as PHI. |Healthcare default reason|Tax identifier explanation|gate.py|test_sensitive|Format only|TESTED|
|07. Clean general questions receiving healthcare-specific messages. |Healthcare default reason|Domain-neutral allow|gate.py|release.cjs|Rule coverage|TESTED|
|08. Telugu name detection removing the complete sentence. |Full-match replacement|Capture name only|registry.py, detector.py|test_boundaries|Initial Indic patterns|TESTED|
|09. Hindi name detection removing the complete sentence. |Full-match replacement|Preserve Hindi cue|registry.py, detector.py|test_boundaries|Initial Indic patterns|TESTED|
|10. Inconsistent redaction placeholder formatting. |Mixed templating|Request-local numbered tokens|redact.py|test_multiple|Document sections have independent mappings|TESTED|
|11. Multiple results displaying misleading 0 ms timing. |Rounded elapsed time|High-resolution stages and sub-ms display|prime.py, public.js|comparison.png|No remote timings|TESTED|
|12. Google authentication visibly disabled with development-style configuration messages. |Development fallback in markup|Hidden until loaded|prime.js, index.html|test_google_identity, browser|Live consent unverified|PARTIALLY_BLOCKED|
|13. Dense combined textual analysis output. |Combined terminal|Comparison and expandable capture|public.js|release.cjs|Synthetic examples|TESTED|
|14. Emoji feature icons reducing professional consistency. |Decorative glyphs|Shield and SVG paths|shield.svg, app.js|home-390.png|Dark theme|TESTED|
|15. Insufficient landing-page navigation. |Missing anchors|Responsive header, menu and footer|index.html, public.js|release.cjs|External links unchanged|TESTED|
|16. Guest PRIME assistant requiring login for basic product FAQs. |Single restricted chat|Local public FAQ plus signed-in pipeline|prime.js, main.py|browser.cjs|Browser FAQ is deterministic|TESTED|
|17. Live Request Monitor requiring manual refresh. |Manual retrieval|Polling and pause controls|app.js|release.cjs|Bounded snapshot|TESTED|
|18. Document Inspector needing clearer export and protection details. |Unclear output scope|Progress, text preview and export warning|app.js|release.cjs|TXT only|TESTED|
|19. Policy publishing affecting decision history without sufficient impact explanation. |Immediate publication|Impact confirmation and version comparison|app.js, main.py|release.cjs|Decision memory pruning remains|TESTED|
|20. Model Management primarily displaying configuration information. |Configuration only|Explicit provider state and loopback probe|main.py, app.js|test_local_model_check|Cloud unverified|PARTIALLY_BLOCKED|
|21. Incident management requiring stronger investigation workflows. |Sparse case display|Status filters, assignment and history|app.js, main.py|release.cjs|Fixed notes|TESTED|
|22. Audit verification needing transparent verification details. |Boolean response|Integrity scope, time and limitations|main.py, app.js|test_policy_conflict_and_disabled|No external checkpoint|TESTED|
|23. Evaluation Lab containing hardcoded dataset-size references. |Literal report size|Computed totals from confusion counts|public.js|release.cjs|Stored report|TESTED|
|24. Stored evaluation reports lacking sufficient provenance details. |Limited methodology|Dataset version, commit, UTC and environment|benchmark.py|benchmark.py|Synthetic only|TESTED|
|25. Administrator-defined member passwords instead of professional invitation-based onboarding. |Assigned passwords|One-time invitations, suspension and revocation|main.py, store.py, app.js|test_invitation_and_suspension|Manual delivery|TESTED|
|26. Authenticated product capabilities being difficult for judges to explore without registration. |Sign-in required for tools|Read-only captures and guided synthetic tour|public.js, preview images|release.cjs|Private actions still gated|TESTED|
|27. Unclear distinction between server-side detection, local model processing, simulation and real external inference. |Ambiguous local labels|Server versus mock and provider outcomes|public.js, app.js|test_local_route, browser|Live inference unverified|TESTED|
|28. Missing public Trust Center. |Missing trust content|Public read-only trust section|public.js|release.cjs|No certification|TESTED|
|29. Initial placeholder decisions and latency values that could appear before analysis. |Initial values|Empty region until analysis|index.html, public.js|release.cjs|No placeholder metrics|TESTED|
|30. Insufficiently verified authenticated workflows, responsiveness and real external integration behavior.|Incomplete integration testing|Isolated dual DB, browser, OCR and failure tests|tests, Dockerfile|TEST_RESULTS.md|External integrations unverified|PARTIALLY_BLOCKED|
