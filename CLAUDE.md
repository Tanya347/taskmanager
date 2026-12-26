# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

MyTasks is a personal desktop task manager: Electron + React 19 + Zustand + Tailwind, backed by a local MySQL server.

## Commands

```sh
npm run dev       # Electron with renderer hot reload
npm run build     # bundle main, preload and renderer into out/
npm run preview   # run the built app

# Type check (the build does not type check)
npx tsc --noEmit -p tsconfig.web.json  --tsBuildInfoFile "${TMPDIR}web.tsbuildinfo"    # src/
npx tsc --noEmit -p tsconfig.node.json --tsBuildInfoFile "${TMPDIR}node.tsbuildinfo"   # electron/
```

There is no linter or test suite. `DailyScratchpad.tsx` has a known type error.

- **Only the renderer hot reloads.** Changes under `electron/` (handlers, preload, schema) need `npm run dev` restarted. Until then the new UI talks to the old backend and writes can fail.
- Keep `--tsBuildInfoFile` in the commands above; without it the cache files land in `out/`.
- `out/` is committed to git, so building changes tracked files.
- The dev app uses the user's real database. To experiment safely, launch with `--user-data-dir=<dir>` containing its own `db-config.json` that points at a throwaway database.

## Architecture

### Process boundary

The renderer never touches the database. Each operation is wired through four places:

1. `ipcMain.handle('area:action', …)` in `electron/db/handlers/**` (raw SQL), registered from `electron/main.ts`
2. `electron/preload.ts`, which exposes it on `window.api`
3. `src/env.d.ts`, the renderer's type contract for `window.api`
4. the caller in the store or a component

Channel names are plain strings that nothing type checks, so a mismatch between 1 and 2 fails only at runtime.

### Database

- Connection settings are read from `db-config.json` in Electron's `userData` directory (entered on the Settings screen). There is one shared `mysql2` connection.
- `mysql2`'s `execute` rejects `undefined`; pass `?? null`.
- `dateStrings: true`, so dates reach the renderer as strings.
- There are no migration files. `initSchema()` in `electron/db/schema.ts` runs at every start: `CREATE TABLE IF NOT EXISTS`, followed by `ALTER TABLE` statements wrapped in empty `try/catch`. A schema change needs both the `CREATE` (new installs) and an `ALTER` (existing ones), and a failing `ALTER` is silent.

### Two separate domains

- **Work:** features (called "projects" in the UI) → tasks → subtasks. Tables are unprefixed.
- **Learning:** fields → topics → subtopics → checklist items. Tables, handlers and `window.api.learning.*` are all `learning_` / `learning`-prefixed, with their own copies of notes, links, attachments and flowcharts.

A subtopic has one parent (`learning_subtopics.topic_id`) and optional extra topics in `learning_subtopic_topics`. Anything listing or counting a topic's subtopics must include both, and deleting a topic must first re-parent shared subtopics (the foreign key cascades).

### Status and dates

- Task statuses (`Status`) and learning statuses (`LearningStatus`) are different unions in `src/types/index.ts`. Adding a value also means updating the DB `ENUM`, the badge component, the board's column config and column order, and other `Record<…Status, …>` maps.
- Start and end dates for **tasks and subtopics** are assigned in the backend (`electron/db/status-dates.ts`). Update handlers return the dates they changed, and the renderer must merge them into local state.
- **Projects** do the equivalent in the store (`updateFeature`), using `due_date` as the end date.
- Subtasks and topics deliberately have no status control or automatic dates.
- The Today page is driven by status (in progress, prioritized), not by due date. Due dates are never rolled forward automatically.

### Renderer

- No router: `App.tsx` switches on `view` in the Zustand store (`src/store/index.ts`), and `TaskDrawer` is mounted globally from `drawerTaskId`.
- Projects and tasks live in the store. Learning and journal data is local state in their pages and components.
- Tailwind's theme is in `tailwind.config.js` (`tailwind.config.ts` is empty).
- Header bars are window drag regions (`WebkitAppRegion: 'drag'`); interactive children need `no-drag`.
