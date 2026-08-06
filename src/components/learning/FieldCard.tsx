import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { useState } from 'react'
import type { LearningField } from '../../types'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { useStore } from '../../store'

interface Props {
  field: LearningField
  onEdit: (f: LearningField) => void
  onDelete: (id: string) => void
}

export function FieldCard({ field, onEdit, onDelete }: Props) {
  const { navigate } = useStore()

  const [confirmDelete, setConfirmDelete] = useState(false)

  const progress = field.subtopic_count
    ? Math.round(
        ((field.completed_subtopic_count ?? 0) / field.subtopic_count) * 100
      )
    : null

  return (
    <>
      <div
        className="card overflow-hidden cursor-pointer hover:shadow-card transition-all group flex flex-col"
        onClick={() => navigate('learning-field', field.id)}
      >
        {/* Color bar */}
        <div
          className="h-1.5 w-full"
          style={{ backgroundColor: field.color ?? '#A8C5E8' }}
        />

        <div className="p-4 flex-1 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-2">
            <h3 className="font-semibold text-text-base text-base truncate flex-1">
              {field.name}
            </h3>

            <div
              className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
              onClick={e => e.stopPropagation()}
            >
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button className="p-1 rounded-lg hover:bg-canvas text-text-muted">
                    <MoreHorizontal className="w-3.5 h-3.5" />
                  </button>
                </DropdownMenu.Trigger>

                <DropdownMenu.Portal>
                  <DropdownMenu.Content className="bg-surface border border-border-light rounded-xl shadow-card py-1 w-32 z-50">
                    <DropdownMenu.Item
                      className="flex items-center gap-2 px-3 py-1.5 text-sm text-text-secondary hover:bg-canvas cursor-pointer"
                      onClick={() => onEdit(field)}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </DropdownMenu.Item>

                    <DropdownMenu.Item
                      className="flex items-center gap-2 px-3 py-1.5 text-sm text-cancelled-fg hover:bg-cancelled-bg cursor-pointer"
                      onClick={() => setConfirmDelete(true)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            </div>
          </div>

          {field.description && (
            <p className="text-xs text-text-secondary line-clamp-2 mb-3">
              {field.description}
            </p>
          )}

          <div className="mt-auto space-y-2">
            <div className="flex items-center gap-3 text-xs text-text-muted">
              <span>{field.topic_count ?? 0} topics</span>

              {(field.in_progress_count ?? 0) > 0 && (
                <span className="text-inprogress-fg font-medium">
                  {field.in_progress_count} in progress
                </span>
              )}
            </div>

            {(field.subtopic_count ?? 0) > 0 && progress !== null && (
              <div>
                <div className="flex justify-between text-xs text-text-muted mb-1">
                  <span>
                    {field.completed_subtopic_count}/{field.subtopic_count} subtopics
                  </span>
                  <span>{progress}%</span>
                </div>

                <div className="h-1 bg-border-base rounded-full overflow-hidden">
                  <div
                    className="h-full bg-completed-fg rounded-full"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete "${field.name}"?`}
        message="All topics and subtopics will be removed."
        confirmLabel="Delete"
        onConfirm={() => onDelete(field.id)}
        danger
      />
    </>
  )
}