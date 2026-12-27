# Product brief

A developer opening an unfamiliar repository needs a first reading path, a way to check an explanation and a concrete next action. Success means locating the relevant code and explaining it accurately.

## Core tasks

- Accept public GitHub URLs and owner/repository names. Distinguish live requests from bundled examples.
- Choose sources for a question, follow references within a strict budget, recover from individual read failures and show an activity log.
- Support local inference with a visible opt-in for the download. Clearly distinguish generated prose from extracted information.
- Link excerpts to pinned commits and line ranges. Preserve previous file context for follow-ups. Export a readable report.
- Avoid private credentials and never execute source files or apply edits.

## Trade-offs

A small browser model keeps the app independent of a paid endpoint but has limited context and accuracy. A narrow read budget reduces requests but can miss important files. Static import detection cannot reconstruct a full call graph. Every improvement is a review prompt, not a verified defect.
