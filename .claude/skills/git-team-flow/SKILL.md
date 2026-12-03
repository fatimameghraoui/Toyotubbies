---
name: git-team-flow
description: Team git workflow for 4 people under time pressure (branches, small PRs, conflict avoidance). Use when starting work, merging, or fixing conflicts.
---
# Git Team Flow
- `main` is always deployable. Never force-push it.
- Branch per feature: `feat/<owner>-<thing>`. Pull/rebase from main before starting and before merging.
- Commit small and often; merge at least every 2-3 hours.
- Split work by file/feature ownership to avoid conflicts; shared files (schema, contracts) change via a quick message in the team chat first.
- `.env` ignored; commit `.env.example`.
- On conflict: keep both intents, run the app, then commit.
