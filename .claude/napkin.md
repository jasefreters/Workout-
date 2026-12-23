# Napkin runbook

Rules that keep coming up here. Reprioritise on every read, keep at most 10 per category, and drop what no longer matters.

## Domain behaviour guardrails
1. **[2026-12-23] `main` is not the live version**
   Do instead: branch from `ccr-5dc7d25b-nesliq` until they are merged.
2. **[2026-12-23] Phones keep the old version**
   Do instead: bump `APP_VERSION` and every `?v=` together.

## Execution & validation
1. **[2026-12-23] Top-level `const`s aren't on `window`**
   Do instead: use names like `state` and `bestEver` directly in `page.evaluate`.
