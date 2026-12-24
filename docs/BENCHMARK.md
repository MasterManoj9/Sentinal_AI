# Synthetic evaluation

600 development and 600 held-out rows. Different wrappers and identifier families across splits, with shared language cues. Narrow pattern coverage makes these results unsuitable as real-world accuracy estimates. Baseline uses structured expressions. Exact entity labels retain multilingual cues, so context-preserving masks may score lower on strict string matching. Routing accuracy compares mock capture to the expected transmission decision. Context rules are standalone heuristics. Detector-only latency in milliseconds. Exact entity string recall. Exposure compares complete labels against captured mock requests. Local calls stubbed.

```
split,method,tp,fp,tn,fn,precision,recall,f1,fpr,fnr
dev,baseline,200,0,125,275,1.0,0.42105263157894735,0.5925925925925926,0.0,0.5789473684210527
dev,context_rules,50,0,125,425,1.0,0.10526315789473684,0.19047619047619047,0.0,0.8947368421052632
dev,hybrid,475,0,125,0,1.0,1.0,1.0,0.0,0.0
test,baseline,125,0,125,350,1.0,0.2631578947368421,0.4166666666666667,0.0,0.7368421052631579
test,context_rules,50,0,125,425,1.0,0.10526315789473684,0.19047619047619047,0.0,0.8947368421052632
test,hybrid,475,0,125,0,1.0,1.0,1.0,0.0,0.0

```


synthetic-2.1 · 2026-12-23 17:12:53.848575+00:00 · Python 3.12.6 · base d96b4eee7ecd5f557d54cbb0e904695be5c5da40

- tp 475
- fp 0
- tn 125
- fn 0
- precision 1.0
- recall 1.0
- f1 1.0
- fpr 0.0
- fnr 0.0
- entity_recall 0.9047619047619048
- mean_ms 0.6699411680650277
- median_ms 0.5999499699100852
- p95_ms 1.1745999800041318
- policy_accuracy 1.0
- completeness 1.0
- context_preservation 1.0
- routing_accuracy 1.0
- mock_requests 325
- exposed 0
- blocked_sent 0
- local_sent 0