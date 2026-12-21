# 3 MINUTE PITCH

Imagine a college administrator asking an AI assistant to draft an email. The instruction is ordinary. The pasted text may include a student registration number, a phone number or a confidential note. The decision that matters happens before the assistant sees it.

Sentinel AI gives that decision to a gateway called Prime. It checks text locally, identifies sensitive spans and applies the organization's rules. Watch this fictional employee prompt. The left panel shows what I typed. The right panel shows the protected version and the actual JSON our mock provider received. You can compare the two directly.

Now I will switch to a synthetic password. Prime blocks the request. For confidential content it restricts processing to a local destination, and uncertain material can wait for a reviewer. Each decision leaves a record that an authorized reviewer can check for changes.

We built the prototype around everyday Indian workflows, including multilingual labels and Indian identifier formats. The next step is a supervised evaluation using more varied fictional records. We want to measure both missed information and how much useful work survives redaction.

An important design choice is separating the model from the privacy check. In this demonstration the inference service is a controlled mock. We can inspect precisely what crossed that boundary without paying a provider or sending student data off the machine.

The benchmark includes twelve hundred synthetic examples. Half are held back for evaluation. These are narrow patterns, so matching all the test prompts does not predict performance on a handwritten record, a scanned letter or a new language. That is why the product also needs review, audit access controls and careful rollout.

A security administrator can simulate stricter rules, publish a new version and return to an earlier configuration. We can test how the same case changes across policy versions. We would use those controls to learn from mistakes without accumulating a second database of private prompts.

Our starting customers would be small teams that need practical controls without running a large security department. We would start with one office, one workflow and one approved destination. A reviewer would inspect synthetic test cases before any expansion. We would compare the time spent correcting drafts, unnecessary blocks and missed identifiers. Those results would guide the next policy version.
