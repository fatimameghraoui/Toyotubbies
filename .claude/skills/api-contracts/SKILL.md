---
name: api-contracts
description: Define API endpoints, DB schema and AI I/O formats in docs/contracts.md so frontend and backend can work in parallel. Use before writing feature code.
---
# API Contracts
Write/update `docs/contracts.md` with:
1. Entities and DB schema (tables, fields, types, relations).
2. Endpoints: method, path, request JSON, response JSON, error shape.
3. AI features: prompt input, strict JSON output schema.
4. Seed data plan.
Then generate typed mocks (TypeScript types + mock handlers) so the UI is never blocked. Keep contracts the single source of truth; change them in the file first, then in code.
