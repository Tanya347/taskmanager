// Backs up the Supabase database to a JSON file, or restores one into an empty database.
//   node scripts/backup.mjs                      writes ~/MyTasks-backups/<timestamp>.json
//   node scripts/backup.mjs restore <file.json>  run with the Mac app closed
// Attached files are not included; they live on the Mac.
import fs from 'fs'
import os from 'os'
import path from 'path'
import pg from 'pg'

// Keep dates and timestamps exactly as stored
pg.types.setTypeParser(pg.types.builtins.DATE, v => v)
pg.types.setTypeParser(pg.types.builtins.TIMESTAMP, v => v)

const userData = process.env.MYTASKS_DATA_DIR ??
    path.join(os.homedir(), 'Library', 'Application Support', 'MyTasks')

// Parents before children, so a restore satisfies foreign keys
const TABLES = [
    'features', 'tasks', 'subtasks', 'notes', 'attachments', 'links',
    'property_definitions', 'property_values', 'flowcharts', 'flowchart_canvases',
    'learning_fields', 'learning_topics', 'learning_subtopics', 'learning_subtopic_topics',
    'learning_notes', 'learning_attachments', 'learning_links', 'learning_flowcharts',
    'learning_checklist_items', 'journal_entries', 'scratch_notes', 'goals', 'goal_items', 'rewards',
]

const [command, file] = process.argv.slice(2)
if (command && !(command === 'restore' && file)) {
    console.error('Usage: node scripts/backup.mjs [restore <file.json>]')
    process.exit(1)
}

const config = JSON.parse(fs.readFileSync(path.join(userData, 'supabase-config.json'), 'utf-8'))
const url = new URL(config.url)
url.searchParams.delete('sslmode')
const local = ['localhost', '127.0.0.1'].includes(url.hostname)

const db = new pg.Client({
    connectionString: url.toString(),
    ssl: local ? false : { rejectUnauthorized: true, ca: config.ca?.trim() || undefined },
})
await db.connect()

async function backup() {
    const data = {}
    // One snapshot, so rows added while this runs can't leave the file inconsistent
    await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
    for (const table of TABLES) data[table] = (await db.query(`SELECT * FROM ${table}`)).rows
    await db.query('COMMIT')

    const dir = path.join(os.homedir(), 'MyTasks-backups')
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
    const out = path.join(dir, `${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
    fs.writeFileSync(out, JSON.stringify(data), { mode: 0o600 })
    console.log(`Saved ${Object.values(data).reduce((n, rows) => n + rows.length, 0)} rows to ${out}`)
}

async function restore() {
    const data = JSON.parse(fs.readFileSync(file, 'utf-8'))
    // Backups made before goals existed don't have these
    data.goals ??= []
    data.goal_items ??= []
    data.rewards ??= []
    const missing = TABLES.filter(table => !Array.isArray(data[table]))
    if (missing.length) throw new Error(`Not a complete backup. Missing: ${missing.join(', ')}`)

    await db.query(fs.readFileSync(new URL('../electron/db/schema.sql', import.meta.url), 'utf-8'))
    // Everything or nothing: an error closes the connection, which rolls this back
    await db.query('BEGIN')
    // The app creates a blank scratch pad on first launch; that doesn't count as data
    await db.query('DELETE FROM scratch_notes WHERE content IS NULL')
    for (const table of TABLES) {
        if ((await db.query(`SELECT 1 FROM ${table} LIMIT 1`)).rowCount) {
            throw new Error(`"${table}" already has data. Restore only into an empty database.`)
        }
        for (const row of data[table]) {
            const names = Object.keys(row)
            await db.query(
                `INSERT INTO ${table} (${names.join(', ')}) VALUES (${names.map((_, i) => `$${i + 1}`).join(', ')})`,
                names.map(c => row[c]))
        }
    }
    await db.query('COMMIT')
    console.log('Restored.')
}

try {
    await (command === 'restore' ? restore() : backup())
} catch (err) {
    console.error(`Failed: ${err.message}`)
    process.exitCode = 1
} finally {
    await db.end()
}
