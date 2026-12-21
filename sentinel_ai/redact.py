def redact_text(text, entities, placeholder_template="[REDACTED-{TYPE}]", mapping=None):
    spans = []
    for e in entities:
        a, b = e["start"], e["end"]
        if not 0 <= a < b <= len(text):
            raise ValueError()
        v = e.get("value")
        if v and v not in text[a:b]:
            a = text.index(v)
            b = a + len(v)
        spans.append((a, b, e["type"]))
    merged = []
    for a, b, k in sorted(spans):
        if merged and a < merged[-1][1]:
            merged[-1][1] = max(b, merged[-1][1])
        else:
            merged.append([a, b, k])
    for a, b, k in reversed(merged):
        token = placeholder_template.replace("{TYPE}", k.upper())
        if mapping is not None and k == "patient_name":
            token = mapping.setdefault(text[a:b], f"[PERSON_{len(mapping) + 1:02}]")
        text = text[:a] + token + text[b:]
    return text


def redact_for_logging(text: str, entities: list) -> str:
    """Create a redacted version of text suitable for audit logs.

    Similar to redact_text but uses a compact format for log readability.

    Args:
        text: The original text.
        entities: List of detected entity dicts.

    Returns:
        Redacted text with compact markers.
    """
    return redact_text(text, entities, placeholder_template="[***{TYPE}***]")


def get_redaction_summary(entities: list) -> dict:
    """Generate a summary of redactions by entity type.

    Args:
        entities: List of detected entity dicts.

    Returns:
        Dict mapping entity type to count of redactions.
    """
    summary: dict = {}
    for entity in entities:
        etype = entity.get("type", "unknown").upper()
        summary[etype] = summary.get(etype, 0) + 1
    return summary
