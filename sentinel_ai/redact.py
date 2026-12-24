def redact_text(text, entities, placeholder_template="[REDACTED-{TYPE}]", mapping=None):
    spans = []
    for e in entities:
        a, b = e["start"], e["end"]
        if not 0 <= a < b <= len(text):
            raise ValueError()
        v = e.get("value")
        if v and v not in text[a:b]:
            raise ValueError("Invalid entity offsets")
        spans.append((a, b, e["type"]))
    merged = []
    for a, b, k in sorted(spans):
        if merged and a < merged[-1][1]:
            merged[-1][1] = max(b, merged[-1][1])
        else:
            merged.append([a, b, k])
    import unicodedata
    from collections import Counter
    counts, tokens, chunks = Counter(), {}, []
    cursor = 0
    for a, b, k in merged:
        label = "PERSON" if k.endswith("_name") else {
            "employee":"EMPLOYEE_ID", "student":"STUDENT_ID"
        }.get(k, k.upper())
        key = (label, unicodedata.normalize("NFC", text[a:b]).casefold())
        if key not in tokens:
            counts[label] += 1
            tokens[key] = (f"[{label}_{counts[label]:02}]" if mapping is not None
                           else placeholder_template.replace("{TYPE}", label))
        token = tokens[key]
        if mapping is not None:
            mapping.setdefault(text[a:b], token)
        chunks.extend((text[cursor:a], token))
        cursor = b
    text = "".join(chunks) + text[cursor:]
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
