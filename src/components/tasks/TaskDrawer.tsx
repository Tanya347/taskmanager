import { GoalPicker } from '../common/GoalPicker'
import { useState, useEffect } from 'react'
import { X, Pencil } from 'lucide-react'
import type { Task } from '../../types'
import { STATUSES, PRIORITIES, TASK_TYPES } from '../../types'
import { SubtaskList } from '../subtasks/SubtaskList'
import { NotesEditor } from '../common/NotesEditor'
import { AttachmentsPanel } from '../common/AttachmentsPanel'
import { LinksPanel } from '../common/LinksPanel'
import { useStore } from '../../store'
import { format } from 'date-fns'

export function TaskDrawer() {
  const {
    drawerTaskId,
    closeDrawer,
    updateTask,
    tasks,
    features,
  } = useStore()

  const [task, setTask] = useState<Task | null>(null)
  const [editingName, setEditingName] = useState(false)
  const [nameInput, setNameInput] = useState('')

  const storeTask = tasks.find(t => t.id === drawerTaskId)

  useEffect(() => {
    if (drawerTaskId) {
      window.api.tasks.get(drawerTaskId).then(t => {
        setTask(t)
        setNameInput(t?.name ?? '')
      })
    }
  }, [drawerTaskId])

  // Keep in sync with store updates
  useEffect(() => {
    if (storeTask) setTask(storeTask)
  }, [storeTask])

  if (!task || !drawerTaskId) return null

  const update = async (data: Partial<Task>) => {
    const applied = await updateTask(task.id, data)
    setTask(prev => (prev ? { ...prev, ...applied } : prev))
  }

  const saveName = () => {
    if (nameInput.trim() && nameInput !== task.name) {
      update({ name: nameInput.trim() })
    }
    setEditingName(false)
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end pointer-events-none">

      {/* Backdrop */}
      <div
        className="absolute inset-0 pointer-events-auto"
        onClick={closeDrawer}
      />

      {/* Drawer panel */}
      <div className="relative w-[420px] h-full bg-surface shadow-drawer flex flex-col pointer-events-auto animate-slide-in-right overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border-light bg-surface">
          <div className="flex items-center gap-2">
            <span className={`tag text-xs ${getTypeStyle(task.type)}`}>
              {task.type}
            </span>
          </div>

          <button
            onClick={closeDrawer}
            className="p-1 rounded-lg hover:bg-canvas text-text-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">

          {/* Task name */}
          <div className="px-4 pt-4 pb-3 border-b border-border-light">

            {editingName ? (
              <input
                autoFocus
                className="w-full text-base font-semibold bg-transparent outline-none border-b-2 border-accent text-text-base pb-1"
                value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                onBlur={saveName}
                onKeyDown={e => {
                  if (e.key === 'Enter') saveName()
                  if (e.key === 'Escape') {
                    setNameInput(task.name)
                    setEditingName(false)
                  }
                }}
              />
            ) : (
              <h2
                className="text-base font-semibold text-text-base cursor-text hover:bg-canvas rounded-lg px-1 -mx-1 py-0.5 group flex items-start gap-2"
                onClick={() => setEditingName(true)}
              >
                {task.name}
                <Pencil className="w-3 h-3 text-text-muted opacity-0 group-hover:opacity-100 mt-1 flex-shrink-0" />
              </h2>
            )}
          </div>

          {/* Properties grid */}
          <div className="px-4 py-3 border-b border-border-light space-y-2">

            <div className="grid grid-cols-2 gap-2">

              {/* Status */}
              <PropRow label="Status">
                <select
                  className="text-xs border border-border-base rounded-lg px-2 py-1 bg-surface outline-none focus:ring-1 focus:ring-accent"
                  value={task.status}
                  onChange={e =>
                    update({ status: e.target.value as Task['status'] })
                  }
                >
                  {STATUSES.map(s => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </PropRow>

              {/* Priority */}
              <PropRow label="Priority">
                <select
                  className="text-xs border border-border-base rounded-lg px-2 py-1 bg-surface outline-none focus:ring-1 focus:ring-accent"
                  value={task.priority}
                  onChange={e =>
                    update({ priority: e.target.value as Task['priority'] })
                  }
                >
                  {PRIORITIES.map(p => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </PropRow>

              {/* Type */}
              <PropRow label="Type">
                <select
                  className="text-xs border border-border-base rounded-lg px-2 py-1 bg-surface outline-none focus:ring-1 focus:ring-accent"
                  value={task.type}
                  onChange={e =>
                    update({ type: e.target.value })
                  }
                >
                  {TASK_TYPES.map(t => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </PropRow>

              {/* Due date */}
              <PropRow label="Due Date">
                <input
                  type="date"
                  className="text-xs border border-border-base rounded-lg px-2 py-1 bg-surface outline-none focus:ring-1 focus:ring-accent"
                  value={task.due_date ?? ''}
                  onChange={e =>
                    update({
                      due_date: e.target.value || undefined,
                    })
                  }
                />
              </PropRow>

              {/* Start Date */}
              <PropRow label="Start Date">
                <input
                  type="date"
                  className="text-xs border border-border-base rounded-lg px-2 py-1 bg-surface outline-none focus:ring-1 focus:ring-accent"
                  value={task.start_date ?? ''}
                  onChange={e =>
                    update({
                      start_date: e.target.value || undefined,
                    })
                  }
                />
              </PropRow>

              {/* End Date */}
              <PropRow label="End Date">
                <input
                  type="date"
                  className="text-xs border border-border-base rounded-lg px-2 py-1 bg-surface outline-none focus:ring-1 focus:ring-accent"
                  value={task.end_date ?? ''}
                  onChange={e =>
                    update({
                      end_date: e.target.value || undefined,
                    })
                  }
                />
              </PropRow>

            </div>

            {/* Project - full width row */}
<PropRow label="Project">
  <select
    className="text-xs border border-border-base rounded-lg px-2 py-1 bg-surface outline-none focus:ring-1 focus:ring-accent w-full"
    value={task.feature_id ?? ''}
    onChange={e =>
      update({
        feature_id: e.target.value || undefined,
      })
    }
  >
    <option value="">No project</option>

    {features.map(f => (
      <option key={f.id} value={f.id}>
        {f.name}
      </option>
    ))}
  </select>
</PropRow>

<PropRow label="Goals">
  <div className="flex">
    <GoalPicker type="task" itemId={task.id} />
  </div>
</PropRow>

</div>

{/* — Subtasks — */}
<Section label="Subtasks">
  <SubtaskList taskId={task.id} />
</Section>

{/* — Notes — */}
<Section label="Notes">
  <NotesEditor
    entityType="task"
    entityId={task.id}
  />
</Section>

{/* — Files — */}
<Section label="Files">
  <AttachmentsPanel
    entityType="task"
    entityId={task.id}
  />
</Section>

{/* — Links — */}
<Section label="Links">
  <LinksPanel
    entityType="task"
    entityId={task.id}
  />
</Section>

</div>

{/* Footer: created date */}
<div className="px-4 py-2 border-t border-border-light bg-canvas">
  <p className="text-xs text-text-muted">
    Created{' '}
    {format(new Date(task.created_at), 'MMM d, yyyy')}
    {' · '}
    Updated{' '}
    {format(new Date(task.updated_at), 'MMM d')}
  </p>
</div>

</div>
</div>
)
}

function Section({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="border-b border-border-light">
      <p className="px-4 pt-3 pb-1 text-xs font-semibold text-text-muted uppercase tracking-wide">
        {label}
      </p>

      <div className="px-4 pb-4">
        {children}
      </div>
    </div>
  )
}

function PropRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <p className="text-xs text-text-muted mb-1">
        {label}
      </p>

      {children}
    </div>
  )
}

const typeColorMap: Record<string, string> = {
  feature: 'bg-inprogress-bg text-inprogress-fg',
  bug: 'bg-cancelled-bg text-cancelled-fg',
  chore: 'bg-backlog-bg text-backlog-fg',
  research: 'bg-learn-bg text-learn-fg',
  design: 'bg-other-bg text-other-fg',
  docs: 'bg-side-bg text-side-fg',
  other: 'bg-backlog-bg text-backlog-fg',
}

function getTypeStyle(type: string) {
  return typeColorMap[type] ?? typeColorMap.other
}
 