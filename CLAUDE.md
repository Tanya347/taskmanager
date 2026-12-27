# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

MyTasks is a personal desktop task manager: Electron + React 19 + Zustand + Tailwind, backed by Postgres on Supabase. `web/` is a separate small app (for a phone) deployed to Vercel; see `SETUP.md`. It has Today and Goals tabs.

## Commands

```sh
npm run dev       # Electron with renderer hot reload
npm run build     # bundle main, preload and renderer into out/
npm run preview   # run the built app

# Type check (the build does not type check)
npx tsc --noEmit -p tsconfig.web.json  --tsBuildInfoFile "${TMPDIR}web.tsbuildinfo"    # src/
npx tsc --noEmit -p tsconfig.node.json --tsBuildInfoFile "${TMPDIR}node.tsbuildinfo"   # electron/
```

There is no linter or test suite. `web/` has its own dependencies: `cd web && npm run build`.

- **Only the renderer hot reloads.** Changes under `electron/` (handlers, preload, schema) need `npm run dev` restarted. Until then the new UI talks to the old backend and writes can fail.
- Keep `--tsBuildInfoFile` in the commands above; without it the cache files land in `out/`.
- `out/` is committed to git, so building changes tracked files.
- The dev app uses the user's real database. To experiment safely, launch with `--user-data-dir=<dir>` containing its own `supabase-config.json` that points at a throwaway database.

## Architecture

### Process boundary

The renderer never touches the database. Each operation is wired through four places:

1. `ipcMain.handle('area:action', …)` in `electron/db/handlers/**` (raw SQL), registered from `electron/main.ts`
2. `electron/preload.ts`, which exposes it on `window.api`
3. `src/env.d.ts`, the renderer's type contract for `window.api`
4. the caller in the store or a component

Channel names are plain strings that nothing type checks, so a mismatch between 1 and 2 fails only at runtime.

### Database

- The connection string and CA certificate are read from `supabase-config.json` in Electron's `userData` directory (entered on the Settings screen).
- `getConnection().execute()` in `electron/db/connection.ts` wraps a `pg` pool and takes `?` placeholders. Don't put a literal `?` in SQL.
- Dates and timestamps reach the renderer as strings; timestamps are UTC.
- There are no migration files. `electron/db/schema.sql` runs at every start, so every statement must be repeatable. Changing an existing table needs a repeatable `ALTER` as well as the `CREATE`.
- A trigger maintains `updated_at`. Row level security is enabled on every table to close Supabase's public API.
- `scripts/backup.mjs` and `scripts/migrate-mysql-to-supabase.mjs` each list the tables; add new tables to both.

### Phone page (`web/`)

`web/api/app.js` is the whole backend, with password sign-in. It queries the same tables directly and **duplicates the status date rules** in `electron/db/status-dates.ts`; change both together. It never runs the schema. Both apps edit the one scratch pad, so neither may write back content the user didn't change.

### Two separate domains

- **Work:** features (called "projects" in the UI) → tasks → subtasks. Tables are unprefixed.
- **Learning:** fields → topics → subtopics → checklist items. Tables, handlers and `window.api.learning.*` are all `learning_` / `learning`-prefixed, with their own copies of notes, links, attachments and flowcharts.

A subtopic has one parent (`learning_subtopics.topic_id`) and optional extra topics in `learning_subtopic_topics`. Anything listing or counting a topic's subtopics must include both, and deleting a topic must first re-parent shared subtopics (the foreign key cascades).

### Goals

A goal has one reward and links to tasks, projects and topics (`goals`, `goal_items`). Both apps read the `goal_progress` view for what counts as done and write through the `save_goal()` function, so change those rules in `schema.sql`. `rewards` is a separate list of ideas; picking one copies its name and link into the goal. The web page only works once the Mac app has run the current schema.

### Status and dates

- Task statuses (`Status`) and learning statuses (`LearningStatus`) are different unions in `src/types/index.ts`. Adding a value also means updating the DB `CHECK` constraint, the badge component, the board's column config and column order, and other `Record<…Status, …>` maps.
- Start and end dates for **tasks and subtopics** are assigned in the backend (`electron/db/status-dates.ts`). Update handlers return the dates they changed, and the renderer must merge them into local state.
- **Projects** do the equivalent in the store (`updateFeature`), using `due_date` as the end date.
- Subtasks and topics deliberately have no status control or automatic dates.
- The Today page is driven by status (in progress, prioritized), not by due date. Due dates are never rolled forward automatically.

### Renderer

- No router: `App.tsx` switches on `view` in the Zustand store (`src/store/index.ts`), and `TaskDrawer` is mounted globally from `drawerTaskId`.
- Projects and tasks live in the store. Learning and journal data is local state in their pages and components.
- Tailwind's theme is in `tailwind.config.js` (`tailwind.config.ts` is empty).
- Header bars are window drag regions (`WebkitAppRegion: 'drag'`); interactive children need `no-drag`.
