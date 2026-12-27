"use strict";
const electron = require("electron");
const path = require("path");
const pg = require("pg");
const fs = require("fs");
const crypto = require("crypto");
pg.types.setTypeParser(pg.types.builtins.DATE, (v) => v);
pg.types.setTypeParser(pg.types.builtins.TIMESTAMP, (v) => v);
pg.types.setTypeParser(pg.types.builtins.INT8, (v) => Number(v));
pg.types.setTypeParser(pg.types.builtins.NUMERIC, (v) => Number(v));
const configPath = path.join(electron.app.getPath("userData"), "supabase-config.json");
let pool = null;
function loadConfig() {
  try {
    if (fs.existsSync(configPath)) {
      return JSON.parse(fs.readFileSync(configPath, "utf-8"));
    }
  } catch {
  }
  return null;
}
function saveConfig(config) {
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), { mode: 384 });
}
function clientConfig(config) {
  const url = new URL(config.url);
  const local = ["localhost", "127.0.0.1"].includes(url.hostname);
  url.searchParams.delete("sslmode");
  return {
    connectionString: url.toString(),
    ssl: local ? false : { rejectUnauthorized: true, ca: config.ca?.trim() || void 0 },
    connectionTimeoutMillis: 1e4
  };
}
async function testConnection(config) {
  const client = new pg.Client(clientConfig(config));
  await client.connect();
  await client.end();
}
async function connect(config) {
  const next = new pg.Pool({ ...clientConfig(config), max: 5, idleTimeoutMillis: 3e4 });
  next.on("error", (err) => console.error("Database connection lost:", err.message));
  try {
    await next.query("SELECT 1");
  } catch (err) {
    await next.end();
    throw err;
  }
  await disconnect();
  pool = next;
}
function getConnection() {
  const current = pool;
  if (!current) {
    throw new Error("Database connection not established");
  }
  return {
    /** Runs one statement written with `?` placeholders. */
    async execute(sql, params = []) {
      let n = 0;
      const result = await current.query(sql.replace(/\?/g, () => `$${++n}`), params);
      return [result.rows, void 0];
    },
    /** Runs a multi-statement script with no parameters. */
    async script(sql) {
      await current.query(sql);
    }
  };
}
function isConnected() {
  return pool !== null;
}
async function disconnect() {
  if (pool) {
    const old = pool;
    pool = null;
    try {
      await old.end();
    } catch {
    }
  }
}
const schema = `-- Postgres schema. Runs on every start, so every statement must be safe to repeat.
-- Also used by scripts/migrate-mysql-to-supabase.mjs.
-- Timestamps are stored as UTC without a time zone.

-- WORK

CREATE TABLE IF NOT EXISTS features (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'backlog' CHECK (status IN ('backlog','in_progress','on_hold','completed','cancelled')),
    category TEXT NOT NULL DEFAULT 'work' CHECK (category IN ('work','side_project','learning','other','chore')),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','urgent')),
    start_date DATE,
    due_date DATE,
    color VARCHAR(7),
    icon VARCHAR(10),
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE TABLE IF NOT EXISTS tasks (
    id VARCHAR(36) PRIMARY KEY,
    feature_id VARCHAR(36) REFERENCES features(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'backlog' CHECK (status IN ('backlog','prioritized','in_progress','on_hold','completed','cancelled')),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','urgent')),
    type VARCHAR(50) DEFAULT 'feature',
    due_date DATE,
    start_date DATE,
    end_date DATE,
    position INT DEFAULT 0,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE TABLE IF NOT EXISTS subtasks (
    id VARCHAR(36) PRIMARY KEY,
    task_id VARCHAR(36) NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'backlog' CHECK (status IN ('backlog','in_progress','on_hold','completed','cancelled')),
    due_date DATE,
    position INT DEFAULT 0,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE TABLE IF NOT EXISTS notes (
    id VARCHAR(36) PRIMARY KEY,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('feature','task','subtask')),
    entity_id VARCHAR(36) NOT NULL,
    content TEXT,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    UNIQUE (entity_type, entity_id)
);

CREATE TABLE IF NOT EXISTS attachments (
    id VARCHAR(36) PRIMARY KEY,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('feature','task','subtask')),
    entity_id VARCHAR(36) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(1000) NOT NULL,
    file_type VARCHAR(100),
    file_size BIGINT,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE TABLE IF NOT EXISTS links (
    id VARCHAR(36) PRIMARY KEY,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('feature','task','subtask')),
    entity_id VARCHAR(36) NOT NULL,
    title VARCHAR(255),
    url VARCHAR(1000) NOT NULL,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE TABLE IF NOT EXISTS property_definitions (
    id VARCHAR(36) PRIMARY KEY,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('feature','task','subtask')),
    name VARCHAR(100) NOT NULL,
    field_type TEXT NOT NULL CHECK (field_type IN ('text','date','number','single_select','multi_select')),
    options TEXT,
    position INT DEFAULT 0,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE TABLE IF NOT EXISTS property_values (
    id VARCHAR(36) PRIMARY KEY,
    definition_id VARCHAR(36) NOT NULL REFERENCES property_definitions(id) ON DELETE CASCADE,
    entity_id VARCHAR(36) NOT NULL,
    value TEXT,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    UNIQUE (definition_id, entity_id)
);

CREATE TABLE IF NOT EXISTS flowcharts (
    id VARCHAR(36) PRIMARY KEY,
    date DATE NOT NULL UNIQUE,
    nodes TEXT,
    edges TEXT,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE TABLE IF NOT EXISTS flowchart_canvases (
    id VARCHAR(36) PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name VARCHAR(100) NOT NULL UNIQUE,
    nodes TEXT,
    edges TEXT,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

-- LEARNING

CREATE TABLE IF NOT EXISTS learning_fields (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    color VARCHAR(7),
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE TABLE IF NOT EXISTS learning_topics (
    id VARCHAR(36) PRIMARY KEY,
    field_id VARCHAR(36) NOT NULL REFERENCES learning_fields(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started','in_progress','on_hold','completed')),
    position INT DEFAULT 0,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE TABLE IF NOT EXISTS learning_subtopics (
    id VARCHAR(36) PRIMARY KEY,
    topic_id VARCHAR(36) NOT NULL REFERENCES learning_topics(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started','prioritized','in_progress','on_hold','completed')),
    start_date DATE,
    end_date DATE,
    position INT DEFAULT 0,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

-- Additional topics a subtopic belongs to (its main parent stays in learning_subtopics.topic_id)
CREATE TABLE IF NOT EXISTS learning_subtopic_topics (
    subtopic_id VARCHAR(36) NOT NULL REFERENCES learning_subtopics(id) ON DELETE CASCADE,
    topic_id VARCHAR(36) NOT NULL REFERENCES learning_topics(id) ON DELETE CASCADE,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    PRIMARY KEY (subtopic_id, topic_id)
);

CREATE TABLE IF NOT EXISTS learning_notes (
    id VARCHAR(36) PRIMARY KEY,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('field','topic','subtopic')),
    entity_id VARCHAR(36) NOT NULL,
    content TEXT,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    UNIQUE (entity_type, entity_id)
);

CREATE TABLE IF NOT EXISTS learning_attachments (
    id VARCHAR(36) PRIMARY KEY,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('field','topic','subtopic')),
    entity_id VARCHAR(36) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(1000) NOT NULL,
    file_type VARCHAR(100),
    file_size BIGINT,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE TABLE IF NOT EXISTS learning_links (
    id VARCHAR(36) PRIMARY KEY,
    entity_type TEXT NOT NULL CHECK (entity_type IN ('field','topic','subtopic')),
    entity_id VARCHAR(36) NOT NULL,
    title VARCHAR(255),
    url VARCHAR(1000) NOT NULL,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE TABLE IF NOT EXISTS learning_flowcharts (
    id VARCHAR(36) PRIMARY KEY,
    topic_id VARCHAR(36) NOT NULL UNIQUE,
    nodes TEXT,
    edges TEXT,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE TABLE IF NOT EXISTS learning_checklist_items (
    id VARCHAR(36) PRIMARY KEY,
    subtopic_id VARCHAR(36) NOT NULL REFERENCES learning_subtopics(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    done SMALLINT NOT NULL DEFAULT 0,
    position INT DEFAULT 0,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

-- JOURNAL AND NOTES

CREATE TABLE IF NOT EXISTS journal_entries (
    id VARCHAR(36) PRIMARY KEY,
    date DATE NOT NULL,
    title VARCHAR(255),
    category VARCHAR(100),
    color VARCHAR(30),
    content TEXT,
    tags TEXT,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE TABLE IF NOT EXISTS scratch_notes (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL DEFAULT 'Untitled',
    content TEXT,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

-- GOALS: a reward that unlocks when everything linked to the goal is done

CREATE TABLE IF NOT EXISTS goals (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    reward VARCHAR(255) NOT NULL,
    reward_url VARCHAR(1000) CHECK (reward_url ~* '^https?://'),
    claimed_at TIMESTAMP(0),
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc'),
    updated_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

-- Exactly one of task_id, project_id, topic_id is set, so deleting the item unlinks it
CREATE TABLE IF NOT EXISTS goal_items (
    goal_id VARCHAR(36) NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
    task_id VARCHAR(36) REFERENCES tasks(id) ON DELETE CASCADE,
    project_id VARCHAR(36) REFERENCES features(id) ON DELETE CASCADE,
    topic_id VARCHAR(36) REFERENCES learning_topics(id) ON DELETE CASCADE,
    CHECK (num_nonnulls(task_id, project_id, topic_id) = 1),
    UNIQUE (goal_id, task_id),
    UNIQUE (goal_id, project_id),
    UNIQUE (goal_id, topic_id)
);

-- The one place that decides whether a linked item is done, used by the Mac app and the web page.
-- security_invoker keeps row level security in force for the public API.
CREATE OR REPLACE VIEW goal_progress WITH (security_invoker = true) AS
    SELECT g.goal_id, 'task' AS item_type, t.id AS item_id, t.name,
        t.status = 'completed' AS done,
        (SELECT COUNT(*) FROM subtasks s WHERE s.task_id = t.id) AS parts,
        (SELECT COUNT(*) FROM subtasks s WHERE s.task_id = t.id AND s.status = 'completed') AS parts_done
    FROM goal_items g JOIN tasks t ON t.id = g.task_id
    UNION ALL
    SELECT g.goal_id, 'project', f.id, f.name,
        f.status = 'completed',
        (SELECT COUNT(*) FROM tasks t WHERE t.feature_id = f.id),
        (SELECT COUNT(*) FROM tasks t WHERE t.feature_id = f.id AND t.status = 'completed')
    FROM goal_items g JOIN features f ON f.id = g.project_id
    UNION ALL
    -- Topics have no status of their own: done when they have subtopics and all are completed
    SELECT g.goal_id, 'topic', p.id, p.name,
        c.parts > 0 AND c.parts = c.parts_done, c.parts, c.parts_done
    FROM goal_items g
    JOIN learning_topics p ON p.id = g.topic_id
    CROSS JOIN LATERAL (
        SELECT COUNT(*) AS parts, COUNT(*) FILTER (WHERE s.status = 'completed') AS parts_done
        FROM learning_subtopics s
        WHERE s.topic_id = p.id
           OR s.id IN (SELECT subtopic_id FROM learning_subtopic_topics WHERE topic_id = p.id)
    ) c;

-- Creates or replaces a goal and its links in one step. p_items: [{"type": "task", "id": "..."}]
CREATE OR REPLACE FUNCTION save_goal(p_id text, p_name text, p_reward text, p_url text, p_items jsonb)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE link text := NULLIF(btrim(p_url), '');
BEGIN
    IF btrim(coalesce(p_name, '')) = '' OR btrim(coalesce(p_reward, '')) = '' THEN
        RAISE EXCEPTION 'A goal needs a name and a reward';
    END IF;
    IF link !~* '^[a-z][a-z0-9+.-]*:' THEN
        link := 'https://' || link;
    END IF;
    INSERT INTO goals (id, name, reward, reward_url)
    VALUES (p_id, btrim(p_name), btrim(p_reward), link)
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, reward = EXCLUDED.reward, reward_url = EXCLUDED.reward_url;
    DELETE FROM goal_items WHERE goal_id = p_id;
    INSERT INTO goal_items (goal_id, task_id, project_id, topic_id)
    SELECT DISTINCT p_id,
        CASE WHEN i->>'type' = 'task' THEN i->>'id' END,
        CASE WHEN i->>'type' = 'project' THEN i->>'id' END,
        CASE WHEN i->>'type' = 'topic' THEN i->>'id' END
    FROM jsonb_array_elements(p_items) i;
END $$;

-- A list of reward ideas to pick from when making a goal
CREATE TABLE IF NOT EXISTS rewards (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL CHECK (btrim(name) <> ''),
    url VARCHAR(1000) CHECK (url ~* '^https?://'),
    done BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP(0) DEFAULT (now() AT TIME ZONE 'utc')
);

CREATE OR REPLACE FUNCTION add_reward(p_id text, p_name text, p_url text)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE link text := NULLIF(btrim(p_url), '');
BEGIN
    IF link !~* '^[a-z][a-z0-9+.-]*:' THEN
        link := 'https://' || link;
    END IF;
    INSERT INTO rewards (id, name, url) VALUES (p_id, btrim(p_name), link);
END $$;

-- Failed sign-ins on the phone page (rate limiting)
CREATE TABLE IF NOT EXISTS web_login_failures (
    at TIMESTAMP NOT NULL DEFAULT (now() AT TIME ZONE 'utc')
);

-- Keep updated_at current (MySQL did this with ON UPDATE CURRENT_TIMESTAMP)
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
    NEW.updated_at := now() AT TIME ZONE 'utc';
    RETURN NEW;
END $$;

DO $$
DECLARE t text;
BEGIN
    FOR t IN SELECT table_name FROM information_schema.columns
             WHERE table_schema = current_schema() AND column_name = 'updated_at'
    LOOP
        EXECUTE format('CREATE OR REPLACE TRIGGER touch_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t);
    END LOOP;

    -- Supabase exposes tables through a public web API. Row level security with no policies
    -- shuts that door; the app and the phone page connect as the owner, which is unaffected.
    FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = current_schema()
    LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    END LOOP;
END $$;
`;
async function initSchema() {
  await getConnection().script(schema);
}
function registerFeatureHandlers() {
  electron.ipcMain.handle("features:list", async (_, category) => {
    const conn = getConnection();
    let sql = `
            SELECT f.*,
                COUNT(t.id) AS task_count,
                SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) AS completed_task_count
            FROM features f
            LEFT JOIN tasks t ON t.feature_id = f.id
        `;
    const params = [];
    if (category) {
      sql += " WHERE f.category = ?";
      params.push(category);
    }
    sql += " GROUP BY f.id ORDER BY f.updated_at DESC";
    const [rows] = await conn.execute(sql, params);
    return rows;
  });
  electron.ipcMain.handle("features:get", async (_, id) => {
    const conn = getConnection();
    const [rows] = await conn.execute("SELECT * FROM features WHERE id = ?", [id]);
    return rows[0] ?? null;
  });
  electron.ipcMain.handle("features:create", async (_, data) => {
    const conn = getConnection();
    const id = crypto.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
    await conn.execute(
      "INSERT INTO features (id, name, description, status, category, priority, due_date, start_date, color, icon, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
      [id, data.name, data.description || null, data.status || "backlog", data.category || "work", data.priority || "medium", data.due_date || null, data.start_date || null, data.color || null, data.icon || null, now, now]
    );
    const [rows] = await conn.execute("SELECT * FROM features WHERE id = ?", [id]);
    return rows[0];
  });
  electron.ipcMain.handle("features:update", async (_, id, data) => {
    const conn = getConnection();
    const fields = ["name", "description", "status", "category", "priority", "due_date", "start_date", "color", "icon"];
    const updates = [];
    const values = [];
    for (const f of fields) {
      if (f in data) {
        updates.push(`${f} = ?`);
        values.push(data[f] ?? null);
      }
    }
    if (!updates.length) return;
    values.push(id);
    await conn.execute(`UPDATE features SET ${updates.join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, values);
  });
  electron.ipcMain.handle("features:delete", async (_, id) => {
    const conn = getConnection();
    await conn.execute("DELETE FROM features WHERE id = ?", [id]);
  });
  electron.ipcMain.handle("features:deleteMany", async (_, ids) => {
    if (!ids.length) return;
    const conn = getConnection();
    const placeholders = ids.map(() => "?").join(",");
    await conn.execute(`DELETE FROM features WHERE id IN (${placeholders})`, ids);
  });
}
const FINISHED = ["completed", "cancelled"];
function today() {
  const d = /* @__PURE__ */ new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function datesForNewItem(data) {
  const start = data.start_date || null;
  const end = data.end_date || null;
  return {
    start_date: data.status === "in_progress" ? start ?? today() : start,
    end_date: FINISHED.includes(data.status) ? end ?? today() : end
  };
}
async function datesForStatusChange(table, id, status) {
  if (!status) return {};
  const [rows] = await getConnection().execute(
    `SELECT status, start_date, end_date FROM ${table} WHERE id = ?`,
    [id]
  );
  const current = rows[0];
  if (!current || current.status === status) return {};
  if (status === "in_progress") {
    return {
      start_date: current.start_date ?? today(),
      end_date: FINISHED.includes(current.status) ? null : current.end_date
    };
  }
  if (FINISHED.includes(status)) {
    return { end_date: current.end_date ?? today() };
  }
  return { start_date: null, end_date: null };
}
function registerTaskHandlers() {
  electron.ipcMain.handle("tasks:list", async (_, featureId) => {
    const conn = getConnection();
    let sql = `
            SELECT t.*,
                COUNT(s.id) AS subtask_count,
                SUM(CASE WHEN s.status = 'completed' THEN 1 ELSE 0 END) AS completed_subtask_count
            FROM tasks t
            LEFT JOIN subtasks s ON s.task_id = t.id
        `;
    const params = [];
    if (featureId) {
      sql += " WHERE t.feature_id = ?";
      params.push(featureId);
    }
    sql += " GROUP BY t.id ORDER BY t.position ASC, t.created_at DESC";
    const [rows] = await conn.execute(sql, params);
    return rows;
  });
  electron.ipcMain.handle("tasks:get", async (_, id) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      `SELECT t.*,
                COUNT(s.id) AS subtask_count,
                SUM(CASE WHEN s.status = 'completed' THEN 1 ELSE 0 END) AS completed_subtask_count
            FROM tasks t LEFT JOIN subtasks s ON s.task_id = t.id
            WHERE t.id = ? GROUP BY t.id`,
      [id]
    );
    return rows[0] ?? null;
  });
  electron.ipcMain.handle("tasks:create", async (_, data) => {
    const conn = getConnection();
    const id = crypto.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
    const [posRows] = await conn.execute(
      "SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM tasks WHERE feature_id = ? AND status = ?",
      [data.feature_id || null, data.status || "backlog"]
    );
    const position = posRows[0].next_pos ?? 0;
    const dates = datesForNewItem(data);
    await conn.execute(
      `INSERT INTO tasks(id, feature_id, name, description, status, priority, type, due_date, start_date, end_date, position, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [id, data.feature_id || null, data.name, data.description || null, data.status || "backlog", data.priority || "medium", data.type || "feature", data.due_date || null, dates.start_date, dates.end_date, position, now, now]
    );
    const [rows] = await conn.execute("SELECT * FROM tasks WHERE id = ?", [id]);
    return rows[0];
  });
  electron.ipcMain.handle("tasks:update", async (_, id, data) => {
    const conn = getConnection();
    const dates = await datesForStatusChange("tasks", id, data.status);
    data = { ...data, ...dates };
    const fields = ["name", "description", "status", "priority", "type", "due_date", "start_date", "end_date", "position", "feature_id"];
    const updates = [];
    const values = [];
    for (const field of fields) {
      if (field in data) {
        updates.push(`${field} = ?`);
        values.push(data[field] ?? null);
      }
    }
    if (updates.length === 0) return;
    values.push(id);
    await conn.execute(
      `UPDATE tasks SET ${updates.join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      values
    );
    return dates;
  });
  electron.ipcMain.handle("tasks:updateStatus", async (_, id, status) => {
    const conn = getConnection();
    const dates = await datesForStatusChange("tasks", id, status);
    const columns = Object.keys(dates).map((c) => `${c} = ?, `).join("");
    await conn.execute(
      `UPDATE tasks SET status = ?, ${columns}updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [status ?? null, ...Object.values(dates), id ?? null]
    );
    return dates;
  });
  electron.ipcMain.handle("tasks:delete", async (_, id) => {
    const conn = getConnection();
    await conn.execute("DELETE FROM tasks WHERE id = ?", [id]);
  });
  electron.ipcMain.handle("tasks:deleteMany", async (_, ids) => {
    if (!ids.length) return;
    const conn = getConnection();
    const placeholders = ids.map(() => "?").join(",");
    await conn.execute(`DELETE FROM tasks WHERE id IN (${placeholders})`, ids);
  });
  electron.ipcMain.handle("tasks:reorder", async (_, updates) => {
    const conn = getConnection();
    for (const { id, position } of updates) {
      await conn.execute("UPDATE tasks SET position = ?  WHERE id = ?", [position, id]);
    }
  });
}
function registerSubtaskHandlers() {
  electron.ipcMain.handle("subtasks:list", async (_, taskId) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT * FROM subtasks WHERE task_id = ? ORDER BY position ASC, created_at ASC",
      [taskId]
    );
    return rows;
  });
  electron.ipcMain.handle("subtasks:create", async (_, data) => {
    const conn = getConnection();
    const id = crypto.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
    const [posRows] = await conn.execute(
      "SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM subtasks WHERE task_id = ?",
      [data.task_id]
    );
    const position = posRows[0].next_pos ?? 0;
    await conn.execute(
      `INSERT INTO subtasks(id, task_id, name, description, status, due_date, position, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)`,
      [id, data.task_id, data.name, data.description || null, data.status || "backlog", data.due_date || null, position, now, now]
    );
    const [rows] = await conn.execute("SELECT * FROM subtasks WHERE id = ?", [id]);
    return rows[0];
  });
  electron.ipcMain.handle("subtasks:update", async (_, id, data) => {
    const conn = getConnection();
    const fields = ["name", "description", "status", "due_date", "position"];
    const updates = [];
    const values = [];
    for (const field of fields) {
      if (field in data) {
        updates.push(`${field} = ?`);
        values.push(data[field] ?? null);
      }
    }
    if (updates.length === 0) return;
    values.push(id);
    await conn.execute(
      `UPDATE subtasks SET ${updates.join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      values
    );
  });
  electron.ipcMain.handle("subtasks:delete", async (_, id) => {
    const conn = getConnection();
    await conn.execute("DELETE FROM subtasks WHERE id = ?", [id]);
  });
  electron.ipcMain.handle("subtasks:toggle", async (_, id) => {
    const conn = getConnection();
    const [rows] = await conn.execute("SELECT status FROM subtasks WHERE id = ?", [id]);
    const current = rows[0]?.status;
    const next = current === "completed" ? "backlog" : "completed";
    await conn.execute(
      "UPDATE subtasks SET status = ?, updated_at = CURRENT_TIMESTAMP where id = ?",
      [next, id]
    );
    return { status: next };
  });
}
function registerScratchNoteHandlers() {
  electron.ipcMain.handle("scratch:list", async () => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT id, title, updated_at, created_at FROM scratch_notes ORDER BY updated_at DESC"
    );
    return rows;
  });
  electron.ipcMain.handle("scratch:get", async (_, id) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT * FROM scratch_notes WHERE id = ?",
      [id]
    );
    return rows[0] ?? null;
  });
  electron.ipcMain.handle("scratch:create", async (_, title) => {
    const conn = getConnection();
    const id = crypto.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
    await conn.execute(
      "INSERT INTO scratch_notes (id, title, content, created_at, updated_at) VALUES (?,?,?,?,?)",
      [id, title || "Untitled", null, now, now]
    );
    const [rows] = await conn.execute("SELECT * FROM scratch_notes WHERE id = ?", [id]);
    return rows[0];
  });
  electron.ipcMain.handle("scratch:updateTitle", async (_, id, title) => {
    const conn = getConnection();
    await conn.execute(
      "UPDATE scratch_notes SET title = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [title, id]
    );
  });
  electron.ipcMain.handle("scratch:saveContent", async (_, id, content) => {
    const conn = getConnection();
    await conn.execute(
      "UPDATE scratch_notes SET content=?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [content, id]
    );
  });
  electron.ipcMain.handle("scratch:delete", async (_, id) => {
    const conn = getConnection();
    await conn.execute("DELETE FROM scratch_notes WHERE id = ?", [id]);
  });
  electron.ipcMain.handle("scratch:getScratchPad", async () => {
    const conn = getConnection();
    const FIXED_TITLE = "__scratch__";
    const [rows] = await conn.execute(
      "SELECT * FROM scratch_notes WHERE title = ? LIMIT 1",
      [FIXED_TITLE]
    );
    if (rows.length > 0) return rows[0];
    const id = crypto.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
    await conn.execute(
      "INSERT INTO scratch_notes (id, title, content, created_at, updated_at) VALUES (?,?,?,?,?)",
      [id, FIXED_TITLE, null, now, now]
    );
    const [newRows] = await conn.execute("SELECT * FROM scratch_notes WHERE id = ?", [id]);
    return newRows[0];
  });
}
function uuid() {
  return crypto.randomUUID();
}
function registerAttachmentHandlers() {
  electron.ipcMain.handle("attachments:list", async (_, entityType, entityId) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT * FROM attachments WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC",
      [entityType, entityId]
    );
    return rows;
  });
}
electron.ipcMain.handle("attachments:add", async (_, entityType, entityId) => {
  const result = await electron.dialog.showOpenDialog({
    properties: ["openFile", "multiSelections"],
    filters: [
      { name: "All Files", extensions: ["*"] },
      { name: "Images", extensions: ["jpg", "jpeg", "png", "gif", "webp"] },
      { name: "Documents", extensions: ["pdf", "doc", "docx", "txt", "md"] }
    ]
  });
  if (result.canceled || !result.filePaths.length) {
    return null;
  }
  const conn = getConnection();
  const storageDir = path.join(electron.app.getPath("userData"), "attachments");
  fs.mkdirSync(storageDir, { recursive: true });
  const inserted = [];
  for (const filePath of result.filePaths) {
    const id = uuid();
    const fileName = path.basename(filePath);
    const ext = path.extname(filePath);
    const destFileName = `${id}${ext}`;
    const destPath = path.join(storageDir, destFileName);
    fs.copyFileSync(filePath, destPath);
    const stat = fs.statSync(destPath);
    const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
    await conn.execute(
      "INSERT INTO attachments (id, entity_type, entity_id, file_name, file_path, file_type, file_size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [id, entityType, entityId, fileName, destPath, ext.replace(".", ""), stat.size, now]
    );
    const [rows] = await conn.execute(
      "SELECT * FROM attachments WHERE id = ?",
      [id]
    );
    inserted.push(rows[0]);
  }
  return inserted;
});
electron.ipcMain.handle("attachments:delete", async (_, id) => {
  const conn = getConnection();
  const [rows] = await conn.execute(
    "SELECT * FROM attachments WHERE id = ?",
    [id]
  );
  const row = rows[0];
  if (row?.file_path) {
    try {
      fs.unlinkSync(row.file_path);
    } catch (error) {
      console.error("Error deleting file:", error);
    }
  }
  await conn.execute("DELETE FROM attachments WHERE id = ?", [id]);
});
electron.ipcMain.handle("attachments:open", async (_, filePath) => {
  await electron.shell.openPath(filePath);
});
function registerLinkHandlers() {
  electron.ipcMain.handle("links:list", async (_, entityType, entityId) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT * FROM links WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC",
      [entityType, entityId]
    );
    return rows;
  });
  electron.ipcMain.handle("links:create", async (_, data) => {
    const conn = getConnection();
    const id = crypto.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
    await conn.execute(
      "INSERT INTO links (id, entity_type, entity_id, title, url, created_at) VALUES (?,?,?,?,?,?)",
      [id, data.entity_type, data.entity_id, data.title || null, data.url, now]
    );
    const [rows] = await conn.execute("SELECT * FROM links WHERE id = ?", [id]);
    return rows[0];
  });
  electron.ipcMain.handle("links:delete", async (_, id) => {
    const conn = getConnection();
    await conn.execute("DELETE FROM links WHERE id = ?", [id]);
  });
  electron.ipcMain.handle("links:openExternal", async (_, url) => {
    await electron.shell.openExternal(url);
  });
}
function registerPropertyHandlers() {
  electron.ipcMain.handle("properties:getDefinitions", async (_, entityType) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT * FROM property_definitions WHERE entity_type = ? ORDER BY position ASC",
      [entityType]
    );
    return rows.map((row) => ({
      ...row,
      options: row.options ? JSON.parse(row.options) : []
    }));
  });
  electron.ipcMain.handle("properties.createDefinition", async (_, data) => {
    const conn = getConnection();
    const id = crypto.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
    const [posRows] = await conn.execute(
      "SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM property_definitions WHERE entity_type = ?",
      [data.entity_type]
    );
    const position = posRows[0].next_pos ?? 0;
    const options = data.options ? JSON.stringify(data.options) : null;
    await conn.execute(
      "INSERT INTO property_definitions (id, entity_type, name, field_type, options, position, created_at) VALUES (?,?,?,?,?,?,?)",
      [id, data.entity_type, data.name, data.field_type, options, position, now]
    );
    const [rows] = await conn.execute("SELECT * FROM property_definitions WHERE id = ?", [id]);
    const row = rows[0];
    return { ...row, options: row.options ? JSON.parse(row.options) : [] };
  });
  electron.ipcMain.handle("properties:updateDefinition", async (_, id, data) => {
    const conn = getConnection();
    const updates = [];
    const values = [];
    if ("name" in data) {
      updates.push("name = ?");
      values.push(data.name);
    }
    if ("options" in data) {
      updates.push("options = ?");
      values.push(JSON.stringify(data.options));
    }
    if (updates.length === 0)
      return;
    values.push(id);
    await conn.execute(`UPDATE property_definitions SET ${updates.join(", ")} WHERE id = ?`, values);
  });
  electron.ipcMain.handle("properties:deleteDefinition", async (_, id) => {
    const conn = getConnection();
    await conn.execute("DELETE FROM property_definitions WHERE id = ?", [id]);
  });
  electron.ipcMain.handle("properties:getValues", async (_, entityId) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT * FROM property_values WHERE entity_id = ?",
      [entityId]
    );
    return rows;
  });
  electron.ipcMain.handle("properties:setValue", async (_, definitionId, entityId, value) => {
    const conn = getConnection();
    const [existing] = await conn.execute(
      "SELECT id FROM property_values WHERE definition_id = ? AND entity_id = ?",
      [definitionId, entityId]
    );
    if (existing.length > 0) {
      await conn.execute(
        "UPDATE property_values SET value = ?, updated_at = CURRENT_TIMESTAMP WHERE definition_id = ? AND entity_id = ?",
        [value, definitionId, entityId]
      );
    } else {
      const id = crypto.randomUUID();
      const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
      await conn.execute(
        "INSERT INTO property_values (id, definition_id, entity_id, value, created_at, updated_at) VALUES (?,?,?,?,?,?)",
        [id, definitionId, entityId, value, now, now]
      );
    }
  });
}
function registerFlowchartHandlers() {
  electron.ipcMain.handle("flowcharts:getByDate", async (_, date) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT * FROM flowcharts WHERE date = ?",
      [date]
    );
    const row = rows[0];
    if (!row) return null;
    return {
      ...row,
      nodes: row.nodes ? JSON.parse(row.nodes) : [],
      edges: row.edges ? JSON.parse(row.edges) : []
    };
  });
  electron.ipcMain.handle("flowcharts:save", async (_, date, nodes, edges) => {
    const conn = getConnection();
    const [existing] = await conn.execute(
      "SELECT id FROM flowcharts WHERE date = ?",
      [date]
    );
    const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
    if (existing.length > 0) {
      await conn.execute(
        "UPDATE flowcharts SET nodes = ?, edges = ?, updated_at = ? WHERE date = ?",
        [JSON.stringify(nodes), JSON.stringify(edges), now, date]
      );
    } else {
      const id = crypto.randomUUID();
      await conn.execute(
        "INSERT INTO flowcharts (id, topic_id, nodes, edges, created_at, updated_at) VALUES (?,?,?,?,?,?)",
        [id, date, JSON.stringify(nodes), JSON.stringify(edges), now, now]
      );
    }
  });
}
function registerNoteHandlers() {
  electron.ipcMain.handle("notes:list", async (_, entityType, entityId) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT * FROM notes WHERE entity_type = ? AND entity_id = ?",
      [entityType, entityId]
    );
    return rows[0] ?? null;
  });
  electron.ipcMain.handle("notes:save", async (_, entityType, entityId, content) => {
    const conn = getConnection();
    const [existing] = await conn.execute(
      "SELECT id FROM notes WHERE entity_type = ? AND entity_id = ?",
      [entityType ?? null, entityId ?? null]
    );
    if (existing.length > 0) {
      await conn.execute(
        "UPDATE notes SET content=?, updated_at = CURRENT_TIMESTAMP WHERE entity_type = ? AND entity_id = ?",
        [content ?? null, entityType ?? null, entityId ?? null]
      );
    } else {
      const id = crypto.randomUUID();
      const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
      await conn.execute(
        "INSERT INTO notes (id, entity_type, entity_id, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
        [id, entityType ?? null, entityId ?? null, content ?? null, now, now]
      );
    }
  });
}
function registerLearningFieldsHandlers() {
  electron.ipcMain.handle("learning:fields:list", async () => {
    const connection = getConnection();
    const [rows] = await connection.execute(
      `
        SELECT f.*,
            COUNT(DISTINCT t.id) AS topic_count,
            SUM(CASE WHEN t.status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress_count,
            COUNT(DISTINCT s.id) AS subtopic_count,
            SUM(CASE WHEN s.status = 'completed' THEN 1 ELSE 0 END) AS completed_subtopic_count
        FROM learning_fields f
        LEFT JOIN learning_topics t ON t.field_id = f.id
        LEFT JOIN learning_subtopics s ON s.topic_id = t.id
        GROUP BY f.id
        ORDER BY f.updated_at DESC
      `
    );
    return rows;
  });
  electron.ipcMain.handle("learning:fields:get", async (_, id) => {
    const conn = getConnection();
    const [rows] = await conn.execute("SELECT * FROM learning_fields WHERE id = ?", [id]);
    return rows[0] ?? null;
  });
  electron.ipcMain.handle("learning:fields:create", async (_, data) => {
    const conn = getConnection();
    const id = crypto.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
    await conn.execute(
      "INSERT INTO learning_fields (id, name, description, color, created_at, updated_at) VALUES (?,?,?,?,?,?)",
      [id, data.name, data.description || null, data.color || null, now, now]
    );
    const [rows] = await conn.execute("SELECT * FROM learning_fields WHERE id = ?", [id]);
    return rows[0];
  });
  electron.ipcMain.handle("learning:fields:update", async (_, id, data) => {
    const conn = getConnection();
    const fields = ["name", "description", "color"];
    const updates = [];
    const values = [];
    for (const f of fields) {
      if (f in data) {
        updates.push(`${f} = ?`);
        values.push(data[f] ?? null);
      }
    }
    if (!updates.length) return;
    values.push(id);
    await conn.execute(`UPDATE learning_fields SET ${updates.join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, values);
  });
  electron.ipcMain.handle("learning:fields:delete", async (_, id) => {
    const conn = getConnection();
    await conn.execute("DELETE FROM learning_fields WHERE id = ?", [id]);
  });
}
function registerLearningTopicHandlers() {
  electron.ipcMain.handle("learning:topics:list", async (_, fieldId) => {
    const conn = getConnection();
    const [rows] = await conn.execute(`
            SELECT t.*,
                COUNT(s.id) AS subtopic_count,
                SUM(CASE WHEN s.status = 'completed' THEN 1 ELSE 0 END) AS completed_subtopic_count
                FROM learning_topics t
                LEFT JOIN (
                    SELECT topic_id, id AS subtopic_id FROM learning_subtopics
                    UNION
                    SELECT topic_id, subtopic_id FROM learning_subtopic_topics
                ) m ON m.topic_id = t.id
                LEFT JOIN learning_subtopics s ON s.id = m.subtopic_id
                WHERE t.field_id = ?
                GROUP BY t.id
                ORDER BY t.position ASC, t.created_at ASC
        `, [fieldId]);
    return rows;
  });
  electron.ipcMain.handle("learning:topics:create", async (_, data) => {
    const conn = getConnection();
    const id = crypto.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
    const [posRows] = await conn.execute(
      "SELECT COALESCE(MAX(position), 1) + 1 AS next_pos FROM learning_topics WHERE field_id = ?",
      [data.field_id]
    );
    const position = posRows[0].next_pos ?? 0;
    await conn.execute(
      "INSERT INTO learning_topics (id, field_id, name, description, status, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [id, data.field_id, data.name, data.description || null, data.status || "not_started", position, now, now]
    );
    const [rows] = await conn.execute(
      `
            SELECT t.*, COUNT(s.id) AS subtopic_count, SUM(CASE WHEN s.status='completed' THEN 1 ELSE 0 END) AS completed_subtopic_count
            FROM learning_topics t LEFT JOIN learning_subtopics s ON s.topic_id= t.id
            WHERE t.id = ? GROUP BY t.id`,
      [id]
    );
    return rows[0];
  });
  electron.ipcMain.handle("learning:topics:update", async (_, id, data) => {
    const conn = getConnection();
    const fields = ["name", "description", "status", "position"];
    const updates = [];
    const values = [];
    for (const f of fields) {
      if (f in data) {
        updates.push(`${f} = ?`);
        values.push(data[f] ?? null);
      }
    }
    if (!updates.length) return;
    values.push(id);
    await conn.execute(`UPDATE learning_topics SET ${updates.join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, values);
  });
  electron.ipcMain.handle("learning:topics:delete", async (_, id) => {
    const conn = getConnection();
    await conn.execute(`
            UPDATE learning_subtopics s
            SET topic_id = other.topic_id
            FROM (
                SELECT subtopic_id, MIN(topic_id) AS topic_id
                FROM learning_subtopic_topics
                WHERE topic_id <> ?
                GROUP BY subtopic_id
            ) other
            WHERE other.subtopic_id = s.id AND s.topic_id = ?
        `, [id, id]);
    await conn.execute(`
            DELETE FROM learning_subtopic_topics x
            USING learning_subtopics s
            WHERE s.id = x.subtopic_id AND s.topic_id = x.topic_id
        `);
    await conn.execute("DELETE FROM learning_topics WHERE id = ?", [id]);
  });
}
async function withExtraTopics(rows) {
  if (!rows.length) return rows;
  const [links] = await getConnection().execute(
    `SELECT subtopic_id, topic_id FROM learning_subtopic_topics
         WHERE subtopic_id IN (${rows.map(() => "?").join(",")})
         ORDER BY created_at ASC`,
    rows.map((r) => r.id)
  );
  return rows.map((r) => ({
    ...r,
    extra_topic_ids: links.filter((l) => l.subtopic_id === r.id).map((l) => l.topic_id)
  }));
}
async function saveExtraTopics(subtopicId, topicIds) {
  const conn = getConnection();
  await conn.execute("DELETE FROM learning_subtopic_topics WHERE subtopic_id = ?", [subtopicId]);
  for (const topicId of topicIds) {
    await conn.execute(
      "INSERT INTO learning_subtopic_topics (subtopic_id, topic_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
      [subtopicId, topicId]
    );
  }
}
function registerLearningSubtopicHandlers() {
  electron.ipcMain.handle("learning:subtopics:list", async (_, topicId) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      `SELECT * FROM learning_subtopics
             WHERE topic_id = ? OR id IN (SELECT subtopic_id FROM learning_subtopic_topics WHERE topic_id = ?)
             ORDER BY position ASC, created_at ASC`,
      [topicId, topicId]
    );
    return withExtraTopics(rows);
  });
  electron.ipcMain.handle("learning:subtopics:listByField", async (_, fieldId) => {
    const conn = getConnection();
    const [rows] = await conn.execute(`
                SELECT s.*, t.name AS topic_name, t.field_id
                FROM learning_subtopics s
                JOIN learning_topics t ON t.id = s.topic_id
                WHERE t.field_id = ?
                ORDER BY t.position ASC, s.position ASC
            `, [fieldId]);
    return withExtraTopics(rows);
  });
  electron.ipcMain.handle("learning:subtopics:inProgress", async () => {
    const conn = getConnection();
    const [rows] = await conn.execute(`
                SELECT s.*, t.name as topic_name, t.field_id, f.name AS field_name
                FROM learning_subtopics s
                JOIN learning_topics t ON t.id = s.topic_id
                JOIN learning_fields f ON f.id = t.field_id
                WHERE s.status IN ('in_progress', 'prioritized')
                ORDER BY s.status = 'prioritized', s.updated_at DESC
            `);
    return withExtraTopics(rows);
  });
  electron.ipcMain.handle("learning:subtopics:create", async (_, data) => {
    const conn = getConnection();
    const id = crypto.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
    const [posRows] = await conn.execute(
      "SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM learning_subtopics WHERE topic_id=?",
      [data.topic_id]
    );
    const position = posRows[0].next_pos ?? 0;
    const dates = datesForNewItem(data);
    await conn.execute(
      `INSERT INTO learning_subtopics (id, topic_id, name, description, status, start_date, end_date, position, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [id, data.topic_id, data.name, data.description || null, data.status || "not_started", dates.start_date, dates.end_date, position, now, now]
    );
    const [rows] = await conn.execute(`
                SELECT s.*, t.name AS topic_name, t.field_id
                FROM learning_subtopics s
                JOIN learning_topics t ON t.id = s.topic_id
                WHERE s.id = ?
            `, [id]);
    return (await withExtraTopics(rows))[0];
  });
  electron.ipcMain.handle("learning:subtopics:update", async (_, id, data) => {
    const conn = getConnection();
    const dates = await datesForStatusChange("learning_subtopics", id, data.status);
    data = { ...data, ...dates };
    const fields = ["topic_id", "name", "description", "status", "start_date", "end_date", "position"];
    const updates = [];
    const values = [];
    for (const f of fields) {
      if (f in data) {
        updates.push(`${f} = ?`);
        values.push(data[f] ?? null);
      }
    }
    if (updates.length) {
      values.push(id);
      await conn.execute(`UPDATE learning_subtopics SET ${updates.join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, values);
    }
    if (Array.isArray(data.extra_topic_ids)) {
      await saveExtraTopics(id, data.extra_topic_ids);
    }
    return dates;
  });
  electron.ipcMain.handle("learning:subtopics:delete", async (_, id) => {
    const conn = getConnection();
    await conn.execute("DELETE FROM learning_subtopics WHERE id = ?", [id]);
  });
}
function registerLearningNoteHandlers() {
  electron.ipcMain.handle("learning:notes:list", async (_, entityType, entityId) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT * FROM learning_notes WHERE entity_type = ? AND entity_id = ?",
      [entityType, entityId]
    );
    return rows[0] ?? null;
  });
  electron.ipcMain.handle("learning:notes:save", async (_, entityType, entityId, content) => {
    const conn = getConnection();
    const [existing] = await conn.execute(
      "SELECT id FROM learning_notes WHERE entity_type = ? AND entity_id = ?",
      [entityType, entityId]
    );
    if (existing.length > 0) {
      await conn.execute(
        "UPDATE learning_notes SET content=?, updated_at = CURRENT_TIMESTAMP WHERE entity_type = ? AND entity_id = ?",
        [content, entityType, entityId]
      );
    } else {
      const id = crypto.randomUUID();
      const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
      await conn.execute(
        "INSERT INTO learning_notes (id, entity_type, entity_id, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
        [id, entityType, entityId, content, now, now]
      );
    }
  });
}
function registerLearningLinkHandlers() {
  electron.ipcMain.handle("learning:links:list", async (_, entityType, entityId) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT * FROM learning_links WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC",
      [entityType, entityId]
    );
    return rows;
  });
  electron.ipcMain.handle("learning:links:create", async (_, data) => {
    const conn = getConnection();
    const id = crypto.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
    await conn.execute(
      "INSERT INTO learning_links (id, entity_type, entity_id, title, url, created_at) VALUES (?,?,?,?,?,?)",
      [id, data.entity_type, data.entity_id, data.title || null, data.url, now]
    );
    const [rows] = await conn.execute("SELECT * FROM learning_links WHERE id = ?", [id]);
    return rows[0];
  });
  electron.ipcMain.handle("learning:links:delete", async (_, id) => {
    const conn = getConnection();
    await conn.execute("DELETE FROM learning_links WHERE id = ?", [id]);
  });
  electron.ipcMain.handle("learning:links:openExternal", async (_, url) => {
    await electron.shell.openExternal(url);
  });
}
function registerLearningAttachmentHandlers() {
  electron.ipcMain.handle("learning:attachments:list", async (_, entityType, entityId) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT * FROM learning_attachments WHERE entity_type = ? AND entity_id = ? ORDER BY created_at DESC",
      [entityType, entityId]
    );
    return rows;
  });
}
electron.ipcMain.handle("learning:attachments:add", async (_, entityType, entityId) => {
  const result = await electron.dialog.showOpenDialog({
    properties: ["openFile", "multiSelections"]
  });
  if (result.canceled || !result.filePaths.length) {
    return null;
  }
  const conn = getConnection();
  const storageDir = path.join(electron.app.getPath("userData"), "learning-attachments");
  fs.mkdirSync(storageDir, { recursive: true });
  const inserted = [];
  for (const filePath of result.filePaths) {
    const id = crypto.randomUUID();
    const fileName = path.basename(filePath);
    const ext = path.extname(filePath);
    const destPath = path.join(storageDir, `${id}${ext}`);
    fs.copyFileSync(filePath, destPath);
    const stat = fs.statSync(destPath);
    const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
    await conn.execute(
      "INSERT INTO learning_attachments (id, entity_type, entity_id, file_name, file_path, file_type, file_size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [id, entityType, entityId, fileName, destPath, ext.replace(".", ""), stat.size, now]
    );
    const [rows] = await conn.execute(
      "SELECT * FROM learning_attachments WHERE id = ?",
      [id]
    );
    inserted.push(rows[0]);
  }
  return inserted;
});
electron.ipcMain.handle("learning:attachments:delete", async (_, id) => {
  const conn = getConnection();
  const [rows] = await conn.execute(
    "SELECT * FROM learning_attachments WHERE id = ?",
    [id]
  );
  const row = rows[0];
  if (row?.file_path) {
    try {
      fs.unlinkSync(row.file_path);
    } catch (error) {
      console.error("Error deleting file:", error);
    }
  }
  await conn.execute("DELETE FROM learning_attachments WHERE id = ?", [id]);
});
electron.ipcMain.handle("learning:attachments:open", async (_, filePath) => {
  await electron.shell.openPath(filePath);
});
function registerLearningFlowchartHandlers() {
  electron.ipcMain.handle("learning:flowcharts:getByTopic", async (_, topicId) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT * FROM learning_flowcharts WHERE topic_id = ?",
      [topicId]
    );
    const row = rows[0];
    if (!row) return null;
    return {
      ...row,
      nodes: row.nodes ? JSON.parse(row.nodes) : [],
      edges: row.edges ? JSON.parse(row.edges) : []
    };
  });
  electron.ipcMain.handle("learning:flowcharts:save", async (_, topicId, nodes, edges) => {
    const conn = getConnection();
    const [existing] = await conn.execute(
      "SELECT id FROM learning_flowcharts WHERE topic_id = ?",
      [topicId]
    );
    const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
    if (existing.length > 0) {
      await conn.execute(
        "UPDATE learning_flowcharts SET nodes = ?, edges = ?, updated_at = ? WHERE topic_id = ?",
        [JSON.stringify(nodes), JSON.stringify(edges), now, topicId]
      );
    } else {
      const id = crypto.randomUUID();
      await conn.execute(
        "INSERT INTO learning_flowcharts (id, topic_id, nodes, edges, created_at, updated_at) VALUES (?,?,?,?,?,?)",
        [id, topicId, JSON.stringify(nodes), JSON.stringify(edges), now, now]
      );
    }
  });
}
function registerLearningChecklistHandlers() {
  electron.ipcMain.handle("learning:checklist:list", async (_, subtopicId) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT * FROM learning_checklist_items WHERE subtopic_id = ? ORDER BY position, created_at",
      [subtopicId]
    );
    return rows;
  });
  electron.ipcMain.handle("learning:checklist:create", async (_, subtopicId, name) => {
    const conn = getConnection();
    const id = crypto.randomUUID();
    await conn.execute(
      "INSERT INTO learning_checklist_items (id, subtopic_id, name, done, position) VALUES (?,?,?,0,0)",
      [id, subtopicId, name]
    );
    const [rows] = await conn.execute("SELECT * FROM learning_checklist_items WHERE id = ?", [id]);
    return rows[0];
  });
  electron.ipcMain.handle("learning:checklist:toggle", async (_, id) => {
    const conn = getConnection();
    const [rows] = await conn.execute("SELECT done from learning_checklist_items WHERE id=?", [id]);
    const current = rows[0]?.done;
    const next = current ? 0 : 1;
    await conn.execute("UPDATE learning_checklist_items SET done=? WHERE id = ?", [next, id]);
    return { done: !!next };
  });
  electron.ipcMain.handle("learning:checklist:update", async (_, id, name) => {
    const conn = getConnection();
    await conn.execute("UPDATE learning_checklist_items SET name=? WHERE id = ?", [name, id]);
  });
  electron.ipcMain.handle("learning:checklist:delete", async (_, id) => {
    const conn = getConnection();
    await conn.execute("DELETE FROM learning_checklist_items WHERE id = ?", [id]);
  });
}
function registerFlowchartCanvasHandlers() {
  electron.ipcMain.handle("flowcharts:canvas:get", async (_, name) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT * FROM flowchart_canvases WHERE name = ?",
      [name]
    );
    const row = rows[0];
    if (!row) return null;
    return {
      ...row,
      nodes: row.nodes ? JSON.parse(row.nodes) : [],
      edges: row.edges ? JSON.parse(row.edges) : []
    };
  });
  electron.ipcMain.handle("flowcharts:canvas:save", async (_, name, nodes, edges) => {
    const conn = getConnection();
    const [existing] = await conn.execute(
      "SELECT id FROM flowchart_canvases WHERE name = ?",
      [name]
    );
    if (existing.length > 0) {
      await conn.execute(
        "UPDATE flowchart_canvases SET nodes = ?, edges = ? WHERE name = ?",
        [JSON.stringify(nodes), JSON.stringify(edges), name]
      );
    } else {
      const id = crypto.randomUUID();
      await conn.execute(
        "INSERT INTO flowchart_canvases (id, name, nodes, edges) VALUES (?,?,?,?)",
        [id, name, JSON.stringify(nodes), JSON.stringify(edges)]
      );
    }
  });
}
function parseEntry(row) {
  return {
    ...row,
    tags: row.tags ? JSON.parse(row.tags) : []
  };
}
function registerJournalHandlers() {
  electron.ipcMain.handle("journal:listDates", async () => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT date, COUNT(*) AS count FROM journal_entries GROUP BY date ORDER BY date DESC"
    );
    return rows;
  });
  electron.ipcMain.handle("journal:listByDate", async (_, date) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT * FROM journal_entries WHERE date = ? ORDER BY created_at DESC",
      [date]
    );
    return rows.map(parseEntry);
  });
  electron.ipcMain.handle("journal:get", async (_, id) => {
    const conn = getConnection();
    const [rows] = await conn.execute(
      "SELECT * FROM journal_entries WHERE id = ?",
      [id]
    );
    const row = rows[0];
    return row ? parseEntry(row) : null;
  });
  electron.ipcMain.handle("journal:create", async (_, data) => {
    const conn = getConnection();
    const id = crypto.randomUUID();
    const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 19).replace("T", " ");
    const date = data.date || now.slice(0, 10);
    await conn.execute(
      "INSERT INTO journal_entries (id, date, title, content, tags, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [id, date, data.title || null, data.content || null, JSON.stringify(data.tags || []), data.color || null, now, now]
    );
    const [rows] = await conn.execute(
      "SELECT * FROM journal_entries WHERE id = ?",
      [id]
    );
    return parseEntry(rows[0]);
  });
  electron.ipcMain.handle("journal:update", async (_, id, data) => {
    const conn = getConnection();
    const updates = [];
    const values = [];
    for (const f of ["title", "content", "color"]) {
      if (f in data && data[f] !== void 0) {
        updates.push(`${f} = ?`);
        values.push(data[f] ?? null);
      }
    }
    if ("tags" in data && data["tags"] !== void 0) {
      updates.push(`tags = ?`);
      values.push(JSON.stringify(data["tags"]));
    }
    if (!updates.length) return;
    values.push(id);
    await conn.execute(`UPDATE journal_entries SET ${updates.join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, values);
  });
  electron.ipcMain.handle("journal:delete", async (_, id) => {
    const conn = getConnection();
    await conn.execute("DELETE FROM journal_entries WHERE id = ?", [id]);
  });
  electron.ipcMain.handle("journal:search", async (_, query) => {
    const conn = getConnection();
    const like = `%${query}%`;
    const [rows] = await conn.execute(
      "SELECT id, date, title, category, tags FROM journal_entries WHERE title ILIKE ? OR content ILIKE ? ORDER BY date DESC LIMIT 30",
      [like, like]
    );
    return rows.map(parseEntry);
  });
}
const LINK_COLUMNS = { task: "task_id", project: "project_id", topic: "topic_id" };
function registerGoalHandlers() {
  electron.ipcMain.handle("goals:list", async () => {
    const conn = getConnection();
    const [goals] = await conn.execute("SELECT * FROM goals ORDER BY claimed_at IS NOT NULL, created_at DESC");
    const [items] = await conn.execute("SELECT * FROM goal_progress ORDER BY item_type, name");
    return goals.map((g) => ({ ...g, items: items.filter((i) => i.goal_id === g.id) }));
  });
  electron.ipcMain.handle("goals:options", async () => {
    const [rows] = await getConnection().execute(`
            SELECT 'task' AS type, t.id, t.name, f.name AS context, t.status IN ('completed', 'cancelled') AS closed
            FROM tasks t LEFT JOIN features f ON f.id = t.feature_id
            UNION ALL
            SELECT 'project', id, name, NULL, status IN ('completed', 'cancelled') FROM features
            UNION ALL
            SELECT 'topic', t.id, t.name, f.name, FALSE
            FROM learning_topics t JOIN learning_fields f ON f.id = t.field_id
            ORDER BY type, name
        `);
    return rows;
  });
  electron.ipcMain.handle("goals:save", async (_, data) => {
    await getConnection().execute(
      "SELECT save_goal(?, ?, ?, ?, ?::jsonb)",
      [data.id ?? crypto.randomUUID(), data.name, data.reward, data.reward_url ?? null, JSON.stringify(data.items)]
    );
  });
  electron.ipcMain.handle("goals:link", async (_, goalId, type, itemId, linked) => {
    const column = LINK_COLUMNS[type];
    if (!column) throw new Error("Unknown item type");
    await getConnection().execute(
      linked ? `INSERT INTO goal_items (goal_id, ${column}) VALUES (?, ?) ON CONFLICT DO NOTHING` : `DELETE FROM goal_items WHERE goal_id = ? AND ${column} = ?`,
      [goalId, itemId]
    );
  });
  electron.ipcMain.handle("goals:claim", async (_, id, claimed) => {
    await getConnection().execute(
      "UPDATE goals SET claimed_at = CASE WHEN ?::boolean THEN now() AT TIME ZONE 'utc' END WHERE id = ?",
      [claimed, id]
    );
  });
  electron.ipcMain.handle("rewards:list", async () => {
    const [rows] = await getConnection().execute("SELECT id, name, url, done FROM rewards ORDER BY done, created_at, name");
    return rows;
  });
  electron.ipcMain.handle("rewards:add", async (_, name, url) => {
    await getConnection().execute("SELECT add_reward(?, ?, ?)", [crypto.randomUUID(), name, url]);
  });
  electron.ipcMain.handle("rewards:setDone", async (_, id, done) => {
    await getConnection().execute("UPDATE rewards SET done = ?::boolean WHERE id = ?", [done, id]);
  });
  electron.ipcMain.handle("rewards:delete", async (_, id) => {
    await getConnection().execute("DELETE FROM rewards WHERE id = ?", [id]);
  });
  electron.ipcMain.handle("goals:delete", async (_, id) => {
    await getConnection().execute("DELETE FROM goals WHERE id = ?", [id]);
  });
}
let mainWindow = null;
let startup = Promise.resolve();
async function connectSaved() {
  const config = loadConfig();
  if (!config) return;
  try {
    await connect(config);
    await initSchema();
  } catch (err) {
    console.error("Could not connect at startup:", err.message);
  }
}
function createWindow() {
  mainWindow = new electron.BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    resizable: true,
    title: "MyTasks",
    titleBarStyle: "hiddenInset",
    trafficLightPosition: { x: 16, y: 16 },
    backgroundColor: "#F8F5EF",
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });
  if (!electron.app.isPackaged && process.env["ELECTRON_RENDERER_URL"]) {
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
    mainWindow.webContents.openDevTools({ mode: "detach" });
  } else {
    mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
  }
}
function registerHandlers() {
  registerFeatureHandlers();
  registerAttachmentHandlers();
  registerFlowchartHandlers();
  registerJournalHandlers();
  registerNoteHandlers();
  registerLinkHandlers();
  registerTaskHandlers();
  registerSubtaskHandlers();
  registerScratchNoteHandlers();
  registerPropertyHandlers();
  registerLearningAttachmentHandlers();
  registerLearningFieldsHandlers();
  registerLearningFlowchartHandlers();
  registerLearningLinkHandlers();
  registerLearningNoteHandlers();
  registerLearningTopicHandlers();
  registerLearningSubtopicHandlers();
  registerLearningChecklistHandlers();
  registerFlowchartCanvasHandlers();
  registerGoalHandlers();
  electron.ipcMain.handle("config:get", async () => {
    await startup;
    const config = loadConfig();
    const connected = isConnected();
    return { config, connected };
  });
  electron.ipcMain.handle("config:test", async (_, config) => {
    try {
      await testConnection(config);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });
  electron.ipcMain.handle("config:save", async (_, config) => {
    try {
      await connect(config);
      await initSchema();
      saveConfig(config);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });
}
electron.app.whenReady().then(() => {
  registerHandlers();
  startup = connectSaved();
  createWindow();
  electron.app.on("activate", () => {
    if (electron.BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") electron.app.quit();
});
