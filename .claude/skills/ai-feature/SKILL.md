---
name: ai-feature
description: Build reliable LLM-powered features fast (structured JSON output, prompts in files, fallbacks). Use when the product needs AI, summaries, classification, extraction or recommendations.
---
# AI Feature
- One prompt file per feature in `prompts/`. System prompt states role, task, and exact JSON schema.
- Validate output with zod; retry once on parse failure; fall back to a cached/mock answer so the demo never crashes.
- Keep temperature low for extraction/classification. Stream only when it improves the demo.
- Cache responses for the demo inputs. Never call the model during a live demo path without a fallback.
- Keep API keys server-side. Log prompt + output for debugging.
- Show the AI's value visibly in the UI (before/after, confidence, sources).
