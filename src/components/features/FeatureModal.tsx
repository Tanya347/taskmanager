import * as Dialog from '@radix-ui/react-dialog'
import { X, AlertCircle } from 'lucide-react'
import { useState, useEffect } from 'react'
import type { Feature } from '../../types'
import {
  FEATURE_STATUSES,
  PRIORITIES,
  CATEGORIES,
} from '../../types'
import { useStore } from '../../store'

const Req = () => (
  <span className="text-cancelled-fg ml-0.5">*</span>
)

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  feature?: Feature | null
}

const COLORS = [
  '#A8C5E8',
  '#A8E8B5',
  '#E8D5A8',
  '#C5A8E8',
  '#E8A8A8',
  '#A8E8E8',
  '#E8C5A8',
  '#B8E8A8',
]

export function FeatureModal({
  open,
  onOpenChange,
  feature,
}: Props) {
  const { createFeature, updateFeature } = useStore()

  const [form, setForm] = useState({
    name: '',
    description: '',
    status: 'backlog',
    category: 'work',
    priority: 'medium',
    start_date: '',
    due_date: '',
    color: '',
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (feature) {
      setForm({
        name: feature.name,
        description: feature.description ?? '',
        status: feature.status,
        category: feature.category,
        priority: feature.priority,
        start_date: feature.start_date ?? '',
        due_date: feature.due_date ?? '',
        color: feature.color ?? '',
      })
    } else {
      setForm({
        name: '',
        description: '',
        status: 'backlog',
        category: 'work',
        priority: 'medium',
        start_date: '',
        due_date: '',
        color: '',
      })
    }

    setErrors({})
  }, [feature, open])

  const validate = () => {
    const e: Record<string, string> = {}

    if (!form.name.trim())
      e.name = 'Project name is required'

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
      const data: Partial<
        import('../../types').Feature
      > = {
        ...form,
        status: form.status as import('../../types').Status,
        category: form.category as import('../../types').Category,
        priority: form.priority as import('../../types').Priority,
        description: form.description || undefined,
        start_date: form.start_date || undefined,
        due_date: form.due_date || undefined,
        color: form.color || undefined,
      }

      if (feature) {
        await updateFeature(feature.id, data)
      } else {
        await createFeature(data)
      }

      onOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={onOpenChange}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 animate-fade-in" />

        <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg bg-surface rounded-2xl shadow-modal z-50 animate-fade-in overflow-hidden">

          {/* Header */}

          <div className="flex items-center justify-between px-6 py-4 border-b border-border-light">
            <Dialog.Title className="font-semibold text-text-base">
              {feature ? 'Edit Project' : 'New Project'}
            </Dialog.Title>

            <Dialog.Close className="p-1 rounded-lg hover:bg-canvas text-text-muted hover:text-text-base transition-colors">
              <X className="w-4 h-4" />
            </Dialog.Close>
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-6 space-y-4 max-h-[70vh] overflow-y-auto"
          >
            {/* Name */}

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Name <Req />
              </label>

              <input
                className={`input-base ${
                  errors.name
                    ? 'border-cancelled-fg ring-1 ring-cancelled-fg/30'
                    : ''
                }`}
                placeholder="Project name…"
                value={form.name}
                onChange={(e) => {
                  setForm((f) => ({
                    ...f,
                    name: e.target.value,
                  }))

                  if (errors.name) {
                    setErrors((ev) => ({
                      ...ev,
                      name: '',
                    }))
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

            {/* Description */}

            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1">
                Description
              </label>

              <textarea
                className="input-base resize-none"
                rows={2}
                placeholder="Optional description…"
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    description: e.target.value,
                  }))
                }
              />
            </div>

            {/* Status + Category */}

            <div className="grid grid-cols-2 gap-3">
              <SelectField
                label="Status"
                value={form.status}
                onChange={(v) =>
                  setForm((f) => ({
                    ...f,
                    status: v,
                  }))
                }
                options={FEATURE_STATUSES.map((s) => ({
                  value: s.value,
                  label: s.label,
                }))}
              />

              <SelectField
                label="Type"
                required
                value={form.category}
                onChange={(v) =>
                  setForm((f) => ({
                    ...f,
                    category: v,
                  }))
                }
                options={CATEGORIES.map((c) => ({
                  value: c.value,
                  label: `${c.label}`,
                }))}
              />
            </div>

            {/* Priority */}

            <SelectField
              label="Priority"
              value={form.priority}
              onChange={(v) =>
                setForm((f) => ({
                  ...f,
                  priority: v,
                }))
              }
              options={PRIORITIES.map((p) => ({
                value: p.value,
                label: p.label,
              }))}
            />

            {/* Start Date + End Date */}

            <div className="grid grid-cols-2 gap-3">

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  Start Date
                </label>

                <input
                  type="date"
                  className="input-base"
                  value={form.start_date}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      start_date: e.target.value,
                    }))
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                  End Date
                </label>

                <input
                  type="date"
                  className="input-base"
                  value={form.due_date}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      due_date: e.target.value,
                    }))
                  }
                />
              </div>

            </div>

            {/* Color */}
            <div>
              <label className='block text-xs font-medium text-text-secondary mb-1'>
                  Accent Color
              </label>
              <div className="flex gap-2">
                {COLORS.map(c => (
                  <button 
                    key={c}
                    type="button"
                    className={`w-6 h-6 rounded-full transition-all ${form.color === c ? 'rind-2 ring-offset-1 ring-accent scale-110' : 'hover:scale-110'}`}
                    style={{ backgroundColor: c}}
                    onClick={() => setForm(f => ({ ...f, color: f.color === c ? '' : c}))}
                  />
                ))}
              </div>
            </div>
            <p className='text-xs text-muted pt-1'>
              <span className='text-cancelled-fg'>*</span> Name is required . All other fields are optional
            </p>
          </form>

          <div className="flex gap-2 justify-end px-6 py-4 border-t border-border-light">
            <Dialog.Close className='btn-secondary'>Cancel</Dialog.Close>
            <button type="submit" form="" className='btn-primary' disabled={saving} onClick={handleSubmit}>
              {saving ? 'Saving...' : feature ? 'Save changes' : 'Create Project'}
            </button>
          </div>

        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function SelectField({label, value, onChange, options, required}: {
  label: string
  value: string
  onChange: (v:string) => void
  options: { value: string, label: string }[]
  required?: boolean
}) {
  return (
    <div>
      <label className='block text-xs font-medium text-text-secondary mb-1'>
        {label}{required && <span className='text-cancelled-fg ml-0.5'>*</span>}
      </label>
      <select
        className='input-base'
        value={value}
        onChange={e => onChange(e.target.value)}
      >
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}