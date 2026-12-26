"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
const electron = require("electron");
const path = require("path");
const mysql = require("mysql2/promise");
const fs = require("fs");
const crypto = require("crypto");
let connection = null;
const configPath = path.join(electron.app.getPath("userData"), "db-config.json");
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
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}
async function connect(config) {
  if (connection) {
    try {
      await connection.end();
    } catch {
    }
    connection = null;
  }
  connection = await mysql.createConnection({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    timezone: "+00:00",
    dateStrings: true
  });
}
function getConnection() {
  if (!connection) {
    throw new Error("Database connection not established");
  }
  return connection;
}
function isConnected() {
  return connection !== null;
}
async function initSchema() {
  const conn = getConnection();
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS features (
            id VARCHAR(36) PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            status ENUM('backlog','in_progress','on_hold','completed','cancelled') NOT NULL DEFAULT 'backlog',
            category ENUM('work','side_project','learning','other') NOT NULL DEFAULT 'work',
            priority ENUM('low','medium','high','urgent') NOT NULL DEFAULT 'medium',
            start_date DATE,
            due_date DATE,
            color VARCHAR(7),
            icon VARCHAR(10),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS tasks (
            id VARCHAR(36) PRIMARY KEY,
            feature_id VARCHAR(36),
            name VARCHAR(255) NOT NULL,
            description TEXT,
            status ENUM('backlog','prioritized','in_progress','on_hold','completed','cancelled') NOT NULL DEFAULT 'backlog',
            priority ENUM('low', 'medium', 'high', 'urgent') NOT NULL DEFAULT 'medium',
            type VARCHAR(50) DEFAULT 'feature',
            due_date DATE,
            position INT DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (feature_id) REFERENCES features(id) ON DELETE CASCADE
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS subtasks (
            id VARCHAR(36) PRIMARY KEY,
            task_id VARCHAR(36) NOT NULL,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            status ENUM('backlog','in_progress','on_hold','completed','cancelled') NOT NULL DEFAULT 'backlog',
            due_date DATE,
            position INT DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS notes (
            id VARCHAR(36) PRIMARY KEY,
            entity_type ENUM('feature', 'task', 'subtask') NOT NULL,
            entity_id VARCHAR(36) NOT NULL,
            content LONGTEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY entity_note (entity_type, entity_id)
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS attachments (
            id VARCHAR(36) PRIMARY KEY,
            entity_type ENUM('feature', 'task', 'subtask') NOT NULL,
            entity_id VARCHAR(36) NOT NULL,
            file_name VARCHAR(255) NOT NULL,
            file_path VARCHAR(1000) NOT NULL,
            file_type VARCHAR(100),
            file_size BIGINT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS links (
            id VARCHAR(36) PRIMARY KEY,
            entity_type ENUM('feature', 'task', 'subtask') NOT NULL,
            entity_id VARCHAR(36) NOT NULL,
            title VARCHAR(255),
            url VARCHAR(1000) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS property_definitions (
            id VARCHAR(36) PRIMARY KEY,
            entity_type ENUM('feature', 'task', 'subtask') NOT NULL,
            name VARCHAR(100) NOT NULL,
            field_type ENUM('text', 'date', 'number', 'single_select', 'multi_select') NOT NULL,
            options text,
            position INT DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS property_values (
            id VARCHAR(36) PRIMARY KEY,
            definition_id VARCHAR(36) NOT NULL,
            entity_id VARCHAR(36) NOT NULL,
            value TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY def_entity (definition_id, entity_id),
            FOREIGN KEY(definition_id) REFERENCES property_definitions(id) ON DELETE CASCADE
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS flowcharts (
            id VARCHAR(36) PRIMARY KEY,
            date DATE NOT NULL,
            nodes LONGTEXT,
            edges LONGTEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY unique_topic (date)
        )
    `);
  try {
    await conn.execute("ALTER TABLE journal_entries ADD COLUMN color VARCHAR(30) AFTER category");
  } catch {
  }
  try {
    await conn.execute("RENAME TABLE fields TO learning_fields");
  } catch {
  }
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS learning_fields (
            id VARCHAR(36) PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            color VARCHAR(7),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS learning_topics (
            id VARCHAR(36) PRIMARY KEY,
            field_id VARCHAR(36) NOT NULL,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            status ENUM('not_started','in_progress','on_hold','completed') NOT NULL DEFAULT 'not_started',
            position INT DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY(field_id) REFERENCES learning_fields(id) ON DELETE CASCADE
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS learning_subtopics (
            id VARCHAR(36) PRIMARY KEY,
            topic_id VARCHAR(36) NOT NULL,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            status ENUM('not_started','prioritized','in_progress','on_hold','completed') NOT NULL DEFAULT 'not_started',
            start_date DATE,
            end_date DATE,
            position INT DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY(topic_id) REFERENCES learning_topics(id) ON DELETE CASCADE
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS learning_notes (
            id VARCHAR(36) PRIMARY KEY,
            entity_type ENUM('field', 'topic', 'subtopic') NOT NULL,
            entity_id VARCHAR(36) NOT NULL,
            content LONGTEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY entity_note (entity_type, entity_id)
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS learning_attachments (
            id VARCHAR(36) PRIMARY KEY,
            entity_type ENUM('field', 'topic', 'subtopic') NOT NULL,
            entity_id VARCHAR(36) NOT NULL,
            file_name VARCHAR(255) NOT NULL,
            file_path VARCHAR(1000) NOT NULL,
            file_type VARCHAR(100),
            file_size BIGINT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS learning_links (
            id VARCHAR(36) PRIMARY KEY,
            entity_type ENUM('field', 'topic', 'subtopic') NOT NULL,
            entity_id VARCHAR(36) NOT NULL,
            title VARCHAR(255),
            url VARCHAR(1000) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS learning_flowcharts (
            id VARCHAR(36) PRIMARY KEY,
            topic_id VARCHAR(36) NOT NULL,
            nodes LONGTEXT,
            edges LONGTEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY unique_topic (topic_id)
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS learning_checklist_items (
            id VARCHAR(36) PRIMARY KEY,
            subtopic_id VARCHAR(36) NOT NULL,
            name VARCHAR(255) NOT NULL,
            done TINYINT(1) NOT NULL DEFAULT 0,
            position INT DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (subtopic_id) REFERENCES learning_subtopics(id) on DELETE CASCADE
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS learning_subtopic_topics (
            subtopic_id VARCHAR(36) NOT NULL,
            topic_id VARCHAR(36) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (subtopic_id, topic_id),
            FOREIGN KEY (subtopic_id) REFERENCES learning_subtopics(id) ON DELETE CASCADE,
            FOREIGN KEY (topic_id) REFERENCES learning_topics(id) ON DELETE CASCADE
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS journal_entries (
            id VARCHAR(36) PRIMARY KEY,
            date DATE NOT NULL,
            title VARCHAR(255),
            category VARCHAR(100),
            content LONGTEXT,
            tags TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS scratch_notes (
            id VARCHAR(36) PRIMARY KEY,
            title VARCHAR(255) NOT NULL DEFAULT 'Untitled',
            content LONGTEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `);
  await conn.execute(`
        CREATE TABLE IF NOT EXISTS flowchart_canvases (
            id VARCHAR(36) PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            nodes LONGTEXT,
            edges LONGTEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY unique_name (name)
        )
    `);
  for (const column of ["start_date", "end_date"]) {
    try {
      await conn.execute(`ALTER TABLE tasks ADD COLUMN ${column} DATE`);
    } catch {
    }
  }
  try {
    await conn.execute("ALTER TABLE learning_subtopics MODIFY COLUMN status ENUM('not_started','prioritized','in_progress','on_hold','completed') NOT NULL DEFAULT 'not_started'");
  } catch {
  }
  try {
    await conn.execute("ALTER TABLE features MODIFY COLUMN status ENUM('backlog','in_progress','on_hold','completed','cancelled') NOT NULL DEFAULT 'backlog'");
  } catch {
  }
  try {
    await conn.execute("ALTER TABLE tasks MODIFY COLUMN status ENUM('backlog','prioritized','in_progress','on_hold','completed','cancelled') NOT NULL DEFAULT 'backlog'");
  } catch {
  }
  try {
    await conn.execute("ALTER TABLE subtasks MODIFY COLUMN status ENUM('backlog','in_progress','on_hold','completed','cancelled') NOT NULL DEFAULT 'backlog'");
  } catch {
  }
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
    const connection2 = getConnection();
    const [rows] = await connection2.execute(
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
            JOIN (
                SELECT subtopic_id, MIN(topic_id) AS topic_id
                FROM learning_subtopic_topics
                GROUP BY subtopic_id
            ) other ON other.subtopic_id = s.id
            SET s.topic_id = other.topic_id
            WHERE s.topic_id = ?
        `, [id]);
    await conn.execute(`
            DELETE x FROM learning_subtopic_topics x
            JOIN learning_subtopics s ON s.id = x.subtopic_id AND s.topic_id = x.topic_id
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
      "INSERT IGNORE INTO learning_subtopic_topics (subtopic_id, topic_id) VALUES (?, ?)",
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
      "INSERT INTO journal_entries (id, date, content, tags, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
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
      "SELECT id, date, title, category, tags FROM journal_entries WHERE title LIKE ? OR content LIKE ? ORDER BY date DESC LIMIT 30",
      [like, like]
    );
    return rows.map(parseEntry);
  });
}
let mainWindow = null;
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
  electron.ipcMain.handle("config:get", async () => {
    const config = loadConfig();
    const connected = isConnected();
    return { config, connected };
  });
  electron.ipcMain.handle("config:test", async (_, config) => {
    try {
      const mysql2 = await import("mysql2/promise");
      const conn = await mysql2.createConnection({
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password,
        database: config.database,
        connectTimeout: 5e3,
        dateStrings: true
      });
      await conn.end();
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
electron.app.whenReady().then(async () => {
  registerHandlers();
  createWindow();
  const config = loadConfig();
  if (config) {
    try {
      await connect(config);
      await initSchema();
    } catch {
    }
  }
  electron.app.on("activate", () => {
    if (electron.BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") electron.app.quit();
});
