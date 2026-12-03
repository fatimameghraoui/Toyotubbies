---
name: hackathon-sprint
description: Use during the Kodikos 3 hackathon (team Toytubbies) to brainstorm and pick an idea, scope an MVP, plan the sprint, split work between 4 people, review progress, and prepare the demo and pitch. Trigger on words like idea, scope, plan, prioritize, demo, pitch, judging, deadline, cut features, what's next.
---

# Hackathon Sprint

Goal: win Kodikos 3 ("Hack the Future of Business") with a working, deployed, well-pitched product. Always read `CLAUDE.md` first for the challenge, rules, team, and time plan.

## 1. Brainstorm (first 1–2 hours max)
1. Restate the challenge and judging criteria in 3 lines.
2. Generate 8–10 ideas across different angles (automation, analytics/decision support, customer experience, cost reduction, new revenue).
3. Score each 1–5 on: **business value**, **clarity of user/pain**, **feasibility in the time left**, **demo wow factor**, **fit with our team's skills**, **fit with the judging criteria**.
4. Output a table, recommend the top 2, and pick ONE with a stated reason. Do not reopen the decision unless a blocker appears.
5. Write the one-line pitch: *For <who>, <product> does <what> so they <outcome>, unlike <alternative>.*

## 2. Scope the MVP
- Define the **single happy-path demo story** in 5–7 steps (user does X → system does Y → result Z).
- Split features into **MUST** (demo breaks without it), **SHOULD** (raises score), **COULD** (only if ahead).
- Cut anything that is not on the happy path. Ask: "Would a judge notice if this was missing?"
- Output: feature list with owner, estimate (S/M/L), and dependencies.

## 3. Plan and split work (4 people)
- Produce `docs/contracts.md`: API endpoints, request/response JSON, DB schema, AI prompt I/O formats.
- Assign by vertical ownership, not by file: each person owns a feature end-to-end where possible, with one person on integration/deploy.
- Define merge points every ~4 hours where everything must run together.

## 4. Build rules
- Vertical slice first, polish later. Mock anything not ready. Seed realistic data (it makes demos look real).
- After each feature: run it, commit, deploy, add it to the demo script.
- Handle loading, empty, and error states on the demo path.
- If stuck > 30 min on one problem, propose a simpler alternative instead of pushing through.

## 5. Check-ins (run when asked "where are we" or every few hours)
Report: done / in progress / blocked, time left, risk to the happy path, and a clear **cut list** if behind. Recommend the next 3 actions.

## 6. Freeze and demo (last ~6 hours)
- Feature freeze. Only bug fixes.
- Write the demo script: problem (30s) → solution live (2–3 min) → business impact/numbers → what's next (30s). Match the allowed demo length.
- Prepare: slides (max ~6), a recorded backup video, deployed URL, README with setup + screenshots + team, seeded demo account.
- Anticipate 5 hard judge questions (market, differentiation, feasibility, scalability, monetization) and draft answers.
- Rehearse at least 3 times with a timer.

## Principles
Business impact is the headline, tech is the proof. A smaller thing that works beats a bigger thing that almost works. Be concise and decisive.
