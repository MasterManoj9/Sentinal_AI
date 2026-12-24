# API changes

The original routes and lower-case detector keys remain available. Prompt results add findings with domain, classification, confidence, sensitivity and code-point offsets, plus measured stage timings. New names have distinct category keys. Legacy patient-name restrictions conservatively cover other name types. Existing stored records are unchanged.

| Route | Access and purpose |
|---|---|
| GET /benchmarks | Public numeric aggregate allowlist with synthetic dataset version and date |
| GET /evaluation | Authenticated stored metrics using the same sanitized schema |
| GET /audit/recent | Authorized roles, epoch since and until, offset and limit up to 1,000 |
| GET /audit/stats | Request counts, daily activity, blocks and current queues |
| GET /audit/integrity | Workspace verification, record scope and timestamp. Original /audit/verify keeps its boolean response |
| GET and POST /invitations | Workspace manager list and create |
| POST /invitations/accept | Single-use code, name and password. The server binds workspace and role |
| POST /invitations/revoke/{ref} | Manager invalidates an invitation |
| POST /access/{uid} | Manager changes a non-manager's role and active, suspended or revoked state |
| POST /password and /sessions/end | Current password required for change. Both operations end every session for this account |
| POST /workspace/check-local | Manager or administrator, fixed loopback Ollama model-list probe, no prompt |

The legacy POST /members/{role} remains manager-only for compatibility. The UI uses invitations. Public PRIME runs in the browser. The legacy support flag on /guest/query remains locked. No new unauthenticated path to /chat exists.
