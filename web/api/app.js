// The only server endpoint of the phone page.
// Environment: DATABASE_URL (Supabase transaction pooler), DATABASE_CA, APP_PASSWORD, SESSION_SECRET, APP_TIMEZONE
import crypto from 'node:crypto'
import pg from 'pg'

pg.types.setTypeParser(pg.types.builtins.DATE, v => v)
pg.types.setTypeParser(pg.types.builtins.TIMESTAMP, v => v)
pg.types.setTypeParser(pg.types.builtins.INT8, v => Number(v))

const SESSION_DAYS = 30
const SCRATCH_TITLE = '__scratch__'
let pool

function db() {
    if (!pool) {
        const url = new URL(process.env.DATABASE_URL)
        url.searchParams.delete('sslmode')
        const local = ['localhost', '127.0.0.1'].includes(url.hostname)
        const ca = process.env.DATABASE_CA?.replace(/\\n/g, '\n').trim()
        pool = new pg.Pool({
            connectionString: url.toString(),
            ssl: local ? false : { rejectUnauthorized: true, ca: ca || undefined },
            max: 3,
            idleTimeoutMillis: 10000,
            connectionTimeoutMillis: 10000,
        })
        pool.on('error', err => console.error('Database connection lost:', err.message))
    }
    return pool
}

const query = async (sql, params) => (await db().query(sql, params)).rows

// ---- sessions

// Changing the password also signs every device out
const sign = value => crypto
    .createHmac('sha256', `${process.env.SESSION_SECRET}:${process.env.APP_PASSWORD}`)
    .update(value).digest('base64url')

const same = (a, b) => crypto.timingSafeEqual(
    crypto.createHash('sha256').update(a).digest(),
    crypto.createHash('sha256').update(b).digest())

function signedIn(req) {
    const token = /(?:^|;\s*)session=([^;]+)/.exec(req.headers.cookie ?? '')?.[1]
    if (!token) return false
    const [expires, signature] = token.split('.')
    return !!signature && same(signature, sign(expires)) && Number(expires) > Date.now()
}

function sessionCookie(req, value, maxAge) {
    const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(req.headers.host ?? '')
    return `session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${local ? '' : '; Secure'}`
}

// ---- data

function today() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: process.env.APP_TIMEZONE || 'Asia/Kolkata' }).format(new Date())
}

async function scratchPad() {
    const find = () => query('SELECT id, content FROM scratch_notes WHERE title = $1 ORDER BY created_at LIMIT 1', [SCRATCH_TITLE])
    let [row] = await find()
    if (!row) {
        await query('INSERT INTO scratch_notes (id, title) VALUES ($1, $2)', [crypto.randomUUID(), SCRATCH_TITLE])
        ;[row] = await find()
    }
    return row
}

async function todayPage() {
    const [tasks, done, subtopics, scratch] = await Promise.all([
        query(`
            SELECT t.id, t.name, t.status, t.priority, t.due_date, f.name AS project,
                (SELECT COUNT(*) FROM subtasks s WHERE s.task_id = t.id) AS subtask_count,
                (SELECT COUNT(*) FROM subtasks s WHERE s.task_id = t.id AND s.status = 'completed') AS subtasks_done
            FROM tasks t
            LEFT JOIN features f ON f.id = t.feature_id
            WHERE t.status IN ('in_progress', 'prioritized')
            ORDER BY CASE t.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, t.created_at DESC
        `),
        query(`SELECT COUNT(*) AS n FROM tasks WHERE status = 'completed' AND end_date = $1`, [today()]),
        query(`
            SELECT s.id, s.name, s.status, t.name AS topic, f.name AS field
            FROM learning_subtopics s
            JOIN learning_topics t ON t.id = s.topic_id
            JOIN learning_fields f ON f.id = t.field_id
            WHERE s.status IN ('in_progress', 'prioritized')
            ORDER BY s.status = 'prioritized', s.updated_at DESC
        `),
        scratchPad(),
    ])
    return { today: today(), tasks, completedToday: done[0].n, subtopics, scratch }
}

// Same date rules as electron/db/status-dates.ts, for the two changes this page can make
async function setStatus({ id, status }) {
    if (!['in_progress', 'completed'].includes(status)) return [400, { error: 'Unsupported status' }]
    await query(`
        UPDATE tasks SET
            status = $1::text,
            start_date = CASE WHEN $1::text = 'in_progress' THEN COALESCE(start_date, $2::date) ELSE start_date END,
            end_date = CASE
                WHEN $1::text = 'completed' THEN COALESCE(end_date, $2::date)
                WHEN status IN ('completed', 'cancelled') THEN NULL
                ELSE end_date END
        WHERE id = $3 AND status <> $1::text
    `, [status, today(), String(id)])
    return [200, {}]
}

async function createTask({ name }) {
    const clean = typeof name === 'string' ? name.trim().slice(0, 255) : ''
    if (!clean) return [400, { error: 'Task name is required' }]
    await query(`
        INSERT INTO tasks (id, name, status, start_date, position)
        SELECT $1, $2, 'in_progress', $3::date, COALESCE(MAX(position), -1) + 1
        FROM tasks WHERE feature_id IS NULL AND status = 'in_progress'
    `, [crypto.randomUUID(), clean, today()])
    return [200, {}]
}

// Saves only if nobody else changed the note since this device last read it
async function saveScratch({ id, content, base }) {
    if (typeof content !== 'string') return [400, { error: 'Nothing to save' }]
    const saved = await query(
        'UPDATE scratch_notes SET content = $1 WHERE id = $2 AND content IS NOT DISTINCT FROM $3 RETURNING id',
        [content, String(id), base ?? null])
    if (saved.length) return [200, {}]
    return [409, { scratch: await scratchPad() }]
}

async function login(req, { password }) {
    const [{ n }] = await query(
        `SELECT COUNT(*) AS n FROM web_login_failures WHERE at > (now() AT TIME ZONE 'utc') - interval '15 minutes'`)
    if (n >= 10) return [429, { error: 'Too many attempts. Try again in 15 minutes.' }]
    if (typeof password !== 'string' || !same(password, process.env.APP_PASSWORD)) {
        await query('INSERT INTO web_login_failures DEFAULT VALUES')
        return [401, { error: 'Wrong password' }]
    }
    await query('DELETE FROM web_login_failures')
    const expires = String(Date.now() + SESSION_DAYS * 86400000)
    return [200, {}, sessionCookie(req, `${expires}.${sign(expires)}`, SESSION_DAYS * 86400)]
}

// ---- goals (the completion rule and saving live in the database: electron/db/schema.sql)

async function goalsPage() {
    const [goals, items, rewards, options] = await Promise.all([
        query('SELECT id, name, reward, reward_url, claimed_at FROM goals ORDER BY claimed_at IS NOT NULL, created_at DESC'),
        query('SELECT * FROM goal_progress ORDER BY item_type, name'),
        query('SELECT id, name, done FROM rewards ORDER BY done, created_at, name'),
        query(`
            SELECT 'task' AS type, t.id, t.name, f.name AS context, t.status IN ('completed', 'cancelled') AS closed
            FROM tasks t LEFT JOIN features f ON f.id = t.feature_id
            UNION ALL
            SELECT 'project', id, name, NULL, status IN ('completed', 'cancelled') FROM features
            UNION ALL
            SELECT 'topic', t.id, t.name, f.name, FALSE
            FROM learning_topics t JOIN learning_fields f ON f.id = t.field_id
            ORDER BY type, name
        `),
    ])
    return { goals: goals.map(g => ({ ...g, items: items.filter(i => i.goal_id === g.id) })), rewards, options }
}

async function saveGoal({ id, name, reward, reward_url, items }) {
    if (![name, reward].every(v => typeof v === 'string' && v.trim()) || !Array.isArray(items)) {
        return [400, { error: 'A goal needs a name and a reward' }]
    }
    try {
        await query('SELECT save_goal($1, $2, $3, $4, $5::jsonb)', [
            id ? String(id) : crypto.randomUUID(), name, reward,
            typeof reward_url === 'string' ? reward_url : null, JSON.stringify(items),
        ])
    } catch (err) {
        if (err.constraint === 'goals_reward_url_check') return [400, { error: 'The reward link must be a web address (http or https).' }]
        throw err
    }
    return [200, {}]
}

async function claimGoal({ id, claimed }) {
    await query("UPDATE goals SET claimed_at = CASE WHEN $1::boolean THEN now() AT TIME ZONE 'utc' END WHERE id = $2", [!!claimed, String(id)])
    return [200, {}]
}

async function deleteGoal({ id }) {
    await query('DELETE FROM goals WHERE id = $1', [String(id)])
    return [200, {}]
}

async function addReward({ name }) {
    if (typeof name !== 'string' || !name.trim()) return [400, { error: 'A reward needs a name' }]
    await query('INSERT INTO rewards (id, name) VALUES ($1, $2)', [crypto.randomUUID(), name.trim().slice(0, 255)])
    return [200, {}]
}

async function setRewardDone({ id, done }) {
    await query('UPDATE rewards SET done = $1::boolean WHERE id = $2', [!!done, String(id)])
    return [200, {}]
}

async function deleteReward({ id }) {
    await query('DELETE FROM rewards WHERE id = $1', [String(id)])
    return [200, {}]
}

// ---- request handling

async function readBody(req) {
    if (req.body !== undefined) return req.body
    let raw = ''
    for await (const chunk of req) {
        raw += chunk
        if (raw.length > 1_000_000) throw new Error('Request too large')
    }
    return JSON.parse(raw || '{}')
}

async function route(req) {
    if ((process.env.APP_PASSWORD?.length ?? 0) < 12 || (process.env.SESSION_SECRET?.length ?? 0) < 32) {
        return [500, { error: 'Server not configured: APP_PASSWORD needs 12+ characters, SESSION_SECRET 32+.' }]
    }
    if (req.method === 'GET') {
        if (!signedIn(req)) return [401, { error: 'Sign in' }]
        const view = new URL(req.url, 'http://localhost').searchParams.get('view')
        return [200, await (view === 'goals' ? goalsPage() : todayPage())]
    }
    // Requiring JSON means another website can't submit a form to this endpoint
    if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json')) {
        return [405, { error: 'Not allowed' }]
    }
    const body = await readBody(req)
    if (body.action === 'login') return login(req, body)
    if (!signedIn(req)) return [401, { error: 'Sign in' }]
    if (body.action === 'logout') return [200, {}, sessionCookie(req, '', 0)]
    const actions = { setStatus, createTask, saveScratch, saveGoal, claimGoal, deleteGoal, addReward, setRewardDone, deleteReward }
    return Object.hasOwn(actions, body.action) ? actions[body.action](body) : [400, { error: 'Unknown action' }]
}

export default async function handler(req, res) {
    let result
    try {
        result = await route(req)
    } catch (err) {
        console.error(err)
        result = [500, { error: 'Something went wrong' }]
    }
    const [status, payload, cookie] = result
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    if (cookie) res.setHeader('Set-Cookie', cookie)
    res.end(JSON.stringify(payload))
}
