import { useEffect, useState, useMemo } from 'react'
import {
  Kanban,
  List,
  Calendar,
  Layers,
  Plus,
  RefreshCw,
  Workflow,
} from 'lucide-react'

import { useStore } from '../store'
import type { AllTasksViewMode } from '../store'

import { KanbanBoard } from '../components/tasks/KanbanBoard'
import { TaskList } from '../components/tasks/TaskList'
import { TaskCalendar } from '../components/tasks/TaskCalendar'
import { TaskModal } from '../components/tasks/TaskModal'
import { TaskFlowChart } from '../components/flow/TaskFlowChart'
import { StatusBadge } from '../components/common/StatusBadge'
import { PriorityBadge } from '../components/common/PriorityBadge'

import type { Feature, Task } from '../types'

const noStyle = {
  WebkitAppRegion: 'no-drag',
} as React.CSSProperties

const VIEWS: {
  key: AllTasksViewMode
  label: string
  icon: React.ReactNode
}[] = [
  {
    key: 'kanban',
    label: 'Board',
    icon: <Kanban className="w-3.5 h-3.5" />,
  },
  {
    key: 'list',
    label: 'List',
    icon: <List className="w-3.5 h-3.5" />,
  },
  {
    key: 'calendar',
    label: 'Calendar',
    icon: <Calendar className="w-3.5 h-3.5" />,
  },
  {
    key: 'by-project',
    label: 'By Project',
    icon: <Layers className="w-3.5 h-3.5" />,
  },
  {
    key: 'flow',
    label: 'Flow',
    icon: <Workflow className="w-3.5 h-3.5" />,
  },
]

export function AllTasksPage() {
  const {
    tasks,
    features,
    allTasksView,
    setAllTasksView,
    loadTasks,
    loadingTasks,
  } = useStore()

  const [newTaskOpen, setNewTaskOpen] = useState(false)

  useEffect(() => {
    loadTasks()
  }, [])

  const projectMap = useMemo(
    () => Object.fromEntries(features.map((f) => [f.id, f])),
    [features]
  )

  const getProjectName = (
    featureId?: string
  ): string | undefined =>
    featureId ? projectMap[featureId]?.name : undefined

  const inProgress =
    tasks.filter((t) => t.status === 'in_progress').length

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Header */}

      <div
        className="flex items-center justify-between px-6 py-3 border-b border-border-light bg-surface"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <div
          className="flex items-center gap-2"
          style={noStyle}
        >
          <h1 className="font-semibold text-text-base text-sm">
            All Tasks
          </h1>

          {loadingTasks ? (
            <RefreshCw className="w-3.5 h-3.5 text-text-muted animate-spin" />
          ) : (
            <span className="text-xs text-text-muted">
              {tasks.length} tasks · {inProgress} in progress
            </span>
          )}
        </div>

        <div
          className="flex items-center gap-2"
          style={noStyle}
        >
          <div className="flex items-center gap-0.5 bg-canvas rounded-lg p-0.5 border border-border-light">
            {VIEWS.map((v) => (
              <button
                key={v.key}
                onClick={() => setAllTasksView(v.key)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium transition-all ${
                  allTasksView === v.key
                    ? 'bg-surface shadow-soft text-text-base'
                    : 'text-text-muted hover:text-text-base'
                }`}
              >
                {v.icon}
                {v.label}
              </button>
            ))}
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

      {/* Content */}

      <div className="flex-1 overflow-hidden">
        {allTasksView === 'kanban' && (
          <div className="h-full p-4 overflow-x-auto">
            <KanbanBoard
              getProjectName={getProjectName}
            />
          </div>
        )}

        {allTasksView === 'list' && (
          <TaskList
            getProjectName={getProjectName}
            hideNewButton
          />
        )}

        {allTasksView === 'calendar' && (
          <TaskCalendar
            getProjectName={getProjectName}
            hideNewButton
          />
        )}

        {allTasksView === 'by-project' && (
          <ByProjectView
            features={features}
            tasks={tasks}
            getProjectName={getProjectName}
          />
        )}

        {allTasksView === 'flow' && (
          <TaskFlowChart
            tasks={tasks}
            canvasKey="all-tasks"
          />
        )}
      </div>

      <TaskModal
        open={newTaskOpen}
        onOpenChange={setNewTaskOpen}
      />
    </div>
  )
}

// ---- By Project View ----

const categoryBg: Record<string, string> = {
  work: 'bg-work-bg text-work-fg',
  side_project: 'bg-side-bg text-side-fg',
  learning: 'bg-learn-bg text-learn-fg',
  other: 'bg-other-bg text-other-fg',
}

function ByProjectView({
  features,
  tasks,
  getProjectName
}: {
  features: Feature[]
  tasks: Task[]
  getProjectName: (id?: string) => string | undefined
}) {
    const { navigate, openDrawer } = useStore()

    const [collapsed, setCollapsed] =
        useState<Set<string>>(new Set())

    const toggle = (id: string) =>
    setCollapsed((prev) => {
        const s = new Set(prev)
        s.has(id) ? s.delete(id) : s.add(id)
        return s
    })

    const projectsWithTasks = features
    .map((f) => ({
        feature: f,
        tasks: tasks.filter((t) => t.feature_id === f.id),
    }))
    .filter((g) => g.tasks.length > 0)

    const unassigned = tasks.filter((t) => !t.feature_id)

    return (
        <div className="h-full overflow-y-auto">
            <div className="p-4 space-y-3 max-w-4xl mx-auto">
            {projectsWithTasks.length === 0 && unassigned.length === 0 && (
                <p className="text-text-muted text-sm text-center py-16">
                No tasks yet
                </p>
            )}

            {projectsWithTasks.map(({ feature, tasks: ptasks }) => {
                const isCollapsed = collapsed.has(feature.id)
                const completed = ptasks.filter(
                (t) => t.status === 'completed'
                ).length

                return (
                <div key={feature.id} className="card overflow-hidden">
                    <div
                    className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-canvas transition-colors"
                    onClick={() => toggle(feature.id)}
                    >
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-medium text-text-base text-sm truncate">
                            {feature.name}
                        </h3>

                        <span
                            className={`tag text-xs ${
                            categoryBg[feature.category] ?? ''
                            }`}
                        >
                            {feature.category.replace('_', ' ')}
                        </span>
                        </div>

                        <p className="text-xs text-text-muted mt-0.5">
                        {completed}/{ptasks.length} completed
                        </p>
                    </div>

                    {/* Progress */}
                    <div className="hidden sm:flex items-center gap-2 w-24">
                        <div className="flex-1 h-1.5 bg-border-base rounded-full overflow-hidden">
                        <div
                            className="h-full bg-completed-fg rounded-full"
                            style={{
                            width: `${(completed / ptasks.length) * 100}%`,
                            }}
                        />
                        </div>

                        <span className="text-xs text-text-muted w-7 text-right">
                        {Math.round(
                            (completed / ptasks.length) * 100
                        )}
                        %
                        </span>
                    </div>

                    <button
                        className="text-xs text-accent hover:underline px-2 py-0.5 rounded flex-shrink-0"
                        onClick={(e) => {
                        e.stopPropagation()
                        navigate('project-detail', feature.id)
                        }}
                    >
                        Open →
                    </button>

                    <span className="text-text-muted text-xs flex-shrink-0">
                        {isCollapsed ? '▶' : '▼'}
                    </span>
                    </div>

                    {/* Thin progress line */}
                    <div className="h-0.5 bg-border-light">
                    <div
                        className="h-full bg-completed-fg transition-all"
                        style={{
                        width: `${(completed / ptasks.length) * 100}%`,
                        }}
                    />
                    </div>

                    {!isCollapsed && (
                    <div className="divide-y divide-border-light">
                        {ptasks.map((task) => (
                        <TaskRow
                            key={task.id}
                            task={task}
                            onClick={() => openDrawer(task.id)}
                        />
                        ))}
                    </div>
                    )}
                </div>
                )
            })}

            {unassigned.length > 0 && (
                <div className="card overflow-hidden">
                <div
                    className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-canvas transition-colors"
                    onClick={() => toggle('__unassigned__')}
                >
                    <span className="text-lg">📌</span>

                    <div className="flex-1">
                    <h3 className="font-medium text-text-base text-sm">
                        Unassigned
                    </h3>

                    <p className="text-xs text-text-muted">
                        {unassigned.length} tasks not linked to any project
                    </p>
                    </div>

                    <span className="text-text-muted text-xs">
                    {collapsed.has('__unassigned__') ? '▶' : '▼'}
                    </span>
                </div>

                {!collapsed.has('__unassigned__') && (
                    <div className="divide-y divide-border-light">
                    {unassigned.map((task) => (
                        <TaskRow
                        key={task.id}
                        task={task}
                        onClick={() => openDrawer(task.id)}
                        />
                    ))}
                    </div>
                )}
                </div>
            )}
            </div>
        </div>
    )
}

function TaskRow({task, onClick} : {task: Task; onClick: () => void}) {
    return (
        <div 
            className="flex items-center gap-3 px-4 py-2.5 hover:bg-canvas cursor-pointer transition-colors"
            onClick={onClick}
        >
            <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                task.status === 'completed' ? 'bg-completed-fg' :
                task.status === 'in_progress' ? 'bg-inprogress-fg' :
                task.status === 'cancelled' ? 'bg-cancelled-fg' : 'bg-backlog-fg'
            }`} />
                <span className='flex-1 text-sm text-text-base truncate'>{task.name}</span>
                <div className="text-xs text-text-muted tag bg-backlog-bg">{task.type}</div>
                <StatusBadge status={task.status} size="sm" />
                <PriorityBadge priority={task.priority} showLabel={false} />
                {task.due_date && (
                    <div className="text-xs text-text-muted hidden sm:block flex-shrink-0">
                        {new Date(task.due_date).toLocaleDateString('en', { month: 'short', day: 'numeric'})}
                    </div>
                )}
        </div>
    )
}



