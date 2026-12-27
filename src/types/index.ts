export type Status = 'backlog' | 'prioritized' | 'in_progress' | 'completed' | 'on_hold' | 'cancelled'
export type Priority = 'low' | 'medium' | 'high' | 'urgent'
export type Category = 'learning' | 'side_project' | 'other' | 'chore'
export type EntityType = 'feature' | 'task' | 'subtask'
// Date changes the backend made alongside a status change
export type StatusDates = { start_date?: string; end_date?: string }
export type FieldType = 'text' | 'date' | 'number' | 'single_select' | 'multi_select'
export type ViewMode = 'gallery' | 'list' | 'kanban' | 'timeline'
export type TaskViewMode = 'kanban' | 'list' | 'calendar'

export interface Feature {
    id:  string
    name: string
    description?: string
    status: Status
    priority: Priority
    category: Category
    created_at: string
    updated_at: string
    start_date?: string
    due_date?: string
    color?: string
    icon?: string
    task_count?: number
    completed_task_count?: number
}

export interface Task {
    id: string
    feature_id?: string
    name: string
    description?: string
    status: Status
    priority: Priority
    type: string
    due_date?: string
    start_date?: string
    end_date?: string
    position: number
    created_at: string
    updated_at: string
    subtask_count?: number
    completed_subtask_count?: number
}

export interface Subtask {
    id: string
    task_id: string
    name: string
    description?: string
    status: Status
    due_date?: string
    position: number
    created_at: string
    updated_at: string
}

export interface Note {
    id: string
    entity_type: EntityType
    entity_id: string
    content: string
    created_at: string
    updated_at: string
}

export interface Attachment {
    id: string
    entity_type: EntityType
    entity_id: string
    file_name: string
    file_path: string
    file_type?: string
    file_size?: number
    created_at: string
    updated_at: string
}

export interface Link {
    id: string
    entity_type: EntityType
    entity_id: string
    title?: string
    url: string
    created_at: string
}

export interface PropertyDefinition {
    id: string
    entity_type: EntityType
    name: string
    field_type: FieldType
    options?: string[]
    position: number
    updated_at: string
}

export interface PropertyValue {
    id: string
    definition_id: string
    entity_id: string
    value: string
    created_at: string
    updated_at: string
}

export interface DBConfig {
    url: string
    ca?: string
}

// All statuses (tasks)
export const STATUSES: {value: Status, label: string}[] = [
    { value: 'backlog', label: 'Backlog' },
    { value: 'prioritized', label: 'Prioritized' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' },
    { value: 'on_hold', label: 'On Hold' },
    { value: 'cancelled', label: 'Cancelled' }
]

// Feature statuses only (no task-specific ones)
export const FEATURE_STATUSES: { value: Status, label: string}[] = [
    {value: 'backlog', label: 'Backlog'},
    {value: 'in_progress', label: 'In Progress'},
    {value: 'completed', label: 'Completed'},
    {value: 'on_hold', label: 'On Hold'},
    {value: 'cancelled', label: 'Cancelled'}
]

export const PRIORITIES: {value: Priority, label: string}[] = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'urgent', label: 'Urgent' }
]

export const CATEGORIES: {value: Category, label: string}[] = [
    { value: 'learning', label: 'Learning' },
    { value: 'side_project', label: 'Side Project' },
    { value: 'other', label: 'Other' },
    { value: 'chore', label: 'Chore' }
]

export const TASK_TYPES = ['feature', 'bug', 'chore', 'research', 'design', 'docs', 'other', 'learning']

// Learning

export type LearningStatus = 'not_started' | 'prioritized' | 'in_progress' | 'on_hold' | 'completed'

export const LEARNING_STATUSES: {value: LearningStatus, label: string}[] = [
    { value: 'not_started', label: 'Not Started' },
    { value: 'prioritized', label: 'Prioritized' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'on_hold', label: 'On Hold' },
    { value: 'completed', label: 'Completed' }
]

export interface LearningField {
    id: string
    name: string
    description?: string
    color?: string
    topic_count?: number
    in_progress_count?: number
    subtopic_count?: number
    completed_subtopic_count?: number
    created_at: string
    updated_at: string
}

export interface LearningTopic {
    id: string
    field_id: string
    name: string
    description?: string
    status: LearningStatus
    position: number
    created_at: string
    updated_at: string
    subtopic_count?: number
    completed_subtopic_count?: number
}

export interface LearningSubtopic {
    id: string
    topic_id: string
    extra_topic_ids?: string[] // other topics it also belongs to
    name: string
    description?: string
    status: LearningStatus
    position: number
    created_at: string
    updated_at: string
    topic_name?: string
    start_date?: string
    end_date?: string
    field_id?: string
    field_name?: string
}

// Journal

export interface JournalEntry {
    id: string
    date: string
    title?: string
    color?: string
    content: string
    tags?: string[]
    created_at: string
    updated_at: string
}

export interface JournalDateGroup {
    date: string
    count: number
}

// Goals

export type GoalItemType = 'task' | 'project' | 'topic'
export type GoalLink = { type: GoalItemType, id: string }

export interface GoalItem {
    item_type: GoalItemType
    item_id: string
    name: string
    done: boolean
    parts: number       // subtasks, project tasks or subtopics
    parts_done: number
}

export interface Goal {
    id: string
    name: string
    reward: string
    reward_url?: string | null
    claimed_at?: string | null
    items: GoalItem[]
}

export interface GoalOption extends GoalLink {
    name: string
    context?: string | null   // project or learning field
    closed: boolean           // completed or cancelled
}

export interface GoalInput {
    id?: string
    name: string
    reward: string
    reward_url?: string
    items: GoalLink[]
}

export interface Reward {
    id: string
    name: string
    done: boolean
}
