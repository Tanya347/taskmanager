import { useState, useEffect } from 'react'
import { Plus, RefreshCw } from 'lucide-react'
import type { LearningField } from '../types'
import { FieldCard } from '../components/learning/FieldCard'
import { FieldModal } from '../components/learning/FieldModal'

const noStyle = { WebkitAppRegion: 'no-drag' } as React.CSSProperties

export function LearningPage() {
  const [fields, setFields] = useState<LearningField[]>([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editField, setEditField] = useState<LearningField | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      setFields(await window.api.learning.fields.list())
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleSave = async (data: Partial<LearningField>) => {
    if (editField) {
      await window.api.learning.fields.update(editField.id, data)

      setFields(prev =>
        prev.map(f =>
          f.id === editField.id
            ? { ...f, ...data }
            : f
        )
      )
    } else {
      const f = await window.api.learning.fields.create(data)
      setFields(prev => [f, ...prev])
    }
  }

  const handleDelete = async (id: string) => {
    await window.api.learning.fields.delete(id)
    setFields(prev => prev.filter(f => f.id !== id))
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      <div
        className="flex items-center justify-between px-6 py-3 border-b border-border-light bg-surface"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <div
          className="flex items-center gap-2"
          style={noStyle}
        >
          <h1 className="font-semibold text-text-base text-sm">
            Learning
          </h1>

          {loading && (
            <RefreshCw className="w-3.5 h-3.5 text-text-muted animate-spin" />
          )}
        </div>

        <button
          className="btn-primary flex items-center gap-1.5"
          style={noStyle}
          onClick={() => {
            setEditField(null)
            setModalOpen(true)
          }}
        >
          <Plus className="w-3.5 h-3.5" />
          New Field
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-6">
          {fields.length === 0 && !loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <span className="text-5xl mb-4">
                🎓
              </span>

              <h3 className="font-medium text-text-base mb-1">
                No learning fields yet
              </h3>

              <p className="text-text-muted text-sm mb-4">
                Create a field like "DSA" or "System Design" to get started
              </p>

              <button
                className="btn-primary flex items-center gap-1.5"
                onClick={() => setModalOpen(true)}
              >
                <Plus className="w-3.5 h-3.5" />
                New Field
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {fields.map(f => (
                <FieldCard
                  key={f.id}
                  field={f}
                  onEdit={field => {
                    setEditField(field)
                    setModalOpen(true)
                  }}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <FieldModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        field={editField}
        onSave={handleSave}
      />
    </div>
  )
}