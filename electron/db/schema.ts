import { getConnection } from "./connection";

export async function initSchema(): Promise<void> {
    const conn = getConnection()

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
    `)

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
    `)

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
    `)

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
    `)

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
    `)

    await conn.execute(`
        CREATE TABLE IF NOT EXISTS links (
            id VARCHAR(36) PRIMARY KEY,
            entity_type ENUM('feature', 'task', 'subtask') NOT NULL,
            entity_id VARCHAR(36) NOT NULL,
            title VARCHAR(255),
            url VARCHAR(1000) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `)
    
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
    `)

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
    `)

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
    `)

    try { await conn.execute('ALTER TABLE journal_entries ADD COLUMN color VARCHAR(30) AFTER category')} catch { /* already exists */}

    // LEARNING

    try { await conn.execute('RENAME TABLE fields TO learning_fields')} catch { /* ignore */ }

    await conn.execute(`
        CREATE TABLE IF NOT EXISTS learning_fields (
            id VARCHAR(36) PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            color VARCHAR(7),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `)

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
    `)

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
    `)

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
    `)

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
    `)

    await conn.execute(`
        CREATE TABLE IF NOT EXISTS learning_links (
            id VARCHAR(36) PRIMARY KEY,
            entity_type ENUM('field', 'topic', 'subtopic') NOT NULL,
            entity_id VARCHAR(36) NOT NULL,
            title VARCHAR(255),
            url VARCHAR(1000) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `)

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
    `)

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
    `)

    // Additional topics a subtopic belongs to (its main parent stays in learning_subtopics.topic_id)
    await conn.execute(`
        CREATE TABLE IF NOT EXISTS learning_subtopic_topics (
            subtopic_id VARCHAR(36) NOT NULL,
            topic_id VARCHAR(36) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (subtopic_id, topic_id),
            FOREIGN KEY (subtopic_id) REFERENCES learning_subtopics(id) ON DELETE CASCADE,
            FOREIGN KEY (topic_id) REFERENCES learning_topics(id) ON DELETE CASCADE
        )
    `)

    // JOURNAL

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
    `)

    // Scratch notes: standalone note-taking pages
    await conn.execute(`
        CREATE TABLE IF NOT EXISTS scratch_notes (
            id VARCHAR(36) PRIMARY KEY,
            title VARCHAR(255) NOT NULL DEFAULT 'Untitled',
            content LONGTEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `)

    // Named flowchart canvases (e.g. 'all-tasks')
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
    `)

    // Start / end dates, assigned automatically on status changes (see status-dates.ts)
    for(const column of ['start_date', 'end_date']) {
        try { await conn.execute(`ALTER TABLE tasks ADD COLUMN ${column} DATE`) } catch { /* already exists */ }
    }

    try { await conn.execute("ALTER TABLE learning_subtopics MODIFY COLUMN status ENUM('not_started','prioritized','in_progress','on_hold','completed') NOT NULL DEFAULT 'not_started'") } catch { /* already exists or failed */ }
    try { await conn.execute("ALTER TABLE features MODIFY COLUMN status ENUM('backlog','in_progress','on_hold','completed','cancelled') NOT NULL DEFAULT 'backlog'") } catch { /* already exists or failed */ }
    try { await conn.execute("ALTER TABLE tasks MODIFY COLUMN status ENUM('backlog','prioritized','in_progress','on_hold','completed','cancelled') NOT NULL DEFAULT 'backlog'") } catch { /* already exists or failed */ }
    try { await conn.execute("ALTER TABLE subtasks MODIFY COLUMN status ENUM('backlog','in_progress','on_hold','completed','cancelled') NOT NULL DEFAULT 'backlog'") } catch { /* already exists or failed */ }
}