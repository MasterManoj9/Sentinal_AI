# Existing Render service

Target only https://sentinal-ai-a8ig.onrender.com/ and verify its GitHub source is MasterManoj9/Sentinal_AI. Keep the existing service ID and domain. Avoid changes to DNS. Preserve any existing service data before redeploying on ephemeral storage.

The public guest experience requires no credentials. For a native Python service use Python 3.12, build with `pip install -r requirements.txt` and run `uvicorn sentinel_ai.main:app --host 0.0.0.0 --port $PORT --no-access-log`. Docker uses the root Dockerfile. Keep cloud calls disabled. Guest checks always use an in-process mock.

## Supabase PostgreSQL

1. In a fresh project, run [the workspace migration](../supabase/migrations/202612210001_workspace.sql) once as the database administrator in a transaction. Leave the sentinal schema outside the Data API.
2. Enable login for sentinal_app and assign a generated password through private database administration. Keep the role restricted to the migration grants. The backend scopes requests by organization.
3. Use the Supabase transaction pooler connection URI with the application role, project reference and URL-encoded password. Save it only in Render as SUPABASE_DB_URL. The backend requires TLS and disables prepared statements for transaction pooling. Set TEMPORARY_STORAGE=no. Without the URL, the backend uses SQLite. Changing databases starts with separate records.
4. Keep AUDIT_KEY stable and private, with at least 32 random bytes encoded as hex. Set TRUSTED_ORIGINS to the existing HTTPS origin. Keep REGISTRATION=enabled, MOCK_INFERENCE=yes, SENTINEL_MODE=production and ENABLE_CASCADE=no for the hosted demo.
5. After deployment, sign in and check Settings for PostgreSQL. Submit a synthetic request and verify its audit record after signing in again. Check database backups separately before relying on retention.

Check /health for guest_demo true and version 2.0. Confirm the public gate masks demo@example.org, rejects a synthetic password, and shows no account prompt. Verify /audit/recent rejects signed-out requests. The server should return an appropriate failure if a private workspace is unavailable. Use Render's deployment history for rollback if needed.
