---
name: futspring-design-discovery
description: >-
  Explore visual directions and build navigable React prototypes for Futspring before implementing
  app code. Use when the user invokes /futspring-design-discovery or asks to explore design
  alternatives or prototype a Futspring screen or flow. Uses the repository's design system by
  default, follows a user-chosen style when requested, and closes with a browser-validated design spec.
---

# Futspring Design Discovery

Explore screens in an isolated prototype, get the user's approval, then capture the decisions in a spec for implementation.

## Understand the screen

- Read `AGENTS.md`, the applicable project docs and existing specs, `PRODUCT.md`, and the screen's implementation, DTOs, and API contracts. Clarify the target or goal only if it remains ambiguous.
- Use the current design system in `client/docs/design-system.md` and `client/src/index.css` unless the user requests another direction. Explore that direction in the prototype. Confirm whether the approved change applies to the screen or to the shared design system before specifying an app-wide change.
- Inspect the current screen at 375 and 1280 px when available. Use public references such as Hallmark and 21st.dev when useful, with public URLs and without private project data. For open-ended discovery, show three distinct proposals that vary layout, hierarchy, or interaction. Follow a narrower brief when the user has chosen a direction or wants to iterate on one proposal.
- To inspect existing components, use the Storybook in `client/` when available. Run `bun run storybook` there and use the catalog to compare variants, states, and viewports. Use the component source and design docs for anything the catalog lacks.

## Build and iterate

- Keep the prototype in the current Futspring repository or Orca workspace under Git-ignored `.design-discovery/<topic>/`. Keep app code, app dependencies, tokens, and committed snapshots out of discovery edits.
- Use React + Vite with Bun and hot reload for navigable flows, interaction, and React animation libraries. Use a lightweight HTML study when the task only calls for comparing composition. See [Prototype setup and verification](references/prototype-harness.md).
- Use synthetic fixtures typed against the existing DTOs. Simulate navigation and mutations locally. Model the roles and states relevant to the task. Call out capabilities that would require a contract change and keep those proposals identifiable in the review.
- Share the live URL and the differences that matter on desktop and mobile. Iterate in that workspace with the user and keep the chosen proposal easy to reopen. Use pt-BR in the UI.

## Validate and hand off

1. Check the chosen prototype in Chromium with `playwright-cli` at 375 and 1280 px. Exercise its key actions and states, keyboard and focus behavior, scrolling and sticky elements where relevant, and reduced motion. Check contrast, overflow, broken assets, and console errors. Use the project's primary design skill for the surface and apply the `unslop` review when available. Fix findings and recheck.
2. After the user approves the validated prototype, write or update `docs/plans/YYYY-MM-DD-<topic>-design.md` in pt-BR with English identifiers. Record the chosen style and scope, both layouts, tested states, motion triggers and reduced-motion behavior, and any API or DTO changes. Specify which views should match the approved prototype closely and which auxiliary screens should follow the design system. Add an approved reference copy to the spec only when the handoff needs it.
3. Begin app implementation after the user authorizes it. The prototype can stay in the same workspace as a local reference. During implementation, use `/validar-ui` to check the resulting app routes.
