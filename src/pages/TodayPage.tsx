import { useEffect, useMemo, useState } from 'react'

import {
  CalendarDays,
  Play,
  RefreshCw,
  Circle,
  Plus,
  CheckSquare,
  ListTodo,
} from 'lucide-react'

import { format, parseISO } from 'date-fns'

import { useStore } from '../store'
import type { Task, Feature, Priority } from '../types'

import { StatusBadge } from '../components/common/StatusBadge'
import { PriorityBadge } from '../components/common/PriorityBadge'
import { TaskModal } from '../components/tasks/TaskModal'
import { SubtopicDrawer } from '../components/learning/SubtopicDrawer'
import type { LearningSubtopic } from '../types'
import { LearningStatusBadge } from '../components/learning/LearningStatusBadge'
import { DailyScratchPad } from '../components/common/DailyScratchpad'

const noStyle = {
  WebkitAppRegion: 'no-drag',
} as React.CSSProperties

const PRIORITY_RANK: Record<Priority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
}

const byPriority = (a: Task, b: Task) =>
  PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]

export function TodayPage() {
  const {
    tasks,
    features,
    loadTasks,
    loadingTasks,
    openDrawer,
    moveTask,
    studyingSubtopics,
    loadStudyingSubtopics,
  } = useStore()

  const [studyDrawer, setStudyDrawer] =
    useState<LearningSubtopic | null>(null)

  const [newTaskOpen, setNewTaskOpen] = useState(false)

  // Also refresh when the window regains focus, to pick up changes made on the phone
  useEffect(() => {
    const load = () => {
      loadTasks()
      loadStudyingSubtopics()
    }
    load()
    window.addEventListener('focus', load)
    return () => window.removeEventListener('focus', load)
  }, [])

  const todayStr = format(new Date(), 'yyyy-MM-dd')

  const projectMap = useMemo(
    () =>
      Object.fromEntries(
        features.map((f) => [f.id, f])
      ),
    [features]
  )

  const inProgress = tasks
    .filter((t) => t.status === 'in_progress')
    .sort(byPriority)

  const prioritized = tasks
    .filter((t) => t.status === 'prioritized')
    .sort(byPriority)

  const completedToday = tasks.filter(
    (t) => t.status === 'completed' && t.end_date === todayStr
  ).length

  const total = inProgress.length + completedToday

  const renderList = (list: Task[], canStart: boolean) => (
    <div className="card overflow-hidden divide-y divide-border-light">
      {list.map((task) => (
        <TodayTaskRow
          key={task.id}
          task={task}
          project={
            task.feature_id
              ? projectMap[task.feature_id]
              : undefined
          }
          todayStr={todayStr}
          onOpen={() => openDrawer(task.id)}
          onComplete={() => moveTask(task.id, 'completed')}
          onStart={
            canStart
              ? () => moveTask(task.id, 'in_progress')
              : undefined
          }
        />
      ))}
    </div>
  )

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
            {inProgress.length} in progress · {prioritized.length} prioritized · {completedToday} done today
          </p>
        </div>

        <div className="flex items-center gap-2">
          {loadingTasks && (
            <RefreshCw className="w-4 h-4 text-text-muted animate-spin" />
          )}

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
      {total > 0 && (
        <div
          className="flex items-center gap-2 mt-3"
          style={noStyle}
        >
          <div className="flex-1 h-1.5 bg-border-base rounded-full overflow-hidden">
            <div
              className="h-full bg-completed-fg rounded-full transition-all duration-500"
              style={{ width: `${(completedToday / total) * 100}%` }}
            />
          </div>

          <span className="text-xs text-text-muted w-10 text-right">
            {Math.round((completedToday / total) * 100)}%
          </span>
        </div>
      )}
    </div>

    {/* Scrollable content */}
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-2xl mx-auto px-6 py-5 space-y-8">
        <section>
          <SectionHeader
            icon={<CalendarDays className="w-4 h-4 text-inprogress-fg" />}
            title="In Progress"
            count={inProgress.length}
            countClass="bg-inprogress-bg text-inprogress-fg"
          />

          {inProgress.length > 0 ? (
            renderList(inProgress, false)
          ) : (
            <p className="py-4 px-4 bg-canvas rounded-xl border border-border-light text-text-muted text-sm">
              Nothing in progress
            </p>
          )}
        </section>

        {prioritized.length > 0 && (
          <section>
            <SectionHeader
              icon={<ListTodo className="w-4 h-4 text-accent" />}
              title="Prioritized Backlog"
              count={prioritized.length}
              countClass="bg-accent-light text-accent"
            />
            {renderList(prioritized, true)}
          </section>
        )}

        {/* — CURRENTLY STUDYING — */}
        {studyingSubtopics.length > 0 && (
        <section>
            <div className="flex items-center gap-2 mb-3">
                <span className="text-base">📚</span>

                <h2 className="font-semibold text-sm text-text-base">
                    Learning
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
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${sub.status === 'prioritized' ? 'bg-accent' : 'bg-inprogress-fg'}`} />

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

        <DailyScratchPad />
      </div>
    </div>

    <TaskModal
        open={newTaskOpen}
        onOpenChange={setNewTaskOpen}
        defaultStatus="in_progress"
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

function SectionHeader({
  icon,
  title,
  count,
  countClass,
}: {
  icon: React.ReactNode
  title: string
  count: number
  countClass: string
}) {
  return (
    <div className="flex items-center gap-2 mb-3">
      {icon}
      <h2 className="font-semibold text-sm text-text-base">{title}</h2>
      {count > 0 && <span className={`tag ${countClass}`}>{count}</span>}
    </div>
  )
}

function TodayTaskRow({
  task,
  project,
  todayStr,
  onOpen,
  onComplete,
  onStart,
}: {
  task: Task
  project: Feature | undefined
  todayStr: string
  onOpen: () => void
  onComplete: () => void
  onStart?: () => void
}) {
  const overdue = !!task.due_date && task.due_date < todayStr

  return (
    <div className="flex items-center gap-3 px-4 py-3 hover:bg-canvas transition-colors group">
      <button
        className="flex-shrink-0 text-text-muted hover:text-completed-fg transition-colors"
        onClick={onComplete}
        title="Mark complete"
      >
        <Circle className="w-4 h-4" />
      </button>

      <div className="flex-1 min-w-0 cursor-pointer" onClick={onOpen}>
        <p className="text-sm font-medium text-text-base truncate">
          {task.name}
        </p>

        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          {project && (
            <span className="text-xs text-text-muted truncate">
              {project.name}
            </span>
          )}

          {(task.subtask_count ?? 0) > 0 && (
            <span className="text-xs text-text-muted flex items-center gap-1">
              <CheckSquare className="w-3 h-3" />
              {task.completed_subtask_count ?? 0}/{task.subtask_count}
            </span>
          )}

          {task.due_date && (
            <span className={`text-xs ${overdue ? 'text-cancelled-fg font-medium' : 'text-text-muted'}`}>
              Due {format(parseISO(task.due_date), 'MMM d')}
            </span>
          )}
        </div>
      </div>

      {onStart && (
        <button
          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-inprogress-bg text-inprogress-fg text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={onStart}
          title="Move to In Progress"
        >
          <Play className="w-3 h-3" />
          Start
        </button>
      )}

      <PriorityBadge priority={task.priority} showLabel={false} />
      <StatusBadge status={task.status} size="sm" />
    </div>
  )
}
