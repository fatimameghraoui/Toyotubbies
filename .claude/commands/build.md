---
description: Build a screen from a Figma frame (Figma MCP). Usage: /build <figma-frame-link> [route]
argument-hint: <figma-frame-link> [route e.g. /caissier]
---

Build the screen from this Figma frame: $ARGUMENTS

The first argument is a Figma link with a `node-id`. The optional second argument is the Next.js route to create. If no route is given, derive it from the frame name (kebab-case).

## 0. Before anything
- Read `CLAUDE.md` and `docs/contracts.md`. Stack is Next.js (App Router) for BOTH front and back, TypeScript strict, Tailwind, shadcn/ui. Backend = route handlers / Server Actions, no separate Express server.
- If the Figma MCP tools are not available, stop and tell me to run: `claude mcp add --transport http figma https://mcp.figma.com/mcp` then `/mcp` to log in. Do not guess the design.

## 1. Read the design (never skip)
1. If the link points to a page or section with several frames, call `get_metadata` first, list the child frames, and ask me which ones to build. If it points to one frame, continue.
2. Call `get_screenshot` on the frame: this is the visual source of truth.
3. Call `get_design_context` on the frame: layout, spacing, colors, typography, text content, component structure. Treat its React/Tailwind output as a REFERENCE, not final code.
4. Call `get_variable_defs`: colors, font sizes, spacing, radii defined in Figma. Put them once in `app/globals.css` (CSS variables) and the Tailwind theme. Never hardcode hex values in components.

## 2. Build it
- Page in `app/<route>/page.tsx`; reusable pieces in `components/`. Reuse existing components and shadcn/ui before creating new ones.
- Match the Figma frame: same structure, spacing, font sizes, colors, radii, icons, and the exact text. Do not add or remove elements and do not invent screens.
- Download or export images and icons from the MCP asset links into `public/`. Do not leave `localhost` or temporary Figma URLs in the code.
- Responsive: the frame is the reference width; make it fluid below that (mobile first if the frame is a phone screen).
- Text lives in one place so French and Arabic (RTL) can be added later. Use logical Tailwind classes (`ms-`, `me-`, `ps-`, `pe-`) instead of left/right.
- Data: typed mocks from `docs/contracts.md` or a `lib/mock/` file. Real API calls only if the contract already exists.
- Cover loading, empty and error states if the frame shows them or if the screen needs data.
- No new dependency without saying why.

## 3. Check
1. Run `npm run dev` and fix type errors and console errors.
2. Compare the result with the screenshot from step 1 (use Playwright if available). Fix every visible difference in spacing, color, font and alignment.
3. Run `npm run lint` and `npm run build` if time allows.

## 4. Report (short)
- Files created or changed.
- Tokens added to `globals.css`.
- Differences from Figma that remain, and why.
- Any Figma element I could not build.
- The Figma link of the next frame to build.

Do not commit. I will review and commit.
