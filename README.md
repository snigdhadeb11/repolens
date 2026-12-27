# RepoLens

**A browser-based repository agent by Snigdha Deb**

[Launch RepoLens](https://snigdhadeb11.github.io/repolens/) · [Interactive case study](https://snigdhadeb11.github.io/product-portfolio/repolens.html) · [Agent engine](engine.mjs) · [Verification](QA.md)

## First run

1. Choose **Try OfferLens example** to inspect a pinned snapshot without calling GitHub. Use **Explore repo** for live analysis of a public owner/repository.
2. Ask “Where is the first-year balance calculated?” Open the source links and compare the evidence with the answer.
3. Ask a follow-up about tests. Export the report as Markdown.
4. For a generated explanation, enable **Use local Qwen AI** before running. Allow time for the model to download and initialize. A laptop with several GB of available memory is recommended.

## How it works

The controller reads GitHub metadata, the latest default-branch commit and a recursive tree. It pins every subsequent source link to that commit. A small nearest-centroid text classifier fitted from task examples routes the question to an overview, setup, test review, improvement or code tracing task. A path ranker selects three initial files. Observed imports change which file the agent opens next.

With Qwen enabled, the language model receives the question and a numbered list of candidate paths. It can request one additional read. The controller checks the selection against the candidate list, follows local imports and fills remaining slots by search. Qwen then ranks up to four evidence options. Both decisions restrict decoding to valid option numbers. The application derives symbols, simple equations and source links from the actual files. This avoids presenting an unverified model summary as a code fact. Check the selected passage for relevance.

Quick mode uses the classifier, static analysis and evidence extraction. It does not generate free-form answers. The model option uses [Qwen2.5-0.5B-Instruct](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct) through [Transformers.js](https://github.com/huggingface/transformers.js) in a dedicated browser worker.

## Boundaries

- Public repositories only. No account, token, paid inference API, GitHub write access or code execution.
- At most 12,000 eligible paths, six successful text reads and nine file attempts per question. Selected file types only, up to 180 KB per file. Excerpts truncate long lines.
- Large trees, unsupported languages, dynamic imports, GitHub limits and unavailable model downloads can reduce coverage. Missing evidence is not proof of absence. No measured code coverage or security audit.
- The browser requests public content from GitHub. Enabling Qwen downloads the runtime from jsDelivr and weights from Hugging Face. Questions and inference stay client-side. No telemetry or server-side prompt storage is implemented. Reload clears conversation state. Browser caches may keep model assets.
- RepoLens never executes suggested commands or opens model-generated URLs. Repository content and generated suggestions should be treated as untrusted.

## Development

Serve from a static HTTP server, for example python3 -m http.server 8000. Open http://localhost:8000. Run node test.mjs with Node.js 22 or later. There is no build step. GitHub Pages publishes the repository root.

The OfferLens example is a snapshot of [Snigdha Deb’s public project](https://github.com/snigdhadeb11/offerlens/tree/a404432bb8c2003363156c7d62aebeb45dd0b462). It never substitutes for a failed live request.
