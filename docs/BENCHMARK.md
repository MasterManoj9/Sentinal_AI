# Synthetic evaluation

600 development and 600 held-out rows. Different wrappers and identifier families across splits, with shared language cues. Narrow pattern coverage makes these results unsuitable as real-world accuracy estimates. Baseline includes original contextual regexes. Context rules are standalone heuristics. Detector-only latency in milliseconds. Exact entity string recall. Exposure compares complete labels against captured mock requests. Local calls stubbed.

```
split,method,tp,fp,tn,fn,precision,recall,f1,fpr,fnr
dev,baseline,200,0,125,275,1.0,0.42105263157894735,0.5925925925925926,0.0,0.5789473684210527
dev,context_rules,100,0,125,375,1.0,0.21052631578947367,0.34782608695652173,0.0,0.7894736842105263
dev,hybrid,475,0,125,0,1.0,1.0,1.0,0.0,0.0
test,baseline,125,0,125,350,1.0,0.2631578947368421,0.4166666666666667,0.0,0.7368421052631579
test,context_rules,100,0,125,375,1.0,0.21052631578947367,0.34782608695652173,0.0,0.7894736842105263
test,hybrid,475,0,125,0,1.0,1.0,1.0,0.0,0.0

```
