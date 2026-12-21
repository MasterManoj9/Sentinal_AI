import pytest
from sentinel_ai.prime import Prime


@pytest.mark.parametrize(
    "q",
    [
        "नाम उदाहरण",
        "పేరు నమూనా",
        "2345 0000 1111",
        "ABCDE0000Z",
        "demo@upi",
        "SAP ID 000001",
        "DEMO0000001",
        "password=example",
        "EMP-0001",
    ],
)
def test_local(q):
    assert Prime().process(q, "test")["decision"] in ("BLOCK", "REDACT")
