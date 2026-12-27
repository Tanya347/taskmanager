import { create } from 'zustand'
import { format } from 'date-fns'
import type {
  Feature,
  Task,
  TaskViewMode,
  ViewMode,
  DBConfig,
  LearningSubtopic,
} from '../types'

export type AppView =
  | 'today'
  | 'projects'
  | 'all-tasks'
  | 'project-detail'
  | 'learning'
  | 'learning-field'
  | 'journal'
  | 'goals'
  | 'notes'
  | 'settings'

export type AllTasksViewMode =
  | 'kanban'
  | 'list'
  | 'calendar'
  | 'by-project'
  | 'flow'

interface AppState {
  // Connection
  dbConnected: boolean
  dbChecked: boolean
  dbError: string | null

  // Navigation
  view: AppView
  selectedProjectId: string | null
  projectView: ViewMode
  taskView: TaskViewMode
  allTasksView: AllTasksViewMode

  // Type filter for projects page (null = all)
  projectTypeFilter: string | null

  // Task drawer
  drawerTaskId: string | null

  // Data
  features: Feature[]
  tasks: Task[]
  loadingFeatures: boolean
  loadingTasks: boolean

  // Learning
  selectedFieldId: string | null
  studyingSubtopics: LearningSubtopic[]
  recentFields: { id: string; name: string }[]

  loadStudyingSubtopics: () => Promise<void>
  addRecentField: (field: { id: string; name: string }) => void

  // Actions: connection
  checkDB: () => Promise<void>
  setDBConnected: (connected: boolean, error?: string) => void

  // Actions: navigation
  navigate: (view: AppView, id?: string) => void
  setProjectView: (v: ViewMode) => void
  setTaskView: (v: TaskViewMode) => void
  setAllTasksView: (v: AllTasksViewMode) => void
  setProjectTypeFilter: (t: string | null) => void
  openDrawer: (taskId: string) => void
  closeDrawer: () => void

  // Actions: features/projects
  loadFeatures: () => Promise<void>
  createFeature: (data: Partial<Feature>) => Promise<Feature>
  updateFeature: (
    id: string,
    data: Partial<Feature>
  ) => Promise<void>
  deleteFeature: (id: string) => Promise<void>
  deleteFeatures: (ids: string[]) => Promise<void>

  // Actions: tasks
  loadTasks: (featureId?: string) => Promise<void>
  createTask: (data: Partial<Task>) => Promise<Task>
  updateTask: (
    id: string,
    data: Partial<Task>
  ) => Promise<Partial<Task>>
  deleteTask: (id: string) => Promise<void>
  deleteTasks: (ids: string[]) => Promise<void>
  moveTask: (
    taskId: string,
    newStatus: string
  ) => Promise<void>
  patchTaskLocal: (
    id: string,
    data: Partial<Task>
  ) => void
}

export const useStore = create<AppState>((set, get) => ({
  dbConnected: false,
  dbChecked: false,
  dbError: null,

  view: 'today',
  selectedProjectId: null,
  projectView: 'gallery',
  taskView: 'kanban',
  allTasksView: 'kanban',
  projectTypeFilter: null,
  drawerTaskId: null,

  features: [],
  tasks: [],
  loadingFeatures: false,
  selectedFieldId: null,
  studyingSubtopics: [],
  recentFields: [],
  loadingTasks: false,

  checkDB: async () => {
    const result = await window.api.config.get()

    set({
      dbConnected: result.connected,
      dbChecked: true,
    })

    if (result.connected) {
      get().loadFeatures()
      get().loadStudyingSubtopics()
    }
  },

  setDBConnected: (connected, error) => {
    set({
      dbConnected: connected,
      dbChecked: true,
      dbError: error ?? null,
    })

    if (connected) {
      get().loadFeatures()
      get().loadStudyingSubtopics()
    }
  },

  navigate: (view, id) => {
    set({
      view,
      selectedProjectId:
        view === 'project-detail'
          ? (id ?? null)
          : get().selectedProjectId,
      selectedFieldId:
        view === 'learning-field'
          ? (id ?? null)
          : get().selectedFieldId,
      drawerTaskId: null,
    })

    if (view === 'project-detail' && id) {
      get().loadTasks(id)
    } else if (
      view === 'all-tasks' ||
      view === 'today'
    ) {
      get().loadTasks()
      get().loadStudyingSubtopics()
    }
  },

  addRecentField: (field) => {
    set((s) => ({
      recentFields: [
        field,
        ...s.recentFields.filter(
          (f) => f.id !== field.id
        ),
      ].slice(0, 5),
    }))
  },

  loadStudyingSubtopics: async () => {
    try {
      const subtopics =
        await window.api.learning.subtopics.inProgress()

      set({
        studyingSubtopics: subtopics,
      })
    } catch {}
  },

  setProjectView: (v) =>
    set({ projectView: v }),

  setTaskView: (v) =>
    set({ taskView: v }),

  setAllTasksView: (v) =>
    set({ allTasksView: v }),

  setProjectTypeFilter: (t) =>
    set({ projectTypeFilter: t }),

  openDrawer: (taskId) =>
    set({ drawerTaskId: taskId }),

  closeDrawer: () =>
    set({ drawerTaskId: null }),

  loadFeatures: async () => {
    set({ loadingFeatures: true })

    try {
      const features =
        await window.api.features.list()

      set({ features })
    } finally {
      set({ loadingFeatures: false })
    }
  },

  createFeature: async (data) => {
  const today = format(new Date(), 'yyyy-MM-dd')
  const enriched = { ...data }
  if (data.status === 'in_progress') enriched.start_date ||= today
  if (data.status === 'completed' || data.status === 'cancelled') enriched.due_date ||= today

  const feature = await window.api.features.create(enriched)
  set(s => ({ features: [feature, ...s.features] }))
  return feature
},

updateFeature: async (id, data) => {
  const current = get().features.find(f => f.id === id)
  const today = format(new Date(), 'yyyy-MM-dd')
  const enriched = { ...data }

  // Implicit date tracking: assign start_date on first move to in_progress
  if (
    data.status === 'in_progress' &&
    current &&
    !current.start_date &&
    !enriched.start_date
  ) {
    enriched.start_date = today
  }

  // Implicit date tracking: assign end_date (due_date) on completion/cancellation
  if (
    (data.status === 'completed' || data.status === 'cancelled') &&
    current &&
    !current.due_date &&
    !enriched.due_date
  ) {
    enriched.due_date = today
  }

  // Moved back to backlog / on hold: clear start_date, unless a new one was entered in the same edit.
  // due_date is kept because it is a deadline the user may have typed in.
  if (
    current &&
    (data.status === 'backlog' || data.status === 'on_hold') &&
    data.status !== current.status &&
    (!data.start_date || data.start_date === current.start_date)
  ) {
    enriched.start_date = undefined
  }

  await window.api.features.update(id, enriched)

  set(s => ({
    features: s.features.map(f =>
      f.id === id ? { ...f, ...enriched } : f
    )
  }))
},

deleteFeature: async (id) => {
  await window.api.features.delete(id)
  set(s => ({
    features: s.features.filter(f => f.id !== id)
  }))
},

deleteFeatures: async (ids) => {
  await window.api.features.deleteMany(ids)
  set(s => ({
    features: s.features.filter(f => !ids.includes(f.id))
  }))
},

loadTasks: async (featureId) => {
  set({ loadingTasks: true })

  try {
    const tasks = await window.api.tasks.list(featureId)
    set({ tasks })
  } finally {
    set({ loadingTasks: false })
  }
},

createTask: async (data) => {
  const task = await window.api.tasks.create(data)
  set(s => ({
    tasks: [...s.tasks, task]
  }))
  return task
},

updateTask: async (id, data) => {
  const dates = await window.api.tasks.update(id, data)
  const applied = { ...data, ...dates }

  set(s => ({
    tasks: s.tasks.map(t =>
      t.id === id ? { ...t, ...applied } : t
    )
  }))
  return applied
},

deleteTask: async (id) => {
  await window.api.tasks.delete(id)

  set(s => ({
    tasks: s.tasks.filter(t => t.id !== id)
  }))
},

deleteTasks: async (ids) => {
  await window.api.tasks.deleteMany(ids)

  set(s => ({
    tasks: s.tasks.filter(t => !ids.includes(t.id))
  }))
},

moveTask: async (taskId, newStatus) => {
  const dates = await window.api.tasks.updateStatus(taskId, newStatus as Task['status'])
  // The board hides completed tasks by updated_at, so keep it current ('YYYY-MM-DD HH:MM:SS', UTC)
  const updated_at = new Date().toISOString().slice(0, 19).replace('T', ' ')

  set(s => ({
    tasks: s.tasks.map(t =>
      t.id === taskId
        ? { ...t, status: newStatus as Task['status'], ...dates, updated_at }
        : t
    )
  }))
},

// Local-only patch: no API call, just updates React state (e.g. for subtask count changes)
patchTaskLocal: (id, data) => {
  set(s => ({
    tasks: s.tasks.map(t =>
      t.id === id
        ? { ...t, ...data }
        : t
    )
  }))
},
}))