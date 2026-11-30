# Contributing to awesome-midjourney-v9-prompts

Thank you for helping build the most reliable, source-backed prompt and demo library for **Midjourney V9**!

## What we accept

1. **Pre-release & baseline entries** — Verified examples from the immediate prior generation (clearly labeled as baseline) that serve as repeatable Day-1 test prompts.
2. **Day-1 Midjourney V9 cases & side-by-side comparisons** — Once Midjourney V9 opens publicly, we prioritize verified outputs and same-prompt before/after comparisons.
3. **Honest provenance** — Every submission must include:
   - Primary creator link (X post, GitHub repo, official doc, or demo URL)
   - Accurate model label (never label a baseline output as Midjourney V9)
   - Exact prompt text (or an honest note when the creator did not publish the full prompt)

## How to submit

- **Fastest:** Open a structured issue via the [submission form](https://github.com/BeatAPI/awesome-midjourney-v9-prompts/issues/new?template=prompt.yml).
- **Pull Request:**
  1. Add your entry to `data/cases.json`.
  2. Run `node scripts/build.mjs` to regenerate `README.md`, `README.zh-CN.md`, and `prompts/`.
  3. Open a PR with a link to the primary source.
