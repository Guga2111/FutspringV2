# Prototype setup and verification

Read this when creating, running, or validating a local prototype.

## React and Vite

- From the repository root, confirm Git ignores `.design-discovery/<topic>/` with `git check-ignore`. Use one project folder per flow. Reuse its prototype on follow-up passes.
- Give the project its own `package.json`, Bun lockfile, Vite config, HTML entry, typed fixtures, and a short note with start and build commands. Base framework versions on `client/package.json` and the client lockfile. Keep experimental libraries in the prototype's package only.
- When reusing app UI, import the components, fonts, and `client/src/index.css` from the current checkout. For shadcn components, configure the `@/` alias to `client/src`, include the prototype and the imported components in the Tailwind content paths, and deduplicate React and React DOM in Vite. If TypeScript sees incompatible copies of React types, resolve imports for the shared components against the client's React types.
- Keep backend and app runtime providers out of the prototype. Use local fixture data and React state for actions. A Vite filesystem allowlist for shared components only needs the prototype and the specific client directories it reads.
- Use a loopback Vite server with fast refresh. Port 4173 is a starting point. Choose a free port if it is already in use and share the actual URL. Keep existing app, API, and Storybook servers available.

```sh
cd .design-discovery/<topic>
bun install
bun run dev
bun run build
```

## Browser review

- Run TypeScript and the Vite build before handoff. For a standalone HTML study, use a UTF-8 document with `lang="pt-BR"` and check any authored JavaScript.
- Inspect at 375 × 812 and 1280 × 800 using Chromium. Check the actual layout as well as the active and alternate states, from the first load through the primary action and navigation. Resize the browser or preview viewport so media queries see the intended width.
- Measure horizontal overflow, exercise keyboard and focus return, and check touch targets and contrast. Confirm that sticky elements stay mounted and that state changes preserve scroll and position where intended. Check the reduced-motion preference with the animation library or CSS fallback.
- For a new style, apply the agreed visual rules from the brief. With the repository default, use the current token and component docs as the reference. Save review screenshots in ignored local storage. Share the local URL and record any material review limitations in the spec.
