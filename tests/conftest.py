import os, tempfile

sandbox = tempfile.TemporaryDirectory()
os.environ.update(
    GROQ_API_KEY="",
    HINDSIGHT_API_KEY="",
    SENTINEL_MODE="testing",
    AUDIT_LOG_PATH=sandbox.name + "/events",
    SENTINEL_DB=sandbox.name + "/db",
    POLICY_FILE="policies/hipaa.json",
    OLLAMA_BASE_URL="http://127.0.0.1:1",
)
from dotenv import main

main.load_dotenv = lambda *a, **k: False

os.environ["LOCAL_NER"]="rules"
