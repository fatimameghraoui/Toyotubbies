# Team Toytubbies — Kodikos 3.0 Context

> Read this file fully at the start of every session. It is the source of truth.




## Event (from the official Problematic PDF)
- **Kodikos 3.0** (Ingeniums Club) — business-oriented hackathon. Goal: think like a founder, not just code.
- **Sprint:** Thu 3 Dec 2026, 20:00 → **Sat 5 Dec 2026, 08:00 (hard deadline, `main` frozen)**. Pitches Sat 5 Dec: **5 min + Q&A**.
- **Hour 10 = Problem Gate:** submit the Valid Problem Form → PASS / REDIRECT / REJECT. Build only after PASS.
- **Statement:** "Identify a real, painful problem in the Algerian economy, solve it through a software startup that can be bootstrapped to profitability locally, and design it to scale internationally."
- Team of 4. Synthetic/anonymized data ONLY (no real patient or company data).

## Pools (pick ONE, one real painful problem inside it)
1. **Healthcare Ops & Access** — payer: clinic owner/ops director. Patient access, appointment prep, document completeness, referrals, billing admin, medical stock/expiry, capacity. OUT: diagnosis, prescriptions, clinical decisions.
2. **Data & Business Intelligence** — payer: supply-chain/ops director, CFO. Stock allocation & expiry, inter-branch transfers, demand/procurement planning, profitability leakage, credit risk & collections. OUT: dashboards without an action, generic analytics, consumer apps.
3. **Agronomy & Cold-Chain** — producers, aggregators, cold-chain operators. Cold-storage spoilage prioritization, phone-based produce grading, loading certificates.
4. **Open Founder Track (wildcard)** — original B2B: SME G50/CNAS compliance, import/customs pre-checks, etc.

**Chosen pool / problem / named buyer / measured cost:** `TODO`
**One-line pitch:** `TODO: For <buyer>, <product> does <what> so they <measurable outcome>, unlike <current workaround>.`
**The ONE number our PoC moves:** `TODO`

## What wins (100 pts) — every decision must serve this
| Block | Pts | What judges want (artifact required, else capped at 50%) |
|---|---|---|
| Business | 55 | Problem & customer evidence (signed Valid Problem Form + conversation log, 3+ real conversations, 5+ is strong; commitment signals: LOI, pilot, prepayment) • Offer & price one-pager (value in money/time vs current alternative) • Bottom-up market size + alternatives table (incl. spreadsheets) • Go-to-market: channel plan + one real action shown • Business model & expansion path • Lean stack + one-page legal map (Law 18-07, ANPDP, Law 18-11 for health, human oversight) |
| Marketing & Comm | 20 | Cohesive brand system, promo visuals, channel strategy, hook/voice/messaging |
| Product & Eng | 25 | Working prototype end-to-end on realistic data (reproducible from README), clean modular repo, UX flow (Figma), responsive UI |

Tie-breakers: Problem & Customer Evidence, then Working Prototype.
Judges score what is SHOWN and may phone 2–3 prospects. **Never fake evidence** (fake quotes/prospects = evidence 0 + −15 pts; exaggerating = −5; fraud = DQ).

## Hard rules from the organizers
tell why if we add an ai fonctinality 

we should always see the idea from the algerian view make moeny from it most importent thing
and 
we real information not a fake anything and chcck the legale visiblility in algeria law
- **AI must be necessary.** Show accuracy on a small labeled test set (20–30 samples, synthetic/anonymized and marked as such) vs a spreadsheet/simple-rules baseline. If a rule does the job, the AI score drops.
- **Not rewarded:** generic LLM chatbot wrappers, two-sided marketplaces, dashboards without an action, unverifiable traction, features nobody asked for. Avoid B2G; prefer B2B product (SaaS or SaaS+service hybrid).
- **No custom authentication** (use prebuilt/none). Core workflow must be built during the sprint. Declare open-source libs/boilerplate.
- **Disclose AI coding tools (Claude Code, Copilot) in the README.**
- A human stays in control of every consequential step.
- Keep a **recorded backup demo** in case internet fails.
- Mentors (8, shifts of 1.5h) advise but don't score → **keep a mentor log** (advice + what we changed).

## Submission checklist (before Sat 5 Dec 08:00)
- [ ] Public GitHub repo, organized, meaningful README (setup, AI tools used, synthetic-data note). **No commits to `main` after deadline.**
- [ ] Figma: user journey, core screens, brand sheet, applied examples (do not edit after deadline)
- [ ] Pitch deck (5 min): Problem → Evidence → Live AI Demo → Business Model & Pricing → Go-to-Market
- [ ] Product Summary & Evidence Pack (one doc, one page per line): signed Valid Problem Form + conversation log, offer & price, market size & alternatives, channel plan + screenshot, business model, lean stack & legal map, positioning & messaging + audience test note, AI results table, mentor log, promo asset links

## Team
| Member | Role | Owns |
|---|---|---|
| Katia | Tech lead / full stack | architecture, backend (Node/Express), integration, GitHub, **deployment** |
| Fatima | Frontend / UI | screens, responsive UI, Figma implementation |
| Ghada | AI / data | AI feature, synthetic test set, baseline vs model results table |
| Ahlem | Pitch / product / demo | customer interviews, evidence pack, pricing, deck, demo script |

## Default stack (change only if the problem forces it)
- Next.js (App Router) + Tailwind + shadcn/ui; backend via Next.js route handlers (separate Express only if truly needed)
- Postgres (Neon) with Drizzle or Prisma — synthetic seed data
- AI: LLM API with strict JSON outputs, one prompt file per feature, always compared against a simple-rules baseline
- No custom auth

## Git & delivery workflow (IMPORTANT)
**Claude Code NEVER pushes to GitHub and NEVER deploys. Katia does both herself.**
Do not run `git push`, do not open PRs, do not touch remotes, hosting config or secrets. Local commits are fine only if Katia asks for them.

When a slice/feature is finished, Claude Code must:
1. **Check it:** run typecheck (`tsc --noEmit`), lint, build (`npm run build`), and tests if any. Run the happy path locally and confirm it works. Fix failures first.
2. **Review the diff** (`git diff`): no secrets, no `.env`, no real personal data, no stray debug code.
3. **Stop and report in 3-5 lines:** what was built, what was checked and the result, the files changed, and anything user must do before pushing/deploying (env vars, migrations, seed).
4. Suggest a commit message (`feat: ...`, `fix: ...`) for Katia to use, but do not run the push.
5. user reviews, commits, pushes to GitHub, and deploys.

## Working rules
1. **Demo-first.** Protect one end-to-end happy path that works live. It must move the ONE number.
2. **Smallest thing that demos.** No settings pages, admin panels, or auth. Seed data over real integrations.
3. **Contracts before code.** API shapes and DB schema in `docs/contracts.md` first so front and back work in parallel.
4. **Mock early** with typed mocks so the UI is never blocked.
5. **No secrets in git.** `.env` ignored; provide `.env.example`.
6. Prefer boring, well-known libraries; no new dependency without saying why.
7. TypeScript strict, small functions, clear names, comments only for the non-obvious.
8. Maintain `README.md` as we go (setup in a few minutes, AI tools used, synthetic-data note, AI-vs-baseline results).
9. Be direct and concise in replies.

## Time plan (36h, from Thu 20:00)
- **H0–H10:** talk to real operators (3–5+ conversations), log them, pick problem, submit Valid Problem Form. Repo skeleton + contracts in parallel.
- **After PASS:** core workflow vertical slice → AI vs baseline test set → offer/price/market one-pagers → brand + Figma.
- **Mid:** polish UI, seed data, channel action with screenshot, legal map.
- **Last ~6h:** FREEZE features. Evidence pack, deck, demo script, recorded backup demo, README, rehearse pitch x3.
- **Sat 08:00:** `main` frozen. No more pushes.

## Status log (update every few hours)
- `TODO`