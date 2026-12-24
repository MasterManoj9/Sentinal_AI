# Stored synthetic evaluation

Run `python benchmark.py` at the repository root with the dependencies installed. It rewrites [JSON](../../sentinel_ai/results.json), [CSV](../results.csv) and [Markdown](../BENCHMARK.md). The JSON identifies the base commit, working-tree run, UTC time, Python version and OS. The public view permits only aggregate metrics and predefined group names.

Synthetic-2.1 uses 1,200 distinct generated strings. Each group splits equally into development and held-out tests. Values and wrappers vary across splits, but both use shared templates and cues. This is a regression benchmark with synthetic labels, not an independent estimate of population accuracy.

| Held-out method | TP | TN | FP | FN | Precision | Recall | F1 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Structured expressions |125|125|0|350|100%|26.32%|41.67%|
| Standalone context rules |50|125|0|425|100%|10.53%|19.05%|
| Combined detector |475|125|0|0|100%|100%|100%|

Combined exact labeled-value recall was 90.48%. The source labels include Hindi and Telugu cues with synthetic Latin names. The detector now extracts the name alone. The exact comparison retains those original labels. The separate masking and context checks strip only the expected name portion and compare remaining text after removing placeholders. They both passed on all expected REDACT examples. Native-script cases also run in tests/test_upgrade.py.

Policy match and expected mock transmission match were 100%. Of 325 captured mock requests, zero contained a complete labeled value and none came from BLOCK or LOCAL_ONLY. This check cannot prove absence of all partial leakage. Detector median was 0.600 ms and p95 was 1.175 ms. Local NER and real external inference were excluded.
