# sentinel_ai/prime.py
# Prime — the compliance gate agent inside Sentinel AI.
# Orchestrates the full compliance pipeline: detect PHI, recall memory,
# evaluate policy, route to approved models, redact as needed, and log
# return sanitized event metadata to the API.

import logging
import time
from typing import Any, Dict, List, Optional

from sentinel_ai.config import SentinelConfig
from sentinel_ai.detector import detect_phi
from sentinel_ai.gate import evaluate
from sentinel_ai.memory import recall_rules, reflect
from sentinel_ai.router import route

logger = logging.getLogger("sentinel_ai.prime")


class Prime:
    """Prime is the compliance gate agent inside Sentinel AI.

    Prime intercepts AI queries, detects regulated data (HIPAA PHI by default),
    and routes them only to approved models while blocking non-compliant ones.
    Persistence is owned by the authenticated API layer.
    """

    def __init__(
        self,
        policy_path: Optional[str] = None,
        hindsight_enabled: bool = True,
        config: Optional[SentinelConfig] = None,
    ) -> None:
        """Initialize the Prime compliance gate agent.

        Args:
            policy_path: Path to the compliance policy JSON file.
                         Uses default from config if not provided.
            hindsight_enabled: Whether to enable Hindsight memory integration.
            config: Optional SentinelConfig instance. Creates a new one if not provided.
        """
        self.config = config or SentinelConfig()

        if policy_path:
            self.config.policy_file = policy_path
            self.config.policy = self.config._load_policy()

        self.policy = self.config.policy
        self.hindsight_enabled = hindsight_enabled and self.config.hindsight_enabled
        self.agent_name = self.policy.get("agent_name", "Prime")
        self.project_name = self.policy.get("project_name", "Sentinel AI")

        logger.info(
            f"{self.agent_name} initialized. "
            f"Policy: {self.policy.get('framework', 'unknown')}. "
            f"Hindsight: {'enabled' if self.hindsight_enabled else 'disabled'}. "
            f"Approved models: {self.config.approved_models}."
        )

    def process(
        self,
        query,
        client_id,
        requested_model=None,
        *,
        execute=True,
        history=None,
        rules=(),
        role="",
        restore=False,
    ):
        from sentinel_ai.redact import redact_text
        from sentinel_ai.detector import detect_phi as verify

        start = time.monotonic()
        timings = {}
        def timed(name, fn, *args, **kwargs):
            before = time.perf_counter_ns()
            try:
                return fn(*args, **kwargs)
            finally:
                timings[name] = (time.perf_counter_ns() - before) / 1e6
        state = "ERROR"
        action = "BLOCK"
        safe = ""
        outcome = {}
        reason = "Mandatory checks unavailable"
        mapping = {}
        findings = []
        types = []
        spans = []
        try:
            d = timed("detection", detect_phi, query, use_llm=False)
            state = d["state"]
            es = d["entities"]
            if (
                state != ("SENSITIVE" if es else "CLEAN")
                or d["entity_count"] != len(es)
                or d["phi_detected"] != bool(es)
            ):
                raise ValueError()
            types = sorted(set(e["type"] for e in es))
            findings = [{k:e[k] for k in ("classification","domain","sensitivity","confidence","start","end")} for e in es]
            spans = [[e["start"], e["end"]] for e in es]
            decision = timed("policy", evaluate,
                d, self.policy, client_id, history or [], requested_model
            )
            action = decision["decision"]
            reason = (
                decision["reason"]
                if not requested_model or requested_model in self.config.approved_models
                else "Requested model is not approved"
            )
            if action != "BLOCK":
                for key, value in [("internal", "LOCAL_ONLY"), ("ambiguous", "REVIEW")]:
                    if key in types:
                        action = value
                        reason = "Restricted category " + key
                for rule in rules:
                    if (
                        (rule["entity"] in types or rule["entity"] == "patient_name" and any(t.endswith("_name") for t in types))
                        and rule["role"] in ("*", role)
                        and ["REDACT", "LOCAL_ONLY", "REVIEW", "BLOCK"].index(
                            rule["decision"]
                        )
                        >= ["REDACT", "LOCAL_ONLY", "REVIEW", "BLOCK"].index(action)
                    ):
                        action = rule["decision"]
                        reason = "Organization rule for " + rule["entity"]
                        break
                if action in ("ALLOW", "REDACT", "LOCAL_ONLY"):
                    if any(
                        query[e["start"] : e["end"]].find(e["value"]) < 0 for e in es
                    ):
                        raise ValueError()
                    if len(es) > 256:
                        raise ValueError()
                    safe = timed("redaction", redact_text, query, es, mapping=mapping)
                    if not safe.strip():
                        raise ValueError()
                    if any(token in query for token in mapping.values()):
                        raise ValueError()
                    if timed("verification", verify, safe, False)["state"] != "CLEAN" or any(
                        e["value"].casefold() in safe.casefold() for e in es
                    ):
                        raise ValueError()
        except Exception as exc:
            action = "BLOCK"
            safe = ""
            state = (
                "TIMEOUT"
                if isinstance(exc, TimeoutError)
                else state
                if state in ("UNCERTAIN", "INCOMPLETE", "TIMEOUT")
                else "ERROR"
            )
            reason = "Mandatory checks failed"
        status = "withheld" if action in ("BLOCK", "REVIEW") else "preview"
        if safe and execute:
            local = action == "LOCAL_ONLY" or requested_model == "ollama/llama3.1"
            try:
                models = (
                    [requested_model]
                    if requested_model
                    else self.config.approved_models
                )
                if local:
                    if "ollama/llama3.1" not in self.config.approved_models:
                        raise ValueError()
                    models = ["ollama/llama3.1"]
                outcome = timed("provider", route,
                    safe,
                    dict(decision="REDACT" if es else "ALLOW", protected=safe),
                    dict(self.policy, local=local, approved_models=models),
                )
                outcome = dict(outcome)
                status = outcome.get("status", "processed")
                response = outcome["response"]
                if timed("response", verify, response, False)["state"] != "CLEAN":
                    raise ValueError()
                if restore and time.monotonic() - start < 60:
                    for value, token in mapping.items():
                        if token.startswith("[PERSON_"):
                            response = response.replace(token, value)
                    outcome["response"] = response
            except Exception:
                outcome = {}
                status = "unavailable"
        mapping.clear()
        import uuid

        return dict(
            decision=action,
            reason=reason,
            response=outcome.get(
                "response", reason if not safe else "No inference result"
            ),
            model_used=outcome.get("model_used", "none"),
            cost=outcome.get("cost", 0),
            latency_ms=(time.monotonic() - start) * 1000, timings=timings,
            audit_id=str(uuid.uuid4()),
            phi_detected=bool(types),
            entity_count=len(spans),
            detection_method="local",
            state=state,
            redacted=bool(types and safe),
            escalated=outcome.get("escalated", False),
            categories=types, findings=findings,
            spans=spans,
            protected=safe,
            payload=outcome.get("payload"),
            status=status,
            risk={"BLOCK": "critical", "ALLOW": "low", "REDACT": "moderate"}.get(
                action, "high"
            ),
            policy=self.policy["framework"],
        )

    def recall(self, client_id: str) -> List[Dict[str, Any]]:
        """Pull past decisions for a client from Hindsight memory.

        Args:
            client_id: The client identifier to query history for.

        Returns:
            List of past decision dicts. Empty if Hindsight is unavailable.
        """
        if not self.hindsight_enabled:
            logger.info("Hindsight is disabled. No recall available.")
            return []

        try:
            return recall_rules(client_id)
        except Exception as e:
            logger.warning("Recall unavailable")
            return []

    def reflect(self, client_id: str) -> Dict[str, Any]:
        """Use Hindsight's reflect feature to surface patterns for a client.

        Analyzes accumulated decisions to identify trends, repeated violations,
        or compliance improvements over time.

        Args:
            client_id: The client identifier to analyze.

        Returns:
            Dict with pattern analysis. Empty analysis if unavailable.
        """
        if not self.hindsight_enabled:
            return {
                "client_id": client_id,
                "analysis": "Hindsight memory is disabled. No pattern analysis available.",
                "source": "disabled",
            }

        try:
            return reflect(client_id)
        except Exception as e:
            logger.warning("Reflection unavailable")
            return {
                "client_id": client_id,
                "analysis": "Reflection unavailable",
                "source": "error",
            }
