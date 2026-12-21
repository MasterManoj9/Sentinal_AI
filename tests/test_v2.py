from unittest.mock import patch
from sentinel_ai.prime import Prime
from sentinel_ai.scenarios import scenario_redact_medical


def test_failure():
    with (
        patch("sentinel_ai.prime.detect_phi", side_effect=TimeoutError),
        patch("sentinel_ai.prime.route") as send,
    ):
        assert (
            Prime(hindsight_enabled=False).process("hello", "test")["decision"]
            == "BLOCK"
        )
        send.assert_not_called()


def test_medical():
    with patch("sentinel_ai.router._route_via_cascadeflow", return_value={}) as send:
        scenario_redact_medical()
        assert "Major Depressive Disorder" not in send.call_args.args[0]


def test_restricted_states():
    for state in ("ERROR", "TIMEOUT", "INCOMPLETE", "UNCERTAIN"):
        with (
            patch(
                "sentinel_ai.prime.detect_phi",
                return_value=dict(
                    state=state, entities=[], phi_detected=False, entity_count=0
                ),
            ),
            patch("sentinel_ai.prime.route") as send,
        ):
            assert Prime().process("hello", "test")["decision"] == "BLOCK"
            send.assert_not_called()


def test_local_ner_missing():
    with (
        patch.dict("os.environ", LOCAL_NER="spacy"),
        patch("sentinel_ai.detector.local_model", side_effect=ImportError),
        patch("sentinel_ai.prime.route") as send,
    ):
        assert Prime().process("hello", "test")["decision"] == "BLOCK"
        send.assert_not_called()


def test_output_guard():
    with patch(
        "sentinel_ai.prime.route", return_value=dict(response="demo@example.org")
    ):
        r = Prime().process("hello", "test")
        assert "demo@" not in r["response"] and r["status"] == "unavailable"


def test_tokens():
    from sentinel_ai.redact import redact_text

    mapping = {}
    assert (
        redact_text(
            "राम राम",
            [
                dict(start=i, end=i + 3, value="राम", type="patient_name")
                for i in (0, 4)
            ],
            mapping=mapping,
        )
        == "[PERSON_01] [PERSON_01]"
    )
    assert mapping == {"राम": "[PERSON_01]"}
    with patch(
        "sentinel_ai.prime.route", return_value=dict(response="Hello [PERSON_01]")
    ):
        assert (
            "Example Person"
            in Prime().process("employee Example Person", "test", restore=True)[
                "response"
            ]
        )
        assert (
            "Example Person"
            not in Prime().process("employee Example Person", "test")["response"]
        )


def test_block_sanitized(caplog):
    import logging

    caplog.set_level(logging.DEBUG)
    with patch("sentinel_ai.prime.route") as send:
        r = Prime().process("SSN 000-00-0000", "test")
        send.assert_not_called()
        assert "000-00" not in str(r) + caplog.text


def test_local_route():
    with (
        patch("httpx.post", side_effect=TimeoutError) as post,
        patch("sentinel_ai.router._get_cascade_agent") as cloud,
    ):
        assert (
            Prime().process("confidential prototype", "test")["status"] == "unavailable"
        )
        assert post.call_args.args[0].startswith("http://127.0.0.1:")
        cloud.assert_not_called()
