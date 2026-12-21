# Existing Render service

Target only https://sentinal-ai-a8ig.onrender.com/ and verify its GitHub source is MasterManoj9/Sentinal_AI. Keep the existing service ID and domain. Avoid changes to DNS. Preserve any existing service data before redeploying on ephemeral storage.

The public guest experience requires no credentials. For a native Python service use Python 3.12, build with `pip install -r requirements.txt` and run `uvicorn sentinel_ai.main:app --host 0.0.0.0 --port $PORT --no-access-log`. Docker uses the root Dockerfile. Keep cloud calls disabled. Guest checks always use an in-process mock.

For private workspaces configure a persistent private AUDIT_KEY with at least 32 random bytes encoded as hex, a writable SENTINEL_DB path on an existing persistent disk, and a trusted origin in TRUSTED_ORIGINS. Preserve existing keys. Without a key the hosted app offers guest mode. The public demo uses REGISTRATION=enabled, TEMPORARY_STORAGE=yes and MOCK_INFERENCE=yes. Users must be warned about storage resets. For durable accounts, use a persistent database. Keep SENTINEL_MODE set to production and ENABLE_CASCADE set to no. Do not place secret values in source, screenshots or messages. Review the local storage and authentication limitations before exposing private features.

Check /health for guest_demo true and version 2.0. Confirm the public gate masks demo@example.org, rejects a synthetic password, and shows no account prompt. Verify /audit/recent rejects signed-out requests. The server should return an appropriate failure if a private workspace is unavailable. Use Render's deployment history for rollback if needed.
