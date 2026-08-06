import * as Dialog from '@radix-ui/react-dialog'
import { X, AlertCircle } from 'lucide-react'
import { useState, useEffect } from 'react'
import type { LearningField } from '../../types'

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

const Req = () => (
  <span className="text-cancelled-fg ml-0.5">*</span>
)

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  field?: LearningField | null
  onSave: (data: Partial<LearningField>) => Promise<void>
}

export function FieldModal({
  open,
  onOpenChange,
  field,
  onSave,
}: Props) {
  const [form, setForm] = useState({
    name: '',
    description: '',
    color: '',
  })

  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (field) {
      setForm({
        name: field.name,
        description: field.description ?? '',
        color: field.color ?? '',
      })
    } else {
      setForm({
        name: '',
        description: '',
        color: '',
      })
    }

    setError('')
  }, [field, open])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!form.name.trim()) {
      setError('Name is required')
      return
    }

    setSaving(true)

    try {
      await onSave({
        ...form,
        description: form.description || undefined,
        color: form.color || undefined,
      })

      onOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 animate-fade-in" />

        <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm bg-surface rounded-2xl shadow-modal z-50 animate-fade-in overflow-hidden">

          <div className="flex items-center justify-between px-5 py-4 border-b border-border-light">
            <Dialog.Title className="font-semibold text-text-base text-sm">
              {field ? 'Edit Field' : 'New Learning Field'}
            </Dialog.Title>

            <Dialog.Close className="p-1 rounded-lg hover:bg-canvas text-text-muted">
              <X className="w-4 h-4" />
            </Dialog.Close>
          </div>

          <form onSubmit={submit} className='p-5 space-y-3'>
            <div>
                <label className='block text-xs font-medium text-text-secondary mb-1'>Name <Req /></label>
                <input
                    className={`input-base ${error ? 'board-cancelled-fg' : ''}`}
                    placeholder='e.g. DSA, System Design...'
                    value={form.name}
                    autoFocus
                    onChange={e => { setForm(f => ({ ...f, name: e.target.value})); setError('')}}
                />
                {error && <p className='flex items-center gap-1 mt-1 text-xs text-cancelled-fg'><AlertCircle className='w-3 h-3' />{error}</p>}
            </div>
            <div>
                <label className='block text-xs font-medium text-text-secondary mb-1'>Description</label>
                <textarea className='input-base resize-none' rows={2} placeholder='Optional description...'
                    value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))} />
            </div>
            <div>
                <label className='block text-xs font-medium text-text-secondary mb-1'>Accent Color</label>
                <div className="flex gap-2">
                    {COLORS.map(c => (
                        <button key={c} type="button" 
                            className={`w-6 h-6 rounded-full transition-all ${form.color === c ? 'ring-2 ring-offset-1 ring-accent scale-110':'hover-scale-110'}`}
                            style={{backgroundColor: c}} onClick={() => setForm(f => ({...f, color: f.color === c ? '':c}))}
                        />
                    ))}
                </div>
            </div>
          </form>
          <div className="flex gap-2 justify-end px-5 py-4 border-t border-border-light">
            <Dialog.Close className='btn-secondary'>Cancel</Dialog.Close>
            <button className='btn-primary' disabled={saving} onClick={submit}>{saving ? 'Saving...' : field ? 'Save' : 'Create Field'}</button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}