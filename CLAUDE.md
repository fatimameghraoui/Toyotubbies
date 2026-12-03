# Team Toytubbies — Kodikos 3 Hackathon Context

> Read this first. Keep it updated. Anything marked `TODO` gets filled at kickoff (Thu 03 Dec, 20:00).

## Event
- **Kodikos 3** (Ingeniums Club) — theme: **"Hack the Future of Business"** (bridge business + tech: automation, data-driven strategy, real business problems).
- **Venue:** ESI Sidi Bel Abbès. **Start:** Thu 03 Dec 2026, 20:00 (check-in 17:00, opening 19:00, dinner 22:00–22:30).
- **Duration:** site says both "36 hours" and "48-hour challenge" → confirm the exact deadline with organizers. `TODO: submission deadline = ____`
- **Field:** 16 teams / 64 participants. We are a team of 4.
- **Rules & judging criteria:** `TODO: paste here at kickoff (criteria, weights, submission format, demo length, allowed tech/AI tools)`

## The challenge
- **Problem statement given:** `TODO`
- **Chosen problem / user / pain point:** `TODO`
- **One-line pitch:** `TODO: For <who>, <product> does <what> so they <outcome>, unlike <alternative>.`
- **Why we win (judging angle):** `TODO`

## Team
| Member | Role | Owns |
|---|---|---|
| Katia | Tech lead / full stack | architecture, backend (Node/Express), integration |
| `TODO` | Frontend / UI | |
| `TODO` | AI / data | |
| `TODO` | Pitch / product / demo | |

## Default stack (change only if the challenge forces it)
- Frontend: Next.js (App Router) + Tailwind + shadcn/ui
- Backend: Node.js + Express (or Next route handlers if small)
- DB: Postgres (Neon) with Drizzle or Prisma
- AI: LLM API calls with strict JSON outputs, one prompt file per feature
- Deploy: Vercel (front) + Render/Railway (API). Deploy on Day 1, not on the last hour.

## Working rules (for Claude Code and Copilot)
1. **Demo-first.** Always protect one end-to-end happy path that works live. Features outside it are secondary.
2. **Smallest thing that demos.** No auth, settings pages, or admin panels unless the challenge needs them. Seed data over real integrations.
3. **Small commits, small branches.** One feature = one branch = one PR-sized change. Pull/rebase before starting. Never force-push `main`.
4. **Contracts before code.** API shapes and DB schema are written in `docs/contracts.md` first so frontend and backend work in parallel.
5. **No secrets in git.** `.env` is ignored; share keys via private chat. Provide `.env.example`.
6. **Mock early.** If an API or model isn't ready, ship a typed mock so the UI is never blocked.
7. **Every feature ends with:** it runs locally, it's deployed, it's in the demo script.
8. Prefer boring, well-known libraries. No new dependency without saying why.
9. Code style: TypeScript strict, small functions, clear names, comments only for the non-obvious.

## Time plan (adjust once deadline confirmed)
- **H0–H2:** understand problem, pick idea, write pitch line, split roles, repo + deploy skeleton.
- **H2–H8:** contracts, schema, core happy path (vertical slice).
- **H8–H20:** features that raise the judging score, polish UI, seed data.
- **H20–H28:** sleep in shifts, bug bash, deploy stable build.
- **Last 6h:** FREEZE features. Demo script, slides, video backup, README, rehearsals x3.

## Status log (update every few hours)
- `TODO`
