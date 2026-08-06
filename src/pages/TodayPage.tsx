import { useEffect, useMemo, useRef, useState } from 'react'
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  useDraggable,
} from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'

import {
  CalendarDays,
  AlertTriangle,
  ArrowUp,
  RefreshCw,
  CheckCircle2,
  Circle,
  Plus,
  CheckSquare,
  SlidersHorizontal,
  Tag,
} from 'lucide-react'

import { format, parseISO } from 'date-fns'

import { useStore } from '../store'
import type { Task, Feature, Priority, Status } from '../types'
import { PRIORITIES } from '../types'

import { StatusBadge } from '../components/common/StatusBadge'
import { PriorityBadge } from '../components/common/PriorityBadge'
import { TaskModal } from '../components/tasks/TaskModal'
import { SubtopicDrawer } from '../components/learning/SubtopicDrawer'
import type { LearningSubtopic } from '../types'
import { LearningStatusBadge } from '../components/learning/LearningStatusBadge'
import { DailyScratchPad } from '../components/common/DailyScratchpad'

const ROLLOVER_KEY = 'mytasks_last_rollover'

const noStyle = {
  WebkitAppRegion: 'no-drag',
} as React.CSSProperties

type TodayView = 'priority' | 'status'

//
// Priority grouping
//

const priorityOrder: Priority[] = [
  'urgent',
  'high',
  'medium',
  'low',
]

const priorityConfig: Record<
  Priority,
  {
    label: string
    headerClass: string
    bgClass: string
    dotClass: string
  }
> = {
  urgent: {
    label: 'Urgent',
    headerClass: 'text-prio-urgent-fg border-prio-urgent-bg',
    bgClass: 'bg-prio-urgent-bg/40',
    dotClass: 'bg-prio-urgent-fg',
  },
  high: {
    label: 'High',
    headerClass: 'text-prio-high-fg border-prio-high-bg',
    bgClass: 'bg-prio-high-bg/40',
    dotClass: 'bg-prio-high-fg',
  },
  medium: {
    label: 'Medium',
    headerClass: 'text-prio-med-fg border-prio-med-bg',
    bgClass: 'bg-prio-med-bg/40',
    dotClass: 'bg-prio-med-fg',
  },
  low: {
    label: 'Low',
    headerClass: 'text-prio-low-fg border-prio-low-bg',
    bgClass: 'bg-prio-low-bg/40',
    dotClass: 'bg-prio-low-fg',
  },
}

//
// Status grouping
// Active statuses shown on today (active + completed at bottom)
//

const statusOrder: Status[] = [
  'in_progress',
  'backlog',
  'completed',
]

const statusConfig: Record<
  string,
  {
    label: string
    headerClass: string
    bgClass: string
    dotClass: string
  }
> = {
  in_progress: {
    label: 'In Progress',
    headerClass: 'text-inprogress-fg border-inprogress-border',
    bgClass: 'bg-inprogress-bg/40',
    dotClass: 'bg-inprogress-fg',
  },
  pr_raised: {
    label: 'PR Raised',
    headerClass: 'text-praised-fg border-praised-border',
    bgClass: 'bg-praised-bg/40',
    dotClass: 'bg-praised-fg',
  },
  testing: {
    label: 'Testing',
    headerClass: 'text-testing-fg border-testing-border',
    bgClass: 'bg-testing-bg/40',
    dotClass: 'bg-testing-fg',
  },
  backlog: {
    label: 'Backlog',
    headerClass: 'text-backlog-fg border-backlog-border',
    bgClass: 'bg-backlog-bg/40',
    dotClass: 'bg-backlog-fg',
  },
  completed: {
    label: 'Done',
    headerClass: 'text-completed-fg border-completed-border',
    bgClass: 'bg-completed-bg/40',
    dotClass: 'bg-completed-fg',
  },
}

export function TodayPage() {
  const {
    tasks,
    features,
    loadTasks,
    loadingTasks,
    openDrawer,
    moveTask,
    updateTask,
    moveTaskToToday,
    rolloverOverdueToToday,
    studyingSubtopics,
    loadStudyingSubtopics,
  } = useStore()

  const [studyDrawer, setStudyDrawer] =
    useState<LearningSubtopic | null>(null)

  const [newTaskOpen, setNewTaskOpen] = useState(false)

  const [todayView, setTodayView] =
    useState<TodayView>('priority')

  const [collapsed, setCollapsed] =
    useState<Set<string>>(new Set(['completed']))

  const [activeTask, setActiveTask] =
    useState<Task | null>(null)

  const rolloverChecked = useRef(false)

  useEffect(() => {
    loadTasks()
  }, [])

  //
  // Auto-rollover:
  // once per day move overdue tasks to today
  //

  useEffect(() => {
    if (loadingTasks || rolloverChecked.current) return

    rolloverChecked.current = true

    const today = new Date()
      .toISOString()
      .split('T')[0]

    if (localStorage.getItem(ROLLOVER_KEY) === today)
      return

    const overdueIds = tasks
      .filter(
        (t) =>
          t.due_date &&
          t.due_date < today &&
          t.status !== 'completed' &&
          t.status !== 'cancelled'
      )
      .map((t) => t.id)

    if (overdueIds.length > 0) {
      rolloverOverdueToToday(overdueIds)
    }

    localStorage.setItem(ROLLOVER_KEY, today)
  }, [loadingTasks])

  const todayStr = new Date()
    .toISOString()
    .split('T')[0]

  const projectMap = useMemo(
    () =>
      Object.fromEntries(
        features.map((f) => [f.id, f])
      ),
    [features]
  )

  //
  // Today's tasks
  //

  const todayTasks = useMemo(
    () =>
      tasks.filter((t) =>
        t.due_date?.startsWith(todayStr)
      ),
    [tasks, todayStr]
  )

  //
  // Overdue
  //

  const overdueTasks = useMemo(
    () =>
      tasks
        .filter((t) => {
          if (
            !t.due_date ||
            t.status === 'completed' ||
            t.status === 'cancelled'
          )
            return false

          return t.due_date < todayStr
        })
        .sort((a, b) =>
          (a.due_date ?? '') < (b.due_date ?? '')
            ? -1
            : 1
        ),
    [tasks, todayStr]
  )

  const completedToday =
    todayTasks.filter(
      (t) => t.status === 'completed'
    ).length

  const pendingToday =
    todayTasks.filter(
      (t) =>
        t.status !== 'completed' &&
        t.status !== 'cancelled'
    ).length

  const toggleCollapse = (key: string) =>
    setCollapsed((prev) => {
      const s = new Set(prev)
      s.has(key) ? s.delete(key) : s.add(key)
      return s
    })

  //
  // Drag & Drop
  //

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    })
  )

  const handleDragStart = (
    e: DragStartEvent
  ) => {
    const task = tasks.find(
      (t) => t.id === e.active.id
    )

    if (task) setActiveTask(task)
  }

  const handleDragEnd = async (
    e: DragEndEvent
  ) => {
    setActiveTask(null)

    const { active, over } = e

    if (!over) return

    const taskId = active.id as string

    const task = tasks.find(
      (t) => t.id === taskId
    )

    if (!task) return

    if (todayView === 'priority') {
        const targetPriority = over.id as Priority

        if (
            priorityOrder.includes(targetPriority) &&
            targetPriority !== task.priority
        ) {
            await updateTask(taskId, {
            priority: targetPriority,
            })
        }
        } else {
        const targetStatus = over.id as Status

        if (
            statusOrder.includes(targetStatus) &&
            targetStatus !== task.status
        ) {
            await moveTask(taskId, targetStatus)
        }
    }
  }

  return (
  <div className="flex-1 flex flex-col h-full overflow-hidden">
    {/* Header */}
    <div
      className="px-6 py-4 border-b border-border-light bg-surface"
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
    >
      <div
        className="flex items-start justify-between"
        style={noStyle}
      >
        <div>
          <h1 className="font-semibold text-text-base text-base">
            {format(new Date(), 'EEEE, MMMM d')}
          </h1>

          <p className="text-xs text-text-muted mt-0.5">
            {pendingToday === 0 && todayTasks.length === 0
              ? 'Nothing scheduled for today'
              : pendingToday === 0
              ? `All ${completedToday} tasks done ✓`
              : `${pendingToday} remaining · ${completedToday} done`}

            {overdueTasks.length > 0 && (
              <span className="text-cancelled-fg ml-2">
                {overdueTasks.length} overdue
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {loadingTasks && (
            <RefreshCw className="w-4 h-4 text-text-muted animate-spin" />
          )}

          {/* View toggle */}
          <div className="flex items-center gap-0.5 bg-canvas rounded-lg p-0.5 border border-border-light">
            <button
              onClick={() => setTodayView('priority')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium transition-all ${
                todayView === 'priority'
                  ? 'bg-surface shadow-soft text-accent'
                  : 'text-text-muted hover:text-text-base'
              }`}
              title="Group by priority"
            >
              <SlidersHorizontal className="w-3 h-3" />
              Priority
            </button>

            <button
              onClick={() => setTodayView('status')}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium transition-all ${
                todayView === 'status'
                  ? 'bg-surface shadow-soft text-accent'
                  : 'text-text-muted hover:text-text-base'
              }`}
              title="Group by status"
            >
              <Tag className="w-3 h-3" />
              Status
            </button>
          </div>

          <button
            className="btn-primary flex items-center gap-1.5 text-xs"
            onClick={() => setNewTaskOpen(true)}
          >
            <Plus className="w-3.5 h-3.5" />
            New Task
          </button>
        </div>
      </div>

      {/* Progress bar */}
      {todayTasks.length > 0 && (
        <div
          className="flex items-center gap-2 mt-3"
          style={noStyle}
        >
          <div className="flex-1 h-1.5 bg-border-base rounded-full overflow-hidden">
            <div
              className="h-full bg-completed-fg rounded-full transition-all duration-500"
              style={{
                width: `${(completedToday / todayTasks.length) * 100}%`,
              }}
            />
          </div>

          <span className="text-xs text-text-muted w-10 text-right">
            {Math.round(
              (completedToday / todayTasks.length) * 100
            )}
            %
          </span>
        </div>
      )}
    </div>

    {/* Scrollable content */}
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-2xl mx-auto px-6 py-5 space-y-8">
        {/* Today - grouped by priority with DnD */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <CalendarDays className="w-4 h-4 text-inprogress-fg" />

            <h2 className="font-semibold text-sm text-text-base">
              Today
            </h2>

            {todayTasks.length > 0 && (
              <span className="tag bg-inprogress-bg text-inprogress-fg">
                {todayTasks.length}
              </span>
            )}
          </div>

          {todayTasks.length === 0 ? (
            <div className="flex items-center gap-3 py-6 px-4 bg-canvas rounded-xl border border-border-light text-text-muted text-sm">
              <span className="text-2xl">☀️</span>

              <div>
                <p className="font-medium text-text-secondary">
                  No tasks due today
                </p>

                <p className="text-xs mt-0.5">
                  Add a task or move overdue ones up with "↑ Today"
                </p>
              </div>
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            >
              <div className="space-y-3">
                {todayView === 'priority'
                  ? priorityOrder.map((priority) => {
                      const group = todayTasks.filter(
                        (t) => t.priority === priority
                      )

                      if (group.length === 0) return null

                      return (
                        <PriorityBucket
                          key={priority}
                          priority={priority}
                          tasks={group}
                          collapsed={collapsed.has(priority)}
                          onToggle={() =>
                            toggleCollapse(priority)
                          }
                          projectMap={projectMap}
                          onOpen={openDrawer}
                          onToggleComplete={(task) => {
                            const next =
                              task.status === 'completed'
                                ? 'in_progress'
                                : 'completed'

                            moveTask(task.id, next)
                          }}
                        />
                      )
                    })
                  : statusOrder.map((status) => {
                      const group = todayTasks.filter(
                        (t) => t.status === status
                      )

                      if (group.length === 0) return null

                      return (
                        <StatusBucket
                          key={status}
                          status={status}
                          tasks={group}
                          collapsed={collapsed.has(status)}
                          onToggle={() =>
                            toggleCollapse(status)
                          }
                          projectMap={projectMap}
                          onOpen={openDrawer}
                          onToggleComplete={(task) => {
                            const next =
                              task.status === 'completed'
                                ? 'in_progress'
                                : 'completed'

                            moveTask(task.id, next)
                          }}
                        />
                      )
                    })}
              </div>

              <DragOverlay>
                {activeTask && (
                    <div className="bg-surface rounded-xl px-4 py-3 shadow-card border border-border-light opacity-90 text-sm font-medium text-text-base">
                        {activeTask.name}
                    </div>
                )}
              </DragOverlay>
            </DndContext>
          )}
        </section>

        {/* — CURRENTLY STUDYING — */}
        {studyingSubtopics.length > 0 && (
        <section>
            <div className="flex items-center gap-2 mb-3">
                <span className="text-base">📚</span>

                <h2 className="font-semibold text-sm text-text-base">
                    Currently Studying
                </h2>

                <span className="tag bg-learn-bg text-learn-fg border border-learn-fg/20">
                    {studyingSubtopics.length}
                </span>
            </div>

            <div className="card overflow-hidden divide-y divide-border-light">
            {studyingSubtopics.map(sub => (
                <button
                key={sub.id}
                className="
                    w-full
                    flex
                    items-center
                    gap-3
                    px-4
                    py-3
                    hover:bg-canvas
                    transition-colors
                    text-left
                "
                onClick={() => setStudyDrawer(sub)}
                >
                <div className="w-2 h-2 rounded-full bg-inprogress-fg flex-shrink-0" />

                <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-base truncate">
                    {sub.name}
                    </p>

                    <div className="flex items-center gap-1.5 mt-0.5">
                    {sub.field_name && (
                        <span
                        className="
                            text-xs
                            px-1.5
                            py-px
                            rounded-full
                            bg-learn-bg
                            text-learn-fg
                            border
                            border-learn-fg/20
                        "
                        >
                        {sub.field_name}
                        </span>
                    )}

                    {sub.topic_name && (
                        <span className="text-xs text-text-muted">
                        {sub.topic_name}
                        </span>
                    )}
                    </div>
                </div>

                <LearningStatusBadge
                    status={sub.status}
                    size="sm"
                />
                </button>
            ))}
            </div>
        </section>
        )}

        {/* — OVERDUE — */}
{overdueTasks.length > 0 && (
  <section>
    <div className="flex items-center gap-2 mb-3">
      <AlertTriangle className="w-4 h-4 text-cancelled-fg" />

      <h2 className="font-semibold text-sm text-text-base">
        Overdue
      </h2>

      <span className="tag bg-cancelled-bg text-cancelled-fg">
        {overdueTasks.length}
      </span>

      <p className="text-xs text-text-muted ml-auto">
        Hover to move to today
      </p>
    </div>

    <div className="card overflow-hidden divide-y divide-border-light">
      {overdueTasks.map(t => (
        <OverdueTaskRow
          key={t.id}
          task={t}
                project={
                    t.feature_id
                    ? projectMap[t.feature_id]
                    : undefined
                }
                todayStr={todayStr}
                onOpen={() => openDrawer(t.id)}
                onMoveToToday={() => moveTaskToToday(t.id)}
                />
            ))}
            </div>
        </section>
        )}

        {/* All clear */}
        {todayTasks.length === 0 &&
        overdueTasks.length === 0 &&
        !loadingTasks && (
            <div
            className="
                flex
                flex-col
                items-center
                justify-center
                py-12
                text-center
            "
            >
            <span className="text-5xl mb-4">🌟</span>

            <h3 className="font-medium text-text-base mb-1">
                All clear
            </h3>

            <p className="text-text-muted text-sm">
                No tasks due today and nothing overdue.
            </p>
            </div>
        )}

        <DailyScratchPad />
      </div>
    </div>

    <TaskModal
        open={newTaskOpen}
        onOpenChange={setNewTaskOpen}
        defaultDueDate={todayStr}
        />

        {studyDrawer && (
        <SubtopicDrawer
            subtopic={studyDrawer}
            onClose={() => setStudyDrawer(null)}
            onChange={data => {
            setStudyDrawer(prev =>
                prev
                ? {
                    ...prev,
                    ...data,
                    }
                : prev
            )

            loadStudyingSubtopics()
            }}
        />
        )}
  </div>
)
}

function StatusBucket({
  status,
  tasks,
  collapsed,
  onToggle,
  projectMap,
  onOpen,
  onToggleComplete,
}: {
  status: Status
  tasks: Task[]
  collapsed: boolean
  onToggle: () => void
  projectMap: Record<string, Feature>
  onOpen: (id: string) => void
  onToggleComplete: (task: Task) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status })
  const cfg = statusConfig[status]
  const done = tasks.filter(t => t.status === 'completed').length

  return (
    <div
      ref={setNodeRef}
      className={`rounded-2xl overflow-hidden transition-all ${cfg.bgClass} ${
        isOver ? 'ring-2 ring-accent' : ''
      }`}
    >
      <div
        className={`flex items-center gap-2 px-4 py-2.5 cursor-pointer border-b ${cfg.headerClass}`}
        onClick={onToggle}
      >
        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${cfg.dotClass}`} />
        <span className="font-medium text-sm flex-1">{cfg.label}</span>
        <span className="text-xs opacity-70">
          {tasks.length}
        </span>
        <span className="text-xs opacity-50">
          {collapsed ? '▶' : '▼'}
        </span>
      </div>

      {!collapsed && (
        <div className="divide-y divide-white/30">
          {tasks
            .sort((a, b) => {
              const order = {
                urgent: 0,
                high: 1,
                medium: 2,
                low: 3,
              }

              return (order[a.priority] ?? 2) - (order[b.priority] ?? 2)
            })
            .map(task => (
              <DraggableTodayTask
                key={task.id}
                task={task}
                project={
                  task.feature_id
                    ? projectMap[task.feature_id]
                    : undefined
                }
                onOpen={() => onOpen(task.id)}
                onToggleComplete={() => onToggleComplete(task)}
              />
            ))}
        </div>
      )}
    </div>
  )
}

function PriorityBucket({
  priority,
  tasks,
  collapsed,
  onToggle,
  projectMap,
  onOpen,
  onToggleComplete,
}: {
  priority: Priority
  tasks: Task[]
  collapsed: boolean
  onToggle: () => void
  projectMap: Record<string, Feature>
  onOpen: (id: string) => void
  onToggleComplete: (task: Task) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: priority })
  const cfg = priorityConfig[priority]
  const done = tasks.filter(t => t.status === 'completed').length

  return (
    <div
      ref={setNodeRef}
      className={`rounded-2xl overflow-hidden transition-all ${cfg.bgClass} ${
        isOver ? 'ring-2 ring-accent' : ''
      }`}
    >
      {/* Bucket header */}
      <div
        className={`flex items-center gap-2 px-4 py-2.5 cursor-pointer border-b ${cfg.headerClass}`}
        onClick={onToggle}
      >
        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${cfg.dotClass}`} />
        <span className="font-medium text-sm flex-1">
          {cfg.label}
        </span>
        <span className="text-xs opacity-70">
          {done}/{tasks.length}
        </span>
        <span className="text-xs opacity-50">
          {collapsed ? '▶' : '▼'}
        </span>
      </div>

      {/* Tasks */}
      {!collapsed && (
        <div className="divide-y divide-white/30">
          {tasks
            .sort((a, b) => {
              // in-progress first, completed last
              const order = {
                in_progress: 0,
                backlog: 1,
                completed: 2,
                cancelled: 3,
                on_hold: 4
              }

              return (order[a.status] ?? 2) - (order[b.status] ?? 2)
            })
            .map(task => (
              <DraggableTodayTask
                key={task.id}
                task={task}
                project={
                  task.feature_id
                    ? projectMap[task.feature_id]
                    : undefined
                }
                onOpen={() => onOpen(task.id)}
                onToggleComplete={() => onToggleComplete(task)}
              />
            ))}
        </div>
      )}
    </div>
  )
}

function DraggableTodayTask({
  task,
  project,
  onOpen,
  onToggleComplete,
}: {
  task: Task
  project: Feature | undefined
  onOpen: () => void
  onToggleComplete: () => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: task.id,
    data: { task },
  })

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.4 : 1,
  }

  const isDone = task.status === 'completed'
  const isCancelled = task.status === 'cancelled'

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 px-4 py-3 hover:bg-white/30 transition-colors group ${
        isDone || isCancelled ? 'opacity-50' : ''
      }`}
    >
      {/* Drag handle */}
      <div
        className="flex-shrink-0 cursor-grab text-text-muted opacity-0 group-hover:opacity-40 transition-opacity touch-none"
        {...attributes}
        {...listeners}
      >
        <svg
          width="12"
          height="16"
          viewBox="0 0 12 16"
          fill="currentColor"
        >
          <circle cx="4" cy="4" r="1.5" />
          <circle cx="8" cy="4" r="1.5" />
          <circle cx="4" cy="8" r="1.5" />
          <circle cx="8" cy="8" r="1.5" />
          <circle cx="4" cy="12" r="1.5" />
          <circle cx="8" cy="12" r="1.5" />
        </svg>
      </div>

        {/* Checkbox */}
        <button
            className="flex-shrink-0 text-text-muted hover:text-completed-fg transition-colors"
            onClick={e => {
            e.stopPropagation()
            onToggleComplete()
            }}
            title={isDone ? 'Mark incomplete' : 'Mark complete'}
        >
            {isDone ? (
            <CheckCircle2 className="w-4 h-4 text-completed-fg" />
            ) : (
            <Circle className="w-4 h-4" />
            )}
        </button>

        {/* Content */}
      <div
        className="flex-1 min-w-0 cursor-pointer"
        onClick={onOpen}
      >
        <p
          className={`text-sm font-medium truncate ${
            isDone
              ? 'line-through text-text-muted'
              : 'text-text-base'
          }`}
        >
          {task.name}
        </p>

        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          {project && (
            <span className="text-xs text-text-muted truncate">
              {project.name}
            </span>
          )}

          {/* Subtask count */}
          {(task.subtask_count ?? 0) > 0 && (
            <span className="text-xs text-text-muted flex items-center gap-1">
              <CheckSquare className="w-3 h-3" />
              {task.completed_subtask_count ?? 0}/{task.subtask_count}
            </span>
          )}

          {task.due_date &&
            task.due_date !== new Date().toISOString().split('T')[0] && (
              <span className="text-xs text-text-muted">
                {format(parseISO(task.due_date), 'MMM d')}
              </span>
            )}
        </div>
      </div>

      {/* Status badge */}
      <StatusBadge
        status={task.status}
        size="sm"
      />
    </div>
  )
}

function OverdueTaskRow({
  task,
  project,
  todayStr,
  onOpen,
  onMoveToToday,
}: {
  task: Task
  project: Feature | undefined
  todayStr: string
  onOpen: () => void
  onMoveToToday: () => void
}) {
  const daysOverdue = useMemo(() => {
    if (!task.due_date) return 0

    const due = parseISO(task.due_date)
    const today = new Date()

    today.setHours(0, 0, 0, 0)
    due.setHours(0, 0, 0, 0)

    return Math.round(
      (today.getTime() - due.getTime()) / 86400000
    )
  }, [task.due_date])

  return (
    <>
      <div className="flex items-center gap-3 px-4 py-3 hover:bg-canvas transition-colors group">
        <div className="w-2 h-2 rounded-full bg-cancelled-fg flex-shrink-0" />

        <div
          className="flex-1 min-w-0 cursor-pointer"
          onClick={onOpen}
        >
          <p className="text-sm font-medium text-text-base truncate">
            {task.name}
          </p>

          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            {project && (
              <span className="text-xs text-text-muted">
                {project.name}
              </span>
            )}

            <span className="text-xs text-cancelled-fg font-medium">
              {daysOverdue === 1
                ? '1 day overdue'
                : `${daysOverdue} days overdue`}

              {task.due_date &&
                ` · was due ${format(
                  parseISO(task.due_date),
                  'MMM d'
                )}`}
            </span>

            {(task.subtask_count ?? 0) > 0 && (
              <span className="text-xs text-text-muted flex items-center gap-1">
                <CheckSquare className="w-3 h-3" />
                {task.completed_subtask_count ?? 0}/{task.subtask_count}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <PriorityBadge
            priority={task.priority}
            showLabel={false}
          />

          <StatusBadge
            status={task.status}
            size="sm"
          />
        </div>

        <button
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-inprogress-bg text-inprogress-fg text-xs font-medium hover:bg-opacity-80 transition-all opacity-0 group-hover:opacity-100"
          onClick={e => {
            e.stopPropagation()
            onMoveToToday()
          }}
          title="Move due date to today"
        >
            <ArrowUp className='w-3 h-3' />Today
        </button>
    </div>
    </>
)}

