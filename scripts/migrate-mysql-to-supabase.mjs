// Copies all data from the local MySQL database into an empty Supabase database.
// MySQL is only read. Run with the Mac app closed:  node scripts/migrate-mysql-to-supabase.mjs
import fs from 'fs'
import os from 'os'
import path from 'path'
import readline from 'readline'
import mysql from 'mysql2/promise'
import pg from 'pg'

const userData = process.env.MYTASKS_DATA_DIR ??
    path.join(os.homedir(), 'Library', 'Application Support', 'MyTasks')
const mysqlPath = path.join(userData, 'db-config.json')
const supabasePath = path.join(userData, 'supabase-config.json')

// Parents before children, so foreign keys are satisfied
const TABLES = [
    'features', 'tasks', 'subtasks', 'notes', 'attachments', 'links',
    'property_definitions', 'property_values', 'flowcharts', 'flowchart_canvases',
    'learning_fields', 'learning_topics', 'learning_subtopics', 'learning_subtopic_topics',
    'learning_notes', 'learning_attachments', 'learning_links', 'learning_flowcharts',
    'learning_checklist_items', 'journal_entries', 'scratch_notes', 'goals', 'goal_items', 'rewards',
]

function ask(question, { secret = false } = {}) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    return new Promise(resolve => {
        rl.question(question, answer => { rl.close(); if (secret) process.stdout.write('\n'); resolve(answer.trim()) })
        if (secret) rl._writeToOutput = () => {}
    })
}

async function supabaseConfig() {
    if (fs.existsSync(supabasePath)) return JSON.parse(fs.readFileSync(supabasePath, 'utf-8'))
    console.log('Paste the Session pooler connection string, with your password filled in (input is hidden).')
    const url = await ask('Connection string: ', { secret: true })
    const caFile = (await ask('Path to the downloaded SSL certificate: ')).replace(/^['"]|['"]$/g, '')
    return { url, ca: caFile ? fs.readFileSync(caFile.replace(/^~/, os.homedir()), 'utf-8') : '' }
}

const source = JSON.parse(fs.readFileSync(mysqlPath, 'utf-8'))
const target = await supabaseConfig()
const url = new URL(target.url)
url.searchParams.delete('sslmode')
const local = ['localhost', '127.0.0.1'].includes(url.hostname)

const from = await mysql.createConnection({ ...source, dateStrings: true })
const to = new pg.Client({
    connectionString: url.toString(),
    ssl: local ? false : { rejectUnauthorized: true, ca: target.ca?.trim() || undefined },
})
await to.connect()
await to.query(fs.readFileSync(new URL('../electron/db/schema.sql', import.meta.url), 'utf-8'))

try {
    await to.query('BEGIN')
    // The app creates a blank scratch pad on first launch; that doesn't count as data
    await to.query('DELETE FROM scratch_notes WHERE content IS NULL')
    for (const table of TABLES) {
        const { rows } = await to.query(`SELECT COUNT(*)::int AS n FROM ${table}`)
        if (rows[0].n) throw new Error(`Supabase table "${table}" already has data. Nothing was copied.`)
    }

    const [present] = await from.query('SHOW TABLES')
    const existing = new Set(present.map(r => Object.values(r)[0]))
    const skippedColumns = []

    for (const table of TABLES) {
        if (!existing.has(table)) continue
        const { rows: cols } = await to.query(
            'SELECT column_name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = $1', [table])
        const known = new Set(cols.map(c => c.column_name))
        const [rows] = await from.query(`SELECT * FROM \`${table}\``)

        for (const row of rows) {
            const names = Object.keys(row).filter(c => known.has(c))
            for (const c of Object.keys(row)) {
                if (!known.has(c) && row[c] !== null) skippedColumns.push(`${table}.${c}`)
            }
            await to.query(
                `INSERT INTO ${table} (${names.join(', ')}) VALUES (${names.map((_, i) => `$${i + 1}`).join(', ')})`,
                names.map(c => row[c]))
        }

        const { rows: check } = await to.query(`SELECT COUNT(*)::int AS n FROM ${table}`)
        if (check[0].n !== rows.length) throw new Error(`${table}: ${rows.length} rows in MySQL but ${check[0].n} copied`)
        console.log(`${table.padEnd(26)} ${rows.length}`)
    }

    if (skippedColumns.length) {
        throw new Error(`Columns with data have no place in the new schema: ${[...new Set(skippedColumns)].join(', ')}`)
    }
    await to.query('COMMIT')
    fs.writeFileSync(supabasePath, JSON.stringify(target, null, 2), { mode: 0o600 })
    console.log('\nDone. All row counts match.')
} catch (err) {
    await to.query('ROLLBACK')
    console.error(`\nFailed, nothing was copied: ${err.message}`)
    process.exitCode = 1
} finally {
    await from.end()
    await to.end()
}
