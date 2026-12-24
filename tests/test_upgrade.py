import pytest
from sentinel_ai.prime import Prime
from sentinel_ai.redact import redact_text


@pytest.mark.parametrize("cue,name,kind", [
    ("employee","Example Person","EMPLOYEE_NAME"), ("Patient","Jane Doe","PATIENT_NAME"),
    ("Student","Sam Lee","STUDENT_NAME"), ("customer","Jane Doe","CUSTOMER_NAME"),
    ("నా పేరు","ఉదాహరణ","PERSON_NAME"), ("मेरा नाम","उदाहरण","PERSON_NAME"),
    ("my name is","Example Person","PERSON_NAME"), ("नाम","Example Person","PERSON_NAME")
])
def test_boundaries(cue, name, kind):
    r = Prime().process(f"Draft for {cue} {name}.", "demo", execute=False)
    assert r["protected"] == f"Draft for {cue} [PERSON_01]."
    assert r["findings"][0]["classification"] == kind


def test_multiple():
    r = Prime().process("Employee Jane Doe, Jane Doe and student Pat Lee. demo@example.org", "demo", execute=False)
    assert r["protected"] == "Employee [PERSON_01], [PERSON_01] and student [PERSON_02]. [EMAIL_01]"
    with pytest.raises(ValueError):
        redact_text("Name", [dict(type="email", start=0, end=1, value="Name")])


@pytest.mark.parametrize("text,kind", [("password=example","PASSWORD"), ("ABCDE0000Z","PAN")])
def test_sensitive(text,kind):
    r = Prime().process(text,"demo")
    assert r["decision"] == "BLOCK" and r["findings"][0]["classification"] == kind
    assert text not in str(r) and "PHI" not in r["reason"]

def test_provider_failures(monkeypatch):
    from unittest.mock import patch
    from sentinel_ai.router import _route_via_cascadeflow
    monkeypatch.setenv("SENTINEL_MODE","production")
    monkeypatch.setenv("ENABLE_CASCADE","yes")
    monkeypatch.setenv("MOCK_INFERENCE","no")
    with patch("sentinel_ai.router._get_cascade_agent",return_value=None):
        with pytest.raises(RuntimeError):
            _route_via_cascadeflow("test",["groq/openai-gpt-oss-120b"],{})
    engine=Prime()
    engine.hindsight_enabled=True
    with patch("sentinel_ai.prime.reflect",side_effect=RuntimeError("hidden")):
        assert "hidden" not in str(engine.reflect("demo"))


def test_overlaps_normalization():
    text="Éva E\u0301va"
    entities=[dict(type="person_name",start=0,end=3),dict(type="person_name",start=4,end=8),
              dict(type="person_name",start=1,end=2)]
    assert redact_text(text,entities,mapping={})=="[PERSON_01] [PERSON_01]"
    assert Prime().process("नमस्ते, ధన్యవాదాలు!", "demo",execute=False)["decision"]=="ALLOW"
