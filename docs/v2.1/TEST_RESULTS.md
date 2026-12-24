# Verification record

| Suite | Final result |
|---|---|
| Original SQLite baseline | 67 passed |
| Python 3.12.6, SQLite | 86 passed in 10.33 s |
| Python 3.12.6, PostgreSQL 16 on loopback | 86 passed in 11.30 s |
| Migration | Both SQL files applied to disposable PostgreSQL. App-role insert/update smoke transaction rolled back |
| Chrome and WebKit | Existing browser suite and extended release journeys passed on each engine |
| Docker | Local image built. Offline PNG, JPEG and scanned PDF OCR extracted CONTACT EXAMPLE |
| Git | Whitespace check passed. Git warned about Windows line-ending conversion |

No final automated failures or pytest skips. These database runs repeat the same 86 tests. PostgreSQL suite used the test administrator for mutation and tampering tests. The app role was separately exercised in a rollback transaction. Failure checks included Google verification errors, unavailable database, missing Tesseract, unavailable report, missing Groq adapter, Ollama timeout, unavailable Hindsight and simulated download creation failure.

Release browser checks covered guest samples, nine-step demo, stale output, sign-up mismatch, reload, recovery, sign-in, incident investigation, file inspection and download contents, policies, invitations, integrity, monitoring and responsive layouts. Chrome clipboard verification passed. The WebKit run omitted clipboard permission automation. Mobile sizes are emulated. Extended dimensions were 1920×1080, 1440×900, 1366×768, 1280×800, 1024×768, 768×1024, 430×932, 390×844 and 360×800. Legacy touch coverage includes 320×568 and landscape. Visual review caught and corrected mobile upload text wrapping and guest chat overlap.

Final individual local navigation timings were 281 ms in Chrome and 171 ms in WebKit. Synthetic TXT selection-to-download-control checks after starting inspection took 99 and 93 ms respectively. A 30-call in-process TestClient sample measured health median/p95 of 1.47/2.06 ms and guest email median/p95 of 5.85/42.66 ms. HTML, JS and CSS totalled 99,337 bytes uncompressed, excluding fonts, icons and lazy preview images. These observations depend on local load.

Checks included visible control names, keyboard-compatible native controls, mobile navigation, reduced motion, empty results and overflow assertions. No Lighthouse score, formal WCAG assessment or real device claim. See [remaining dependencies](KNOWN_LIMITATIONS.md).
