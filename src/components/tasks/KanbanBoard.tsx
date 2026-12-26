import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  pointerWithin,
  rectIntersection,
  CollisionDetection,
} from '@dnd-kit/core'

import { arrayMove } from '@dnd-kit/sortable'
import { useState } from 'react'

import type { Task, Status } from '../../types'
import { KanbanColumn } from './KanbanColumn'
import { KanbanCard } from './KanbanCard'
import { useStore } from '../../store'
import { TaskModal } from './TaskModal'

const STATUSES: Status[] = [
  'backlog',
  'prioritized',
  'in_progress',
  'on_hold',
  'completed',
  'cancelled',
]

// Drop on whatever is under the pointer, preferring a card over the column behind it.
// (closestCorners compares corner distances, so tall columns lose to cards in neighbouring ones.)
const collisionDetection: CollisionDetection = (args) => {
  const hits = pointerWithin(args)
  if (!hits.length) return rectIntersection(args)

  const cards = hits.filter(
    (h) => !STATUSES.includes(h.id as Status)
  )
  return cards.length ? cards : hits
}

interface Props {
  featureId?: string
  getProjectName?: (featureId?: string) => string | undefined
}

export function KanbanBoard({
  featureId,
  getProjectName,
}: Props) {
  const {
    tasks,
    moveTask,
    patchTaskLocal,
  } = useStore()

  const [activeTask, setActiveTask] = useState<Task | null>(null)
  const [newTaskStatus, setNewTaskStatus] =
    useState<Status | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  )

  const twoWeeksAgo = new Date(
    Date.now() - 14 * 24 * 60 * 60 * 1000
  ).toISOString()

  const getColumnTasks = (status: Status) =>
    tasks
      .filter((t) => {
        if (t.status !== status) return false

        // Hide completed/cancelled tasks older than 2 weeks
        if (
          (status === 'completed' ||
            status === 'cancelled') &&
          t.updated_at < twoWeeksAgo
        ) {
          return false
        }

        return true
      })
      .sort((a, b) => a.position - b.position)

  const handleDragStart = (e: DragStartEvent) => {
    const task = tasks.find(
      (t) => t.id === e.active.id
    )

    if (task) {
      setActiveTask(task)
    }
  }

  const handleDragEnd = async (
    e: DragEndEvent
  ) => {
    setActiveTask(null)

    const { active, over } = e

    if (!over) return

    const taskId = active.id as string

    const task = tasks.find(
      (t) => t.id === taskId
    )

    if (!task) return

    // Determine target status
    // 1. Dropped on column
    // 2. Dropped on another task

    const colStatus =
      over.data?.current?.status as
        | Status
        | undefined

    const overTask = tasks.find(
      (t) => t.id === (over.id as string)
    )

    const targetStatus: Status =
      colStatus ??
      overTask?.status ??
      task.status

    if (targetStatus !== task.status) {
      await moveTask(taskId, targetStatus)
    } else if (
      overTask &&
      over.id !== taskId
    ) {
      const colTasks = getColumnTasks(task.status)

      const oldIdx = colTasks.findIndex(
        (t) => t.id === taskId
      )

      const newIdx = colTasks.findIndex(
        (t) => t.id === over.id
      )

      if (
        oldIdx !== -1 &&
        newIdx !== -1 &&
        oldIdx !== newIdx
      ) {
        const reordered = arrayMove(
          colTasks,
          oldIdx,
          newIdx
        )

        const updates = reordered.map(
          (t, i) => ({
            id: t.id,
            position: i,
          })
        )

        await window.api.tasks.reorder(
          updates
        )

        for (const u of updates) {
          patchTaskLocal(u.id, {
            position: u.position,
          })
        }
      }
    }
  }

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        // Only auto-scroll near the very edge, so columns don't slide away while being aimed at
        autoScroll={{ threshold: { x: 0.05, y: 0.2 } }}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex gap-4 h-full overflow-x-auto pb-4">
          {STATUSES.map((status) => (
            <KanbanColumn
              key={status}
              status={status}
              tasks={getColumnTasks(status)}
              onAddTask={(s) =>
                setNewTaskStatus(s)
              }
              getProjectName={getProjectName}
            />
          ))}
        </div>

        <DragOverlay
          dropAnimation={{
            duration: 150,
            easing: 'ease',
          }}
        >
          {activeTask && (
            <KanbanCard
              task={activeTask}
              overlay
            />
          )}
        </DragOverlay>
      </DndContext>

      {newTaskStatus && (
        <TaskModal
          open={!!newTaskStatus}
          onOpenChange={(open) =>
            !open &&
            setNewTaskStatus(null)
          }
          featureId={featureId}
          defaultStatus={newTaskStatus}
        />
      )}
    </>
  )
}