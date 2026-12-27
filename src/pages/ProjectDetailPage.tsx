import { useState } from 'react'
import {
  ArrowLeft,
  Kanban,
  List,
  Calendar,
  Plus,
  Pencil,
  RefreshCw,
} from 'lucide-react'
import { useStore } from '../store'
import { StatusBadge } from '../components/common/StatusBadge'
import { PriorityBadge } from '../components/common/PriorityBadge'
import { KanbanBoard } from '../components/tasks/KanbanBoard'
import { TaskList } from '../components/tasks/TaskList'
import { TaskCalendar } from '../components/tasks/TaskCalendar'
import { FeatureModal } from '../components/features/FeatureModal'
import { NotesEditor } from '../components/common/NotesEditor'
import { AttachmentsPanel } from '../components/common/AttachmentsPanel'
import { LinksPanel } from '../components/common/LinksPanel'
import { TaskModal } from '../components/tasks/TaskModal'
import { format } from 'date-fns'
import { GoalPicker } from '../components/common/GoalPicker'

const noStyle = { WebkitAppRegion: 'no-drag' } as React.CSSProperties

export function ProjectDetailPage() {
  const {
    selectedProjectId,
    features,
    taskView,
    setTaskView,
    navigate,
    loadingTasks,
  } = useStore()

  const [editOpen, setEditOpen] = useState(false)
  const [newTaskOpen, setNewTaskOpen] = useState(false)
  const [infoTab, setInfoTab] =
    useState<'notes' | 'links' | 'files'>('notes')

  const project = features.find(f => f.id === selectedProjectId)

  if (!project || !selectedProjectId) {
    return (
      <div className="flex items-center justify-center h-full text-text-muted text-sm">
        Project not found
      </div>
    )
  }

  const categoryBg: Record<string, string> = {
    work: 'bg-work-bg text-work-fg',
    side_project: 'bg-side-bg text-side-fg',
    learning: 'bg-learn-bg text-learn-fg',
    other: 'bg-other-bg text-other-fg',
  }

  const catStyle = categoryBg[project.category] ?? categoryBg.work

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Project header – draggable */}

      <div
        className="px-6 py-4 border-b border-border-light bg-surface"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <div className="flex items-start gap-3" style={noStyle}>
          <button
            className="p-1.5 rounded-lg hover:bg-canvas text-text-muted mt-0.5 flex-shrink-0"
            onClick={() => navigate('projects')}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <h1 className="font-semibold text-text-base text-lg leading-tight truncate">
                {project.name}
              </h1>

              <button
                className="p-1 rounded-lg hover:bg-canvas text-text-muted flex-shrink-0"
                onClick={() => setEditOpen(true)}
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <span className={`tag ${catStyle}`}>
                {project.category.replace('_', ' ')}
              </span>

              <StatusBadge status={project.status} size="sm" />

              <PriorityBadge priority={project.priority} />

              <GoalPicker type="project" itemId={project.id} />

              {(project.start_date || project.due_date) && (
                <span className="text-xs text-text-muted flex items-center gap-1">
                  📅{' '}
                  {project.start_date && project.due_date
                    ? `${format(
                        new Date(project.start_date),
                        'MMM d'
                      )} → ${format(
                        new Date(project.due_date),
                        'MMM d, yyyy'
                      )}`
                    : project.start_date
                    ? `From ${format(
                        new Date(project.start_date),
                        'MMM d, yyyy'
                      )}`
                    : `Until ${format(
                        new Date(project.due_date!),
                        'MMM d, yyyy'
                      )}`}
                </span>
              )}

              {(project.task_count ?? 0) > 0 && (
                <span className="text-xs text-text-muted">
                  {project.completed_task_count}/{project.task_count} tasks
                </span>
              )}
              {loadingTasks && <RefreshCw className='w-3 h-3 text-text-muted animate-spin'/>}
            </div>
          </div>
        </div>
      </div>
      {/* Task view controls */}
<div className="flex items-center justify-between px-6 py-2 border-b border-border-light bg-surface">
  <div className="flex items-center gap-1 bg-canvas rounded-lg p-0.5">
    {[
      { key: 'kanban', icon: <Kanban className="w-3.5 h-3.5" />, label: 'Board' },
      { key: 'list', icon: <List className="w-3.5 h-3.5" />, label: 'List' },
      { key: 'calendar', icon: <Calendar className="w-3.5 h-3.5" />, label: 'Calendar' }
    ].map(view => (
      <button
        key={view.key}
        onClick={() => setTaskView(view.key as any)}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-all ${
          taskView === view.key
            ? 'bg-surface shadow-soft text-text-base'
            : 'text-text-muted hover:text-text-base'
        }`}
      >
        {view.icon}
        {view.label}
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

{/* Main content */}
<div className="flex-1 flex min-h-0">
  {/* Task view */}
  <div className="flex-1 overflow-hidden">
    {taskView === 'kanban' && (
      <div className="h-full p-4 overflow-x-auto">
        <KanbanBoard featureId={selectedProjectId} />
      </div>
    )}

    {taskView === 'list' && (
      <TaskList featureId={selectedProjectId} hideNewButton />
    )}

    {taskView === 'calendar' && (
      <TaskCalendar featureId={selectedProjectId} hideNewButton />
    )}
  </div>

  {/* Right info panel */}
  <div className="w-72 border-l border-border-light flex flex-col bg-surface flex-shrink-0">
    <div className="flex border-b border-border-light">
      {([
        {key: 'notes', label: 'Notes'},
        {key: 'links', label: 'Links'},
        {key: 'files', label: 'Files'}
      ] as const).map(tab => (
        <button
          key={tab.key}
          onClick={() => setInfoTab(tab.key)}
          className={`flex-1 py-2 text-xs font-medium border-b-2 -mb-px transition-colors ${
            infoTab === tab.key
              ? 'border-accent text-accent'
              : 'border-transparent text-text-muted hover:text-text-base'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
    <div className="flex-1 overflow-y-auto p-3">
      {infoTab === 'notes' && <NotesEditor entityType='feature' entityId={selectedProjectId}/>}
      {infoTab === 'links' && <LinksPanel entityType='feature' entityId={selectedProjectId}/>}
      {infoTab === 'files' && <AttachmentsPanel entityType='feature' entityId={selectedProjectId}/>}
    </div>
  </div>
  </div>

  <FeatureModal open={editOpen} onOpenChange={setEditOpen} feature={project} />
  <TaskModal open={newTaskOpen} onOpenChange={setNewTaskOpen} featureId={selectedProjectId} />
  </div>
  )
}