# Render preparation only

No release action was taken. Keep the existing service URL and GitHub paths. Do not point local tests at hosted credentials.

1. Review tracked and untracked files, especially generated screenshots. Re-run the test commands in FINAL_REPORT.md. Verify a backup and restore in staging before changing any hosted database.
2. For a new PostgreSQL database, apply the initial workspace migration first. For an existing 2.0 schema, apply only 202612210002_access.sql as the migration administrator within a transaction. Confirm the sentinal schema, backend role grants, RLS and existing data. SQLite initializes equivalent additive tables on use.
3. Keep AUDIT_KEY stable. Confirm SUPABASE_DB_URL, REGISTRATION, TEMPORARY_STORAGE, TRUSTED_ORIGINS, SENTINEL_MODE, MOCK_INFERENCE, ENABLE_CASCADE, GOOGLE_CLIENT_ID and POLICY_FILE privately. Keep mock inference on for the demo. Never bake credentials into an image.
4. With separate release authorization, stage the Docker image, test /health, /benchmarks, guest masking, registration, recovery, invitations and audit verification using synthetic staging accounts. Confirm Google origin and provider configuration independently.
5. Only after approval, use the existing Render service. Check version and health. If needed restore the previous image while retaining the additive tables. The old binary ignores suspension state, so limit access during rollback. Never drop history for rollback.
