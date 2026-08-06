import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  Calendar,
  CheckSquare,
  MoreHorizontal,
  Trash2,
} from 'lucide-react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { useState } from 'react'
import type { Task } from '../../types'
import { PriorityBadge } from '../common/PriorityBadge'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { useStore } from '../../store'
import { format } from 'date-fns'

const typeColors: Record<string, string> = {
  feature: 'bg-inprogress-bg text-inprogress-fg',
  bug: 'bg-cancelled-bg text-cancelled-fg',
  chore: 'bg-backlog-bg text-backlog-fg',
  research: 'bg-learn-bg text-learn-fg',
  design: 'bg-other-bg text-other-fg',
  docs: 'bg-side-bg text-side-fg',
  other: 'bg-backlog-bg text-backlog-fg',
}

interface Props {
  task: Task
  overlay?: boolean
  projectName?: string
}

export function KanbanCard({
  task,
  overlay,
  projectName,
}: Props) {
  const { openDrawer, deleteTask } = useStore()
  const [confirmDelete, setConfirmDelete] = useState(false)

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: { task },
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging && !overlay ? 0.35 : 1,
  }

  const subtaskProgress = task.subtask_count
    ? `${task.completed_subtask_count ?? 0}/${task.subtask_count}`
    : null

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        className={`bg-surface rounded-xl p-3 shadow-soft border border-border-light cursor-pointer group hover:shadow-card transition-all ${
          overlay ? 'shadow-card rotate-1' : ''
        }`}
        onClick={() => openDrawer(task.id)}
        {...attributes}
        {...listeners}
      >
              <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`tag text-xs flex-shrink-0 ${
                typeColors[task.type] ?? typeColors.other
              }`}
            >
              {task.type}
            </span>

            {projectName && (
              <span
                className="text-xs text-text-muted truncate max-w-[90px]"
                title={projectName}
              >
                {projectName}
              </span>
            )}
          </div>

          <div
            className="opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => e.stopPropagation()}
          >
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button className="p-0.5 rounded hover:bg-canvas text-text-muted">
                  <MoreHorizontal className="w-3.5 h-3.5" />
                </button>
              </DropdownMenu.Trigger>

              <DropdownMenu.Portal>
                <DropdownMenu.Content className="bg-surface border border-border-light rounded-xl shadow-card py-1 w-32 z-50">
                  <DropdownMenu.Item
                    className="flex items-center gap-2 px-3 py-1.5 text-xs text-cancelled-fg hover:bg-cancelled-bg cursor-pointer"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </div>
                <p className="text-sm font-medium text-text-base leading-snug mb-2 line-clamp-2">
          {task.name}
        </p>

        <div className="flex items-center gap-3 flex-wrap">
          <PriorityBadge priority={task.priority} showLabel={false} />

          {subtaskProgress && (
            <span className="text-xs text-text-muted flex items-center gap-1">
              <CheckSquare className="w-3 h-3" />
              {subtaskProgress}
            </span>
          )}

          {task.due_date && (
            <span className="text-xs text-text-muted flex items-center gap-1 ml-auto">
              <Calendar className="w-3 h-3" />
              {format(new Date(task.due_date), 'MMM d')}
            </span>
          )}
        </div>
      </div>
            <ConfirmDialog
                open={confirmDelete}
                onOpenChange={setConfirmDelete}
                title="Delete Task"
                message={`Delete "${task.name}"? This cannot be undone.`}
                confirmLabel="Delete"
                onConfirm={() => deleteTask(task.id)}
                danger
            />
    </>
  )
}