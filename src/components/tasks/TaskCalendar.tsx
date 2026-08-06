import { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isToday,
  isSameDay,
  parseISO,
} from 'date-fns'

import type { Task } from '../../types'
import { StatusBadge } from '../common/StatusBadge'
import { useStore } from '../../store'
import { TaskModal } from './TaskModal'

const statusDot: Record<string, string> = {
  backlog: 'bg-backlog-fg',
  in_progress: 'bg-inprogress-fg',
  completed: 'bg-completed-fg',
  cancelled: 'bg-cancelled-fg',
}

interface Props {
  featureId?: string
  getProjectName?: (featureId?: string) => string | undefined
  hideNewButton?: boolean
}

export function TaskCalendar({
  featureId,
  getProjectName,
  hideNewButton,
}: Props) {
  const { tasks, openDrawer } = useStore()

  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDay, setSelectedDay] = useState<Date | null>(null)
  const [newTask, setNewTask] = useState(false)

  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(currentDate)

  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 })
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })

  const days = eachDayOfInterval({
    start: calStart,
    end: calEnd,
  })

  const tasksWithDates = tasks.filter(t => t.due_date)

  const getTasksForDay = (day: Date) =>
    tasksWithDates.filter(t =>
      isSameDay(parseISO(t.due_date!), day)
    )

  const selectedDayTasks = selectedDay
    ? getTasksForDay(selectedDay)
    : []

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Calendar header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border-light">
        <div className="flex items-center gap-3">
          <button
            onClick={() =>
              setCurrentDate(
                d => new Date(d.getFullYear(), d.getMonth() - 1)
              )
            }
            className="p-1 rounded-lg hover:bg-canvas text-text-muted"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <h3 className="font-semibold text-text-base text-sm w-36 text-center">
            {format(currentDate, 'MMMM yyyy')}
          </h3>

          <button
            onClick={() =>
              setCurrentDate(
                d => new Date(d.getFullYear(), d.getMonth() + 1)
              )
            }
            className="p-1 rounded-lg hover:bg-canvas text-text-muted"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            className="text-xs text-accent hover:underline"
            onClick={() => setCurrentDate(new Date())}
          >
            Today
          </button>
        </div>

        {!hideNewButton && (
          <button
            className="btn-primary flex items-center gap-1.5 text-xs"
            onClick={() => setNewTask(true)}
          >
            <Plus className="w-3 h-3" />
            New Task
          </button>
        )}
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Calendar grid */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Day names */}
          <div className="grid grid-cols-7 border-b border-border-light">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
              <div
                key={d}
                className="py-1.5 text-center text-xs font-medium text-text-muted"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Days */}
          <div className="flex-1 grid grid-cols-7 auto-rows-fr overflow-hidden">
            {days.map(day => {
  const dayTasks = getTasksForDay(day)
  const isSelected = selectedDay && isSameDay(day, selectedDay)
  const isCurrentMonth = isSameMonth(day, currentDate)
  const today = isToday(day)

  return (
    <div
      key={day.toISOString()}
      className={`border-r border-b border-border-light p-1 cursor-pointer transition-colors min-h-[60px] overflow-hidden ${
        !isCurrentMonth
          ? 'bg-canvas/50'
          : 'hover:bg-canvas'
      } ${isSelected ? 'bg-accent-light' : ''}`}
      onClick={() =>
        setSelectedDay(
          isSameDay(day, selectedDay ?? new Date(0)) ? null : day
        )
      }
    >
      <div
        className={`text-xs font-medium mb-1 w-5 h-5 flex items-center justify-center rounded-full ${
          today
            ? 'bg-accent text-white'
            : isCurrentMonth
              ? 'text-text-base'
              : 'text-text-muted'
        }`}
      >
        {format(day, 'd')}
      </div>

      <div className="space-y-0.5">
        {dayTasks.slice(0, 2).map(t => (
          <div
            key={t.id}
            className="flex items-center gap-1 px-1 py-px rounded text-xs bg-surface hover:bg-border-light transition-colors truncate"
            onClick={e => {
              e.stopPropagation()
              openDrawer(t.id)
            }}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${statusDot[t.status]}`}
            />
            <span className="truncate text-text-secondary">
              {t.name}
            </span>
          </div>
        ))}

        {dayTasks.length > 2 && (
          <div className="text-xs text-text-muted px-1">
            +{dayTasks.length - 2} more
          </div>
        )}
      </div>
    </div>
  )
})}
</div>
</div>

{/* Selected day panel */}
{selectedDay && (
    <div className="w-56 border-l border-border-light flex flex-col bg-surface">
        <div className="px-3 py-2.5 border-b border-border-light">
            <p className='font-medium text-text-base text-sm'>{format(selectedDay, 'EEEE, MMM d')}</p>
            <p className='text-xs text-text-muted'>{selectedDayTasks.length} task{selectedDayTasks.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {selectedDayTasks.length === 0 ? (
                <p className='text-xs text-text-muted text-center py-4'>No tasks</p>
            ):(
                selectedDayTasks.map(t => (
                    <div
                        key={t.id}
                        className="p-2 bg-canvas rounded-lg cursor-pointer hover:bg-border-light transition-colors"
                        onClick={() =>openDrawer(t.id)}
                    >
                        <p className='text-xs font-medium text-text-base truncate'>{t.name}</p>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <StatusBadge status={t.status} size="sm"/>
                            {getProjectName && t.feature_id && (
                                <span className='text-xs text-text-muted truncate'>{getProjectName(t.feature_id)}</span>
                            )}
                        </div>
                    </div>
                ))
            )}
        </div>
    </div>
)}

</div>
<TaskModal open={newTask} onOpenChange={setNewTask} featureId={featureId} />
</div>
  )}