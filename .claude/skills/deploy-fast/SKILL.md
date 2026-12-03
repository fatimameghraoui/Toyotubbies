---
name: deploy-fast
description: Get a deployed skeleton online in the first hours and keep it stable. Use at project start and before every milestone and the final freeze.
---
# Deploy Fast
- H0-H3: deploy an empty Next.js app (Vercel) + API (Render/Railway) + Postgres (Neon). Share the URL.
- Set env vars in the platform, keep `.env.example` updated.
- Deploy after each merged feature; keep a stable demo URL separate from the dev one if possible.
- Pre-demo checklist: cold start warmed, seed data loaded, demo account works, no console errors, backup video recorded, localhost fallback ready.
- Add `/health` endpoint and a README with setup + live URL.
