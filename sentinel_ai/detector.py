import os
from functools import lru_cache


@lru_cache(maxsize=1)
def local_model():
    import spacy

    return spacy.load("en_core_web_sm")


# sentinel_ai/detector.py
# PHI / PII detection engine for Sentinel AI.
# Local patterns with bounded matching time.

import regex as re
from sentinel_ai.registry import INDIA, CONTEXT, NAMES, NAME, classify
import hashlib
import logging
from typing import Any, Dict, List

logger = logging.getLogger("sentinel_ai.detector")

# ─── Regex patterns for common PHI/PII identifiers ───

PHI_PATTERNS: Dict[str, re.Pattern] = {
    "ssn": re.compile(r"\b(\d{3}[-–—.\s]?\d{2}[-–—.\s]?\d{4})\b"),
    "phone": re.compile(r"\b(\+?1?[-.\s]?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})\b"),
    "email": re.compile(r"\b([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})\b"),
    "dob": re.compile(
        r"\b((?:0[1-9]|1[0-2])[/\-](?:0[1-9]|[12]\d|3[01])[/\-](?:19|20)\d{2})\b"
        r"|\b((?:19|20)\d{2}[/\-](?:0[1-9]|1[0-2])[/\-](?:0[1-9]|[12]\d|3[01]))\b"
        r"|\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4})\b",
        re.IGNORECASE,
    ),
    "medical_record_number": re.compile(r"\b(MRN[:\s#]*\d{4,12})\b", re.IGNORECASE),
    "ip_address": re.compile(r"\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\b"),
    "address": re.compile(
        r"\b(\d{1,6}\s+(?:[A-Z][a-z]+\s*){1,4}(?:St(?:reet)?|Ave(?:nue)?|Blvd|Boulevard|Dr(?:ive)?|Ln|Lane|Rd|Road|Ct|Court|Way|Pl(?:ace)?|Cir(?:cle)?)\.?(?:\s*(?:#|Apt|Suite|Unit)\s*\w+)?)\b",
        re.IGNORECASE,
    ),
    "account_number": re.compile(
        r"\b(?:account|acct)[:\s#]*(\d{6,17})\b", re.IGNORECASE
    ),
    "certificate_license": re.compile(
        r"\b(?:license|cert(?:ificate)?|DEA)[:\s#]*([A-Z]{1,2}\d{5,10})\b",
        re.IGNORECASE,
    ),
    "vehicle_id": re.compile(r"\b(VIN[:\s]*[A-HJ-NPR-Z0-9]{17})\b", re.IGNORECASE),
    "device_id": re.compile(
        r"\b(?:device[_\s]?id|UDI|serial)[:\s#]*([A-Z0-9\-]{6,30})\b", re.IGNORECASE
    ),
    "url": re.compile(r"(https?://[^\s,;\"'<>]+)"),
}

# Contextual keywords that strongly suggest the presence of PHI even
# without matching a structured regex pattern.
CONTEXTUAL_PHI_KEYWORDS: Dict[str, List[str]] = {
    "diagnosis": [
        r"\b(?:diagnos(?:is|ed)|condition|disorder)[:\s]+([^\n,;]{3,60})",
        r"\bICD[\-\s]?10[:\s]*([A-Z]\d{2}(?:\.\d{1,4})?)",
    ],
    "prescription": [
        r"\b(?:prescri(?:ption|bed)|medication|med|Rx)[:\s]+([^\n,;]{3,60})",
        r"\b(\d+\s*mg\s+[A-Za-z]+(?:\s+[A-Za-z]+)?)\b",
    ],
}


class PHIEntity:
    """Represents a detected PHI entity in the text."""

    def __init__(
        self,
        entity_type: str,
        value: str,
        start: int,
        end: int,
        method: str = "regex",
        confidence: float = 1.0,
    ) -> None:
        """Initialize a PHI entity.

        Args:
            entity_type: Category of the PHI (e.g., 'ssn', 'patient_name').
            value: The matched text.
            start: Start character position in the original text.
            end: End character position in the original text.
            method: Detection method ('regex', 'llm', or 'both').
            confidence: Confidence score from 0.0 to 1.0.
        """
        self.entity_type = entity_type
        self.value = value
        self.start = start
        self.end = end
        self.method = method
        self.confidence = confidence

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary representation.

        Returns:
            Dict with entity type, value, positions, method, and confidence.
        """
        return {
            "type": self.entity_type,
            "value": self.value,
            "start": self.start,
            "end": self.end,
            "method": self.method,
            "confidence": self.confidence,
        }


def _regex_scan(text: str) -> List[PHIEntity]:
    """Run regex patterns over the text to find structured PHI.

    Args:
        text: The input text to scan.

    Returns:
        List of PHIEntity objects found by regex matching.
    """
    entities: List[PHIEntity] = []
    seen_spans: set = set()

    # Structured patterns
    for phi_type, pattern in PHI_PATTERNS.items():
        for match in pattern.finditer(text, timeout=0.15):
            span = (match.start(), match.end())
            if span not in seen_spans:
                seen_spans.add(span)
                value = match.group(0).strip()
                entities.append(
                    PHIEntity(
                        entity_type=phi_type,
                        value=value,
                        start=match.start(),
                        end=match.end(),
                        method="regex",
                        confidence=0.95,
                    )
                )

    # Contextual keyword patterns
    for phi_type, patterns in CONTEXTUAL_PHI_KEYWORDS.items():
        for pat_str in patterns:
            pat = re.compile(pat_str, re.IGNORECASE)
            for match in pat.finditer(text, timeout=0.15):
                span = (match.start(), match.end())
                if span not in seen_spans:
                    seen_spans.add(span)
                    # Use the captured group if available, otherwise full match
                    value = match.group(1) if match.lastindex else match.group(0)
                    entities.append(
                        PHIEntity(
                            entity_type=phi_type,
                            value=value.strip(),
                            start=match.start(),
                            end=match.end(),
                            method="regex",
                            confidence=0.80,
                        )
                    )

    for kind, cue in NAMES.items():
        for m in re.finditer(cue + r"[ :\t]+(?!id\b|number\b|no\b|is\b)" + NAME, text, re.I, timeout=.15):
            a, b = m.span(1)
            if not any(e.start == a and e.end == b for e in entities):
                entities.append(PHIEntity(kind, m[1], a, b, confidence=.82))
    return entities


def detect_phi(text, use_llm=True):
    if not text.strip() or len(text) > 10000:
        return dict(
            state="INCOMPLETE",
            entities=[],
            phi_detected=False,
            entity_count=0,
            method="local",
            confidence=0,
        )
    hits = _regex_scan(text)
    for name, pattern in EXTRA.items():
        for m in re.finditer(pattern, text, re.I, timeout=0.15):
            hits.append(PHIEntity(name, m.group(), *m.span(), confidence=0.85))
    # Treat additional literal appearances of identified names consistently.
    known = {(e.start, e.end) for e in hits}
    for e in hits.copy():
        if not e.entity_type.endswith("_name"):
            continue
        for match in re.finditer(r"(?<!\w)" + re.escape(e.value) + r"(?!\w)", text, re.I, timeout=0.15):
            if match.span() not in known:
                hits.append(
                    PHIEntity(
                        e.entity_type,
                        match.group(),
                        *match.span(),
                        confidence=e.confidence,
                    )
                )
                known.add(match.span())
    if os.getenv("LOCAL_NER") == "spacy":
        for entity in local_model()(text).ents:
            category = {
                "PERSON": "person_name",
                "GPE": "address",
                "ORG": "organization",
            }.get(entity.label_)
            if category:
                hits.append(
                    PHIEntity(
                        category,
                        entity.text,
                        entity.start_char,
                        entity.end_char,
                        method="spacy",
                        confidence=0.8,
                    )
                )
    items = []
    for e in sorted(hits, key=lambda x: x.start):
        high = e.entity_type in {
            "ssn",
            "secret",
            "aadhaar",
            "medical_record_number",
            "account_number",
            "pan",
            "passport",
        }
        label, domain = classify(e.entity_type, e.value)
        if any(x["start"] == e.start and x["end"] == e.end and x["type"] == e.entity_type for x in items):
            continue
        items.append(
            dict(
                e.to_dict(),
                entity_type=e.entity_type, classification=label, domain=domain,
                detector_source="spacy" if e.method == "spacy" else "local_rules",
                sensitivity="high" if high else "restricted",
                validation_status="pattern_only",
                reason="Local pattern match",
                recommended_action="BLOCK" if high else "REDACT",
            )
        )
    return dict(
        state="SENSITIVE" if items else "CLEAN",
        entities=items,
        phi_detected=bool(items),
        entity_count=len(items),
        confidence=max([e.confidence for e in hits] or [0]),
        method="regex",
        query_hash=hashlib.sha256(text.encode()).hexdigest(),
    )


EXTRA = {
    "diagnosis": r"\b(?:major depressive disorder|type [12] diabetes|hypertension diagnosis)\b"
}

EXTRA.update(INDIA)
EXTRA.update(CONTEXT)
