-- Postgres schema. Runs on every start, so every statement must be safe to repeat.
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
