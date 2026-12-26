import { useState } from 'react'
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  useDroppable,
  useDraggable,
} from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { Plus } from 'lucide-react'

import type { LearningSubtopic, LearningStatus } from '../../types'
import { LEARNING_STATUSES } from '../../types'
import { LearningStatusBadge } from './LearningStatusBadge'
import { format, parseISO } from 'date-fns'

const colConfig: Record<LearningStatus, { bg: string; border: string }> = {
  not_started: {
    bg: 'bg-backlog-bg/40',
    border: 'border-backlog-border',
  },
  prioritized: {
    bg: 'bg-accent-light/40',
    border: 'border-accent/30',
  },
  in_progress: {
    bg: 'bg-inprogress-bg/40',
    border: 'border-inprogress-border',
  },
  on_hold: {
    bg: 'bg-testing-bg/40',
    border: 'border-testing-border',
  },
  completed: {
    bg: 'bg-completed-bg/40',
    border: 'border-completed-border',
  },
}

interface Props {
  subtopics: LearningSubtopic[]
  onUpdateSubtopic: (
    id: string,
    data: Partial<LearningSubtopic>
  ) => Promise<void>
  onOpenSubtopic: (sub: LearningSubtopic) => void
}

export function SubtopicKanban({
  subtopics,
  onUpdateSubtopic,
  onOpenSubtopic,
}: Props) {
  const [activeId, setActiveId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  )

  const getCol = (status: LearningStatus) =>
    subtopics.filter((s) => s.status === status)

  const activeItem = subtopics.find((s) => s.id === activeId)

  const handleDragEnd = async (e: DragEndEvent) => {
    setActiveId(null)

    const { active, over } = e
    if (!over) return

    const id = active.id as string
    const item = subtopics.find((s) => s.id === id)
    if (!item) return

    const colStatus = over.data?.current?.status as
      | LearningStatus
      | undefined

    const overItemStatus = subtopics.find(
      (s) => s.id === (over.id as string)
    )?.status

    const target = colStatus ?? overItemStatus

    if (target && target !== item.status) {
      await onUpdateSubtopic(id, { status: target })
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={(e: DragStartEvent) =>
        setActiveId(e.active.id as string)
      }
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 h-full overflow-x-auto pb-4">
        {LEARNING_STATUSES.map((s) => {
          const col = colConfig[s.value]

          return (
            <Column
              key={s.value}
              status={s.value}
              label={s.label}
              items={getCol(s.value)}
              cfg={col}
              onOpenSubtopic={onOpenSubtopic}
            />
          )
        })}
      </div>

      <DragOverlay>
        {activeItem && (
          <div className="bg-surface rounded-xl p-3 shadow-card border border-border-light opacity-90 text-sm font-medium">
            {activeItem.name}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}

function Column({
  status,
  label,
  items,
  cfg,
  onOpenSubtopic,
}: {
  status: LearningStatus
  label: string
  items: LearningSubtopic[]
  cfg: { bg: string; border: string }
  onOpenSubtopic: (s: LearningSubtopic) => void
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
    data: { status },
  })

  return (
    <div
      className={`flex flex-col rounded-2xl ${cfg.bg} min-w-[220px] w-56 flex-shrink-0 ${
        isOver ? 'ring-2 ring-accent' : ''
      }`}
    >
      <div
        className={`flex items-center justify-between px-3 py-2.5 border-b ${cfg.border}`}
      >
        <LearningStatusBadge status={status} size="sm" />
        <span className="text-xs text-text-muted">
          {items.length}
        </span>
      </div>

      <div
        ref={setNodeRef}
        className="flex-1 p-2 space-y-2 min-h-[100px] overflow-y-auto"
      >
        {items.map((item) => (
          <SubCard
            key={item.id}
            item={item}
            onOpen={() => onOpenSubtopic(item)}
          />
        ))}

        {items.length === 0 && (
          <div className="flex items-center justify-center h-12 text-xs text-text-muted">
            Drop here
          </div>
        )}
      </div>
    </div>
  )
}

function SubCard({
  item,
  onOpen,
}: {
  item: LearningSubtopic
  onOpen: () => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: item.id,
  })

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.4 : 1,
      }}
      className="bg-surface rounded-xl p-3 shadow-soft border border-border-light cursor-pointer hover:shadow-card transition-all"
      onClick={onOpen} {...attributes} {...listeners}>
        <p className='text-sm font-medium text-text-base leading-snug'>{item.name}</p>
        {(item.start_date || item.end_date) && (
            <p className='text-xs text-text-muted mt-1'>
                {item.start_date ? format(parseISO(item.start_date), 'MMM d'):''}
                {item.end_date ? ` -> ${format(parseISO(item.end_date), 'MMM d')}`:''}
            </p>
        )}
      </div>
  )
}
