# Verification

Run node test.mjs. Uses only the bundled OfferLens fixture. Covers owner/project parsing, path exclusions, relative imports, question routing, read budgets, a failed read, an invalid file selection, a valid delegated file choice, excerpt accuracy and pinned links.

## Regression case

Question — Where is the first year balance calculated?

In an early live run, a small unconstrained language model invented an averaging formula. The revised system constrains the model to choose numbered paths and evidence. Source summaries are built from scanned lines. Automated assertions require model.js line 9 as the leading result and verify the exact arithmetic terms against the pinned fixture.

## Review limits

The tests do not establish general answer accuracy. Import extraction is heuristic. Small models may pick the wrong file, and the first six reads can miss related code. Excerpts are evidence for review. The tool does not execute test suites or measure coverage.
