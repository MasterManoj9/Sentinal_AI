"""Explicit, caller-controlled gateway client."""

import httpx


class Sentinel:
    def __init__(self, token, url="http://127.0.0.1:8000"):
        if not (url.startswith("https://") or url == "http://127.0.0.1:8000"):
            raise ValueError("HTTPS required")
        self.url = url
        self.headers = {"Authorization": "Bearer " + token}

    def query(self, text, execute=False):
        return (
            httpx.post(
                self.url + "/query",
                json=dict(query=text, execute=execute),
                headers=self.headers,
                timeout=30,
                trust_env=False,
            )
            .raise_for_status()
            .json()
        )


def notify(incident, deliver):
    """Only explicit delivery adapters receive category-free counts."""
    severity = incident["risk"]
    if severity not in ("low", "moderate", "high", "critical"):
        raise ValueError()
    return deliver({"event": "incident", "severity": severity})
