import { useState } from 'react'
import {
  Pencil,
  Trash2,
  ChevronUp,
  ChevronDown,
  Plus,
  ExternalLink,
} from 'lucide-react'

import type { Task, Feature, Status } from '../../types'
import { TASK_TYPES } from '../../types'
import { StatusBadge } from '../common/StatusBadge'
import { PriorityBadge } from '../common/PriorityBadge'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { TaskModal } from './TaskModal'
import { useStore } from '../../store'
import { format } from 'date-fns'

type SortKey = 'name' | 'status' | 'priority' | 'type' | 'due_date'

interface Props {
  featureId?: string
  getProjectName?: (featureId?: string) => string | undefined
  hideNewButton?: boolean
}

export function TaskList({
  featureId,
  getProjectName,
  hideNewButton,
}: Props) {
  const {
    tasks,
    openDrawer,
    deleteTask,
    deleteTasks,
  } = useStore()

  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [sortKey, setSortKey] = useState<SortKey>('status')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [editTask, setEditTask] = useState<Task | null>(null)
  const [newTask, setNewTask] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<Task | null>(null)
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false)
  const [typeFilter, setTypeFilter] = useState<string>('all')

  const filtered = tasks.filter(
    t => typeFilter === 'all' || t.type === typeFilter
  )

  const sorted = [...filtered].sort((a, b) => {
    const aVal = String(a[sortKey] ?? '')
    const bVal = String(b[sortKey] ?? '')

    return sortDir === 'asc'
      ? aVal.localeCompare(bVal)
      : bVal.localeCompare(aVal)
  })

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const toggleAll = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setSelected(
      e.target.checked
        ? new Set(filtered.map(t => t.id))
        : new Set()
    )
  }

  const SortIcon = ({ k }: { k: SortKey }) => (
    sortKey === k
      ? (
        sortDir === 'asc'
          ? <ChevronUp className="w-3 h-3 text-accent" />
          : <ChevronDown className="w-3 h-3 text-accent" />
      )
      : (
        <ChevronUp className="w-3 h-3 text-text-muted opacity-0 group-hover:opacity-50" />
      )
  )

  return (
    <div className="h-full flex flex-col">

      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border-light bg-surface flex-wrap gap-2">

        <div className="flex items-center gap-2">

          {/* Type filter tabs */}
          <div className="flex items-center gap-1 bg-canvas rounded-lg p-0.5">

            <button
              className={`px-2 py-1 rounded text-xs transition-all ${
                typeFilter === 'all'
                  ? 'bg-surface shadow-soft text-text-base font-medium'
                  : 'text-text-muted hover:text-text-base'
              }`}
              onClick={() => setTypeFilter('all')}
            >
              All
            </button>

            {TASK_TYPES.map(t => {
              const count = tasks.filter(tk => tk.type === t).length

              if (count === 0) return null

              return (
                <button
                  key={t}
                  className={`px-2 py-1 rounded text-xs transition-all ${
                    typeFilter === t
                      ? 'bg-surface shadow-soft text-text-base font-medium'
                      : 'text-text-muted hover:text-text-base'
                  }`}
                  onClick={() => setTypeFilter(t)}
                >
                  {t}
                  <span className="text-text-muted">({count})</span>
                </button>
              )
            })}
          </div>

          {selected.size > 0 && (
            <button
              className="btn-danger flex items-center gap-1 text-xs"
              onClick={() => setConfirmBulkDelete(true)}
            >
              <Trash2 className="w-3 h-3" />
              Delete {selected.size}
            </button>
          )}
        </div>

        {!hideNewButton && (
          <button
            className="btn-primary flex items-center gap-1.5 text-xs"
            onClick={() => setNewTask(true)}
          >
            <Plus className="w-3.5 h-3.5" />
            New Task
          </button>
        )}
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm border-collapse">

          <thead className="sticky top-0 bg-surface z-10">
            <tr className="border-b border-border-light">

              <th className="w-8 py-2 pl-4">
                <input
                  type="checkbox"
                  className="accent-accent"
                  checked={
                    selected.size === filtered.length &&
                    filtered.length > 0
                  }
                  onChange={toggleAll}
                />
              </th>

              {(
                [
                  ['name', 'Name'],
                  ['type', 'Type'],
                  ['status', 'Status'],
                  ['priority', 'Priority'],
                  ['due_date', 'Due'],
                ] as [SortKey, string][]
              ).map(([k, l]) => (
                <th
                  key={k}
                  className="text-left py-2 px-3 text-xs font-medium text-text-muted cursor-pointer group whitespace-nowrap"
                  onClick={() => toggleSort(k)}
                >
                  <span className="flex items-center gap-1">
                    {l}
                    <SortIcon k={k} />
                  </span>
                </th>
              ))}

              {getProjectName && (
                <th className="text-left py-2 px-3 text-xs font-medium text-text-muted whitespace-nowrap">
                  Project
                </th>
              )}

              <th className="w-14 py-2 pr-4" />
            </tr>
          </thead>

          <tbody>
            {sorted.map(task => (
              <tr
                key={task.id}
                className={`border-b border-border-light hover:bg-canvas transition-colors cursor-pointer group ${
                  selected.has(task.id)
                    ? 'bg-accent-light'
                    : ''
                }`}
              >
                <td
                  className="w-8 py-2.5 pl-4"
                  onClick={e => e.stopPropagation()}
                >
                  <input
                    type="checkbox"
                    className="accent-accent"
                    checked={selected.has(task.id)}
                    onChange={() => {
                      setSelected(prev => {
                        const s = new Set(prev)

                        s.has(task.id)
                          ? s.delete(task.id)
                          : s.add(task.id)

                        return s
                      })
                    }}
                  />
                </td>

<td className="py-2.5 px-3" onClick={() => openDrawer(task.id)}>
  <div className="flex items-center gap-2">
    <span className="font-medium text-text-base truncate max-w-xs">
      {task.name}
    </span>
  </div>
</td>

<td className="py-2.5 px-3" onClick={() => openDrawer(task.id)}>
  <span className="tag bg-backlog-bg text-backlog-fg text-xs">
    {task.type}
  </span>
</td>

<td className="py-2.5 px-3" onClick={() => openDrawer(task.id)}>
  <StatusBadge status={task.status} size="sm" />
</td>

<td className="py-2.5 px-3" onClick={() => openDrawer(task.id)}>
  <PriorityBadge priority={task.priority} />
</td>

<td
  className="py-2.5 px-3 text-xs text-text-muted"
  onClick={() => openDrawer(task.id)}
>
  {task.due_date
    ? format(new Date(task.due_date), 'MMM d')
    : '--'}
</td>

{getProjectName && (
  <td
    className="py-2.5 px-3 text-xs text-text-muted max-w-[120px]"
    onClick={() => openDrawer(task.id)}
  >
    <span className="truncate block">
      {getProjectName(task.feature_id) ?? '--'}
    </span>
  </td>
)}

<td className="py-2.5 pr-4" onClick={e => e.stopPropagation()}>
  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
    <button
      className="p-1 rounded hover:bg-border-base text-text-muted"
      onClick={() => setEditTask(task)}
    >
      <Pencil className="w-3 h-3" />
    </button>

    <button
      className="p-1 rounded hover:bg-cancelled-bg text-text-muted hover:text-cancelled-fg"
      onClick={() => setConfirmDelete(task)}
    >
      <Trash2 className="w-3 h-3" />
    </button>
  </div>
</td>

</tr>
))}
</tbody>
</table>

{filtered.length === 0 && (
  <div className="flex flex-col items-center justify-center py-16">
    <p className="text-text-muted text-sm">No tasks yet</p>

    <button
      className="btn-primary mt-3 flex items-center gap-1.5 text-xs"
      onClick={() => setNewTask(true)}
    >
      <Plus className="w-3 h-3" />
      New Task
    </button>
  </div>
)}
</div>

<TaskModal
  open={newTask}
  onOpenChange={setNewTask}
  featureId={featureId}
/>

{editTask && (
  <TaskModal
    open={!!editTask}
    onOpenChange={o => !o && setEditTask(null)}
    featureId={featureId}
    task={editTask}
  />
)}

<ConfirmDialog
  open={!!confirmDelete}
  onOpenChange={o => !o && setConfirmDelete(null)}
  title="Delete Task"
  message={`Delete "${confirmDelete?.name}"?`}
  confirmLabel="Delete"
  onConfirm={() =>
    confirmDelete && deleteTask(confirmDelete.id)
  }
  danger
/>

<ConfirmDialog
  open={confirmBulkDelete}
  onOpenChange={setConfirmBulkDelete}
  title={`Delete ${selected.size} Tasks`}
  message="This will permanently delete the selected tasks."
  confirmLabel={`Delete ${selected.size}`}
  onConfirm={() => {
    deleteTasks(Array.from(selected))
    setSelected(new Set())
  }}
  danger
/>
    </div>
  )
}