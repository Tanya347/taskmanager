import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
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
  startOfDay,
  isWithinInterval
} from 'date-fns'

import type { LearningSubtopic } from '../../types'
import { LearningStatusBadge } from './LearningStatusBadge'

interface Props {
  subtopics: LearningSubtopic[]
  onOpenSubtopic: (s: LearningSubtopic) => void
}

// Status → bar colours
const barColors: Record<string, string> = {
  not_started: 'bg-backlog-bg text-backlog-fg',
  prioritized: 'bg-accent-light text-accent',
  in_progress: 'bg-inprogress-bg text-inprogress-fg',
  on_hold: 'bg-testing-bg text-testing-fg',
  completed: 'bg-completed-bg text-completed-fg'
}

/** Is `day` within this subtopic's date span? */
function inRange(day: Date, sub: LearningSubtopic): boolean {
  const s = sub.start_date ? startOfDay(parseISO(sub.start_date)) : null
  const e = sub.end_date ? startOfDay(parseISO(sub.end_date)) : null

  if (s && e) return isWithinInterval(day, { start: s, end: e })
  if (s) return isSameDay(day, s)
  if (e) return isSameDay(day, e)

  return false
}

/** Visual left edge: actual start day OR Monday (week-row boundary). */
function isVisualStart(day: Date, sub: LearningSubtopic): boolean {
  if (sub.start_date && isSameDay(startOfDay(parseISO(sub.start_date)), day))
    return true

  return day.getDay() === 1 // Monday
}

/** Visual right edge: actual end day OR Sunday (week-row boundary). */
function isVisualEnd(day: Date, sub: LearningSubtopic): boolean {
  if (sub.end_date && isSameDay(startOfDay(parseISO(sub.end_date)), day))
    return true

  return day.getDay() === 0 // Sunday
}

/** Show label only on the first visible cell of the span. */
function showLabel(day: Date, sub: LearningSubtopic): boolean {
  return isVisualStart(day, sub)
}

export function SubtopicCalendar({
  subtopics,
  onOpenSubtopic
}: Props) {
  const [current, setCurrent] = useState(new Date())
  const [selected, setSelected] = useState<Date | null>(null)

  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(current), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(current), { weekStartsOn: 1 })
  })

  const getSpanningSubtopics = (day: Date) =>
    subtopics.filter(s => inRange(day, s))

  const selectedItems = selected
    ? getSpanningSubtopics(selected)
    : []

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Month nav */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border-light flex-shrink-0">
        <button
          onClick={() =>
            setCurrent(d => new Date(d.getFullYear(), d.getMonth() - 1))
          }
          className="p-1 rounded hover:bg-canvas"
        >
          <ChevronLeft className="w-4 h-4 text-text-muted" />
        </button>

        <h3 className="font-semibold text-sm text-text-base w-32 text-center">
          {format(current, 'MMMM yyyy')}
        </h3>

        <button
          onClick={() =>
            setCurrent(d => new Date(d.getFullYear(), d.getMonth() + 1))
          }
          className="p-1 rounded hover:bg-canvas"
        >
          <ChevronRight className="w-4 h-4 text-text-muted" />
        </button>

        <button
          className="text-xs text-accent hover:underline"
          onClick={() => setCurrent(new Date())}
        >
          Today
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Calendar grid */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Day-of-week headers */}
          <div className="grid grid-cols-7 border-b border-border-light flex-shrink-0">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
              <div
                key={d}
                className="py-1.5 text-center text-xs font-medium text-text-muted"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Day cells */}
            <div
            className="flex-1 grid grid-cols-7 overflow-hidden"
            style={{ gridAutoRows: '1fr' }}
            >
            {days.map(day => {
                const daySubtopics = getSpanningSubtopics(day)
                const isSelected = selected && isSameDay(day, selected)
                const inMonth = isSameMonth(day, current)

                return (
                <div
                    key={day.toISOString()}
                    className={`border-r border-b border-border-light min-h-[60px] cursor-pointer flex flex-col overflow-hidden
                    ${!inMonth
                        ? 'bg-canvas/50'
                        : isSelected
                        ? 'bg-accent-light'
                        : 'hover:bg-canvas/80'
                    }`}
                    onClick={() =>
                    setSelected(prev =>
                        prev && isSameDay(prev, day) ? null : day
                    )
                    }
                >
                    {/* Date number */}
                    <div className="px-1 pt-1 pb-0.5">
                    <span
                        className={`text-xs font-medium w-5 h-5 flex items-center justify-center rounded-full
                        ${isToday(day)
                            ? 'bg-accent text-white'
                            : inMonth
                            ? 'text-text-base'
                            : 'text-text-muted'
                        }`}
                    >
                        {format(day, 'd')}
                    </span>
                    </div>

                    {/* Spanning event bars */}
                    <div className="flex-1 space-y-px pb-1">
                    {daySubtopics.slice(0, 3).map(sub => {
                        const vStart = isVisualStart(day, sub)
                        const vEnd = isVisualEnd(day, sub)
                        const label = showLabel(day, sub)
                        const color = barColors[sub.status] ?? barColors.not_started

                        // Rounding + margins based on position in span
                        let shapeClass: string

                        if (vStart && vEnd) {
                        shapeClass = 'rounded-full mx-1 px-2' // single day
                        } else if (vStart) {
                        shapeClass = 'rounded-l-full ml-1 mr-0 pl-2 pr-0' // span start
                        } else if (vEnd) {
                        shapeClass = 'rounded-r-full ml-0 mr-1 pl-1 pr-2' // span end
                        } else {
                        shapeClass = 'mx-0 px-1' // middle
                        }

                        return (
                        <div
                            key={sub.id}
                            className={`text-xs leading-5 h-5 flex items-center truncate cursor-pointer
                            ${color} ${shapeClass}`}
                            onClick={e => {
                            e.stopPropagation()
                            onOpenSubtopic(sub)
                            }}
                            title={sub.name}
                        >
                            {label && (
                            <span className="truncate font-medium text-xs">
                                {sub.name}
                            </span>
                            )}
                        </div>
                        )
                    })}

                    {daySubtopics.length > 3 && (
                        <div className="text-xs text-text-muted px-1">
                        +{daySubtopics.length - 3}
                        </div>
                    )}
                    </div>
                </div>
                )
            })}
            </div>
        </div>

        {/* Selected day detail panel */}
        {selected && selectedItems.length > 0 && (
        <div className="w-56 border-l border-border-light bg-surface flex flex-col flex-shrink-0">
            <div className="px-3 py-2.5 border-b border-border-light">
            <p className="font-medium text-text-base text-sm">
                {format(selected, 'EEEE, MMM d')}
            </p>
            <p className="text-xs text-text-muted">
                {selectedItems.length} subtopic
                {selectedItems.length !== 1 ? 's' : ''}
            </p>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {selectedItems.map(s => (
                <div
                key={s.id}
                className="p-2 bg-canvas rounded-lg cursor-pointer hover:bg-border-light transition-colors"
                onClick={() => onOpenSubtopic(s)}
                >
                <p className="text-xs font-medium text-text-base truncate">
                    {s.name}
                </p>

                <div className="flex items-center gap-2 mt-1">
                    <LearningStatusBadge status={s.status} size="sm" />
                    {s.topic_name && (
                    <span className="text-xs text-text-muted truncate">
                        {s.topic_name}
                    </span>
                    )}
                </div>

                {(s.start_date || s.end_date) && (
                    <p className='text-xs text-text-muted mt-1'>
                        {s.start_date && format(parseISO(s.start_date), 'MMM d')}
                        {s.start_date && s.end_date && ' -> '}
                        {s.end_date && format(parseISO(s.end_date), 'MMM d')}
                    </p>
                )}
                </div>
            ))}
            </div>
        </div>
        )}
      </div>
    </div>
  )
}


