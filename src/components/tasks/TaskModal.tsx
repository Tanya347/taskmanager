import * as Dialog from '@radix-ui/react-dialog'
import { X, AlertCircle } from 'lucide-react'
import { useState, useEffect } from 'react'

import type { Task, Status } from '../../types'
import {
  STATUSES,
  PRIORITIES,
  TASK_TYPES,
} from '../../types'

import { useStore } from '../../store'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  featureId?: string
  defaultStatus?: Status
  defaultDueDate?: string
  task?: Task | null
}

const Req = () => (
  <span className="text-cancelled-fg ml-0.5">*</span>
)

export function TaskModal({
  open,
  onOpenChange,
  featureId,
  defaultStatus,
  defaultDueDate,
  task,
}: Props) {
  const {
    createTask,
    updateTask,
    features,
  } = useStore()

  const [form, setForm] = useState({
    name: '',
    description: '',
    status: defaultStatus ?? 'backlog',
    priority: 'medium',
    type: 'feature',
    due_date: '',
    feature_id: featureId ?? '',
  })

  const [errors, setErrors] =
    useState<Record<string, string>>({})

  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (task) {
      setForm({
        name: task.name,
        description: task.description ?? '',
        status: task.status,
        priority: task.priority,
        type: task.type,
        due_date: task.due_date ?? '',
        feature_id: task.feature_id ?? '',
      })
    } else {
      setForm({
        name: '',
        description: '',
        status: defaultStatus ?? 'backlog',
        priority: 'medium',
        type: 'feature',
        due_date: defaultDueDate ?? '',
        feature_id: featureId ?? '',
      })
    }

    setErrors({})
  }, [
    task,
    open,
    defaultStatus,
    featureId,
  ])

  const validate = () => {
    const e: Record<string, string> = {}

    if (!form.name.trim()) {
      e.name = 'Task name is required'
    }

    return e
  }

  const handleSubmit = async (
    e: React.FormEvent
  ) => {
    e.preventDefault()

    const errs = validate()

    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }

    setSaving(true)

    try {
      const data: Partial<Task> = {
        ...form,
        priority:
          form.priority as Task['priority'],
        feature_id:
          form.feature_id || undefined,
        description:
          form.description || undefined,
        due_date:
          form.due_date || undefined,
      }

      if (task) {
        await updateTask(task.id, data)
      } else {
        await createTask(data)
      }

      onOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  return (
  <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 animate-fade-in" />

      <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-surface rounded-2xl shadow-modal z-50 animate-fade-in overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border-light">
          <Dialog.Title className="font-semibold text-text-base text-sm">
            {task ? 'Edit Task' : 'New Task'}
          </Dialog.Title>

          <Dialog.Close className="p-1 rounded-lg hover:bg-canvas text-text-muted">
            <X className="w-4 h-4" />
          </Dialog.Close>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-3 max-h-[70vh] overflow-y-auto"
        >
          {/* Task Name - required */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">
              Task Name <Req />
            </label>

            <input
              className={`input-base ${
                errors.name
                  ? 'border-cancelled-fg ring-1 ring-cancelled-fg/30'
                  : ''
              }`}
              placeholder="What needs to be done?"
              value={form.name}
              onChange={e => {
                setForm(f => ({ ...f, name: e.target.value }))
                if (errors.name) {
                  setErrors(ev => ({ ...ev, name: '' }))
                }
              }}
              autoFocus
            />

            {errors.name && (
              <p className="flex items-center gap-1 mt-1 text-xs text-cancelled-fg">
                <AlertCircle className="w-3 h-3" />
                {errors.name}
              </p>
            )}
          </div>

          {/* Project */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">
              Project
            </label>

            <select
              className="input-base"
              value={form.feature_id}
              onChange={e =>
                setForm(f => ({
                  ...f,
                  feature_id: e.target.value,
                }))
              }
            >
              <option value="">— No Project —</option>

              {features.map(f => (
                <option key={f.id} value={f.id}>
                  {f.icon ? `${f.icon} ` : ''}
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">
              Description
            </label>

            <textarea
              className="input-base resize-none"
              rows={2}
              placeholder="Optional details…"
              value={form.description}
              onChange={e =>
                setForm(f => ({
                  ...f,
                  description: e.target.value,
                }))
              }
            />
          </div>

          {/* Status + Priority - required */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Status <Req />
              </label>

              <select
                className="input-base"
                value={form.status}
                onChange={e =>
                  setForm(f => ({
                    ...f,
                    status: e.target.value as Status,
                  }))
                }
              >
                {STATUSES.map(s => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Priority <Req />
              </label>

              <select
                className="input-base"
                value={form.priority}
                onChange={e =>
                  setForm(f => ({
                    ...f,
                    priority: e.target.value,
                  }))
                }
              >
                {PRIORITIES.map(p => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Type + Due Date - type required */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Type <Req />
              </label>

              <select
                className="input-base"
                value={form.type}
                onChange={e =>
                  setForm(f => ({
                    ...f,
                    type: e.target.value,
                  }))
                }
              >
                {TASK_TYPES.map(t => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Due Date
              </label>

              <input
                type="date"
                className="input-base"
                value={form.due_date}
                onChange={e =>
                  setForm(f => ({
                    ...f,
                    due_date: e.target.value,
                  }))
                }
              />
            </div>
          </div>

          {/* Required fields hint */}
          <p className="text-xs text-text-muted pt-1">
            <span className="text-cancelled-fg">*</span> Required fields
          </p>
        </form>

        <div className="flex gap-2 justify-end px-5 py-4 border-t border-border-light">
          <Dialog.Close className="btn-secondary">
            Cancel
          </Dialog.Close>

          <button
            className="btn-primary"
            disabled={saving}
            onClick={handleSubmit}
          >
            {saving
              ? 'Saving…'
              : task
                ? 'Save'
                : 'Create Task'}
          </button>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
    )
}