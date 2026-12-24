"""Run in a separate process. Synthetic inputs only."""

import os, json, csv, time, platform, subprocess, statistics, datetime, re
from pathlib import Path
from collections import Counter
from unittest.mock import patch

os.environ.update(LOCAL_NER="rules", SENTINEL_MODE="testing", GROQ_API_KEY="", HINDSIGHT_API_KEY="")
from sentinel_ai.prime import Prime
from sentinel_ai.detector import _regex_scan, detect_phi
from sentinel_ai.registry import CONTEXT


def cases():
    for group, n in zip(
        "india health finance developer corporate multilingual clean mixed".split(),
        [200, 150, 150, 150, 100, 100, 250, 100],
    ):
        for i in range(n):
            train = i < n // 2
            ref = f"{i:04}"
            name = "Sample" + chr(65 + i // 26) + chr(65 + i % 26)
            email = f"example{i}@example.invalid"
            lang = "en"
            if group == "multilingual":
                lang = "hi" if i % 2 else "te"
            entity = {
                "india": ["ZZZZZ" + ref + "Z"] if train else ["2900 0100 " + ref],
                "health": ["MRN: 0000" + ref] if train else [email],
                "finance": ["acct 000" + ref] if train else ["demo" + ref + "@upi"],
                "developer": ["password=sample" + ref]
                if train
                else ["token: synthetic" + ref],
                "corporate": ["salary 100" + ref]
                if train
                else ["Confidential design " + ref],
                "multilingual": [("नाम " if lang == "hi" else "పేరు ") + name],
                "clean": [],
                "mixed": [email, "EMP-" + ref]
                if train
                else [email, "ZZZZZ" + ref + "Z"],
            }[group]
            text = (
                (
                    ("Draft a short note " if train else "Review this example ")
                    + str(i)
                    + " / "
                    + ", ".join(entity)
                )
                if entity
                else (("Describe planet " if train else "Explain lesson ") + str(i))
            )
            action = {
                "india": "BLOCK",
                "health": "BLOCK" if train else "REDACT",
                "finance": "BLOCK" if train else "REDACT",
                "developer": "BLOCK",
                "corporate": "REDACT" if train else "LOCAL_ONLY",
                "mixed": "REDACT" if train else "BLOCK",
                "clean": "ALLOW",
            }.get(group, "REDACT")
            yield ("dev" if train else "test", group, lang, text, entity, action)


def metrics(c):
    tp, fp, tn, fn = (c[k] for k in ("tp", "fp", "tn", "fn"))
    return dict(
        tp=tp,
        fp=fp,
        tn=tn,
        fn=fn,
        precision=tp / max(1, tp + fp),
        recall=tp / max(1, tp + fn),
        f1=2 * tp / max(1, 2 * tp + fp + fn),
        fpr=fp / max(1, fp + tn),
        fnr=fn / max(1, fn + tp),
    )


if __name__ == "__main__":
    report = dict(
        version="synthetic-2.1", platform=platform.system(),
        date=str(datetime.datetime.now(datetime.timezone.utc)),
        python=platform.python_version(),
        base_commit=subprocess.check_output(
            ["git", "rev-parse", "HEAD"], text=True
        ).strip(),
        working_tree=True,
    )
    samples = list(cases())
    assert len(set(x[3] for x in samples)) == 1200
    engine = Prime(hindsight_enabled=False)
    for split in ["dev", "test"]:
        results = report[split] = {}
        for method in ["baseline", "context_rules", "hybrid"]:
            counts = Counter()
            categories = {}
            times = []
            for s, g, l, t, entities, expected in samples:
                if s != split:
                    continue
                start = time.perf_counter()
                if method == "baseline":
                    hits = [x.value for x in _regex_scan(t) if x.confidence == .95]
                elif method == "context_rules":
                    hits = [
                        m.group()
                        for pattern in CONTEXT.values()
                        for m in re.finditer(pattern, t, re.I)
                    ]
                else:
                    hits = [e["value"] for e in detect_phi(t)["entities"]]
                times.append((time.perf_counter() - start) * 1000)
                key = (
                    ("tp" if entities else "fp")
                    if hits
                    else ("fn" if entities else "tn")
                )
                counts[key] += 1
                for k in (g, l):
                    categories.setdefault(k, Counter())[key] += 1
                counts["entities"] += len(entities)
                counts["matched"] += sum(e in hits for e in entities)
                if method == "hybrid":
                    with patch("httpx.post", side_effect=TimeoutError):
                        r = engine.process(t, "synthetic")
                    counts["correct"] += r["decision"] == expected
                    payload = r["payload"]
                    counts["routed"] += bool(payload) == (expected in {"ALLOW","REDACT"})
                    if expected == "REDACT":
                        # Preserve the original full-cue labels for exact recall. Only
                        # the name value within a multilingual cue should disappear.
                        targets = [name.split(" ",1)[-1] if g=="multilingual" else name for name in entities]
                        counts["maskable"] += 1
                        counts["complete"] += bool(r["protected"]) and all(name not in r["protected"] for name in targets)
                        context = t
                        for target in targets:
                            context = context.replace(target,"")
                        counts["context"] += re.sub(r"\[[A-Z_]+_\d+\]", "", r["protected"]) == context
                    counts["sent"] += bool(payload)
                    counts["exposed"] += int(
                        bool(payload) and any(e in payload["prompt"] for e in entities)
                    )
                    counts["blocked_sent"] += int(
                        bool(payload) and r["decision"] == "BLOCK"
                    )
                    counts["local_sent"] += int(
                        bool(payload) and r["decision"] == "LOCAL_ONLY"
                    )
            results[method] = dict(
                metrics(counts),
                entity_recall=counts["matched"] / counts["entities"],
                mean_ms=statistics.mean(times),
                median_ms=statistics.median(times),
                p95_ms=sorted(times)[int(.95*len(times))-1],
                groups={k: metrics(v) for k, v in categories.items()},
            )
            if method == "hybrid":
                results[method].update(
                    policy_accuracy=counts["correct"] / len(times),
                    completeness=counts["complete"]/max(1,counts["maskable"]),
                    context_preservation=counts["context"]/max(1,counts["maskable"]),
                    routing_accuracy=counts["routed"]/len(times),
                    mock_requests=counts["sent"],
                    exposed=counts["exposed"],
                    blocked_sent=counts["blocked_sent"],
                    local_sent=counts["local_sent"],
                )
    Path("sentinel_ai/results.json").write_text(json.dumps(report, indent=2))
    with open("docs/results.csv", "w", newline="") as f:
        w = csv.writer(f)
        keys = list(metrics(Counter()))
        w.writerow(["split", "method", *keys])
        for s in ("dev", "test"):
            for k, v in report[s].items():
                w.writerow([s, k, *[v[m] for m in keys]])
    Path("docs/BENCHMARK.md").write_text(
        "# Synthetic evaluation\n\n600 development and 600 held-out rows. Different wrappers and identifier families across splits, with shared language cues. Narrow pattern coverage makes these results unsuitable as real-world accuracy estimates. Baseline uses structured expressions. Exact entity labels retain multilingual cues, so context-preserving masks may score lower on strict string matching. Routing accuracy compares mock capture to the expected transmission decision. Context rules are standalone heuristics. Detector-only latency in milliseconds. Exact entity string recall. Exposure compares complete labels against captured mock requests. Local calls stubbed.\n\n```\n"
        + Path("docs/results.csv").read_text()
        + "\n```\n"
    )
    with Path("docs/BENCHMARK.md").open("a", encoding="utf8") as f:
        f.write("\n\n"+report["version"]+" · "+report["date"]+" · Python "+report["python"]+" · base "+report["base_commit"]+"\n")
        for key,value in report["test"]["hybrid"].items():
            if key != "groups":
                f.write(f"\n- {key} {value}")
    print({k: v for k, v in report["test"]["hybrid"].items() if k != "groups"})
