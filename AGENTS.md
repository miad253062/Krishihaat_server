# AGENTS.md

Express 5 + TypeScript API server (ESM). Small project; no test, lint, or CI setup exists yet.

## Commands

- `npm run dev` — dev server with reload (`tsx watch src/server.ts`), listens on port **5000** (hardcoded in `src/server.ts`)
- `npm run typecheck` — `tsc --noEmit`; the only verification step available. Run this before considering a change done.
- `npm test` — **placeholder that always exits 1** (`echo "Error: no test specified"`). Do not treat a failing `npm test` as a regression.
- `npm run build` — **currently broken**: it runs `tsc -p tsconfig.build.json`, but that file does not exist (only `tsconfig.json` does). Fix or ignore the script rather than assuming builds work.

There is no linter or formatter. Match the existing style of the file you're editing.

## Architecture

- `src/server.ts` → entrypoint, just calls `app.listen(5000)`
- `src/app.ts` → creates the Express app; mounts the API router at `/api/v1`
- `src/routes/index.ts` → root router; add new resource routers here
- `src/modules/<resource>/` → one folder per resource, split into `*.route.ts`, `*.controller.ts`, `*.service.ts`, `*.model.ts`

Current endpoint: `GET /api/v1/crop` (stub returning `'Get all crops'`).

## TypeScript quirks (will break the build if ignored)

- `tsconfig.json` sets `erasableSyntaxOnly`, `verbatimModuleSyntax`, and `module: nodenext`:
  - Relative imports **must include the `.ts` extension** (e.g. `import router from './routes/index.ts'`); `rewriteRelativeImportExtensions` rewrites them on build.
  - Use `import type { ... }` for type-only imports; no `enum`, namespaces, or parameter properties.
- `crop.model.ts`, `crop.controller.ts`, `crop.service.ts` exist but are **empty** — they're placeholders for the layering convention, not dead code.

## Other notes

- `.env` is gitignored but **not loaded** by any code — there's no dotenv/config loader yet. Don't assume env vars are available at runtime.
- Dependency versions are current-forward (TypeScript 7.x, Express 5.x), so Express 5 behaviors apply (e.g. `req.query` is a getter, path-to-regexp v8 route syntax).
