import { useRef, useMemo } from 'react'
import {
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  differenceInCalendarDays,
  eachMonthOfInterval,
  format,
  parseISO,
  isToday,
  startOfDay,
} from 'date-fns'

import type { Feature } from '../../types'
import { CATEGORIES } from '../../types'
import { useStore } from '../../store'

const DAY_PX = 10 // pixels per day

const categoryBar: Record<string, string> = {
  work: 'bg-work-fg',
  side_project: 'bg-side-fg',
  learning: 'bg-learn-fg',
  other: 'bg-other-fg',
}

const categoryBarLight: Record<string, string> = {
  work: 'bg-work-bg border-work-fg/40',
  side_project: 'bg-side-bg border-side-fg/40',
  learning: 'bg-learn-bg border-learn-fg/40',
  other: 'bg-other-bg border-other-fg/40',
}

interface Props {
  features: Feature[]
}

export function FeatureTimeline({ features }: Props) {
  const { navigate } = useStore()
  const scrollRef = useRef<HTMLDivElement>(null)

  const today = startOfDay(new Date())

  // Determine date range
  const dates = features
    .flatMap(f => [
      f.start_date ? parseISO(f.start_date) : null,
      f.due_date ? parseISO(f.due_date) : null,
    ])
    .filter(Boolean) as Date[]

  const rangeStart = startOfMonth(
    dates.length > 0
      ? new Date(
          Math.min(
            today.getTime(),
            ...dates.map(d => d.getTime())
          )
        )
      : subMonths(today, 1)
  )

  const rangeEnd = endOfMonth(
    dates.length > 0
      ? new Date(
          Math.max(
            addMonths(today, 3).getTime(),
            ...dates.map(d => d.getTime())
          )
        )
      : addMonths(today, 4)
  )

  const totalDays =
    differenceInCalendarDays(rangeEnd, rangeStart) + 1

  const totalWidth = totalDays * DAY_PX

  const months = eachMonthOfInterval({
    start: rangeStart,
    end: rangeEnd,
  })

  const getLeft = (date: Date) =>
    Math.max(
      0,
      differenceInCalendarDays(date, rangeStart)
    ) * DAY_PX

  const getWidth = (start: Date, end: Date) =>
    Math.max(
      1,
      differenceInCalendarDays(end, start) + 1
    ) * DAY_PX

  const todayLeft =
    differenceInCalendarDays(today, rangeStart) * DAY_PX

  // Group by category
  const grouped = CATEGORIES.map(cat => ({
    ...cat,
    items: features.filter(
      f => f.category === cat.value
    ),
  })).filter(g => g.items.length > 0)

  // Features with no dates
  const undated = features.filter(
    f => !f.start_date && !f.due_date
  )

  const ROW_H = 40
  const LABEL_W = 180

  return (
    <div className="h-full flex flex-col overflow-hidden">

      {/* Legend */}
      <div className="flex items-center gap-4 px-6 py-2 border-b border-border-light bg-surface text-xs text-text-muted flex-shrink-0">

        {CATEGORIES.map(c => (
          <span
            key={c.value}
            className="flex items-center gap-1.5"
          >
            <span
              className={`w-3 h-3 rounded-sm ${categoryBar[c.value]}`}
            />
            {c.label}
          </span>
        ))}

        <span className="ml-auto flex items-center gap-1.5">
          <span className="w-px h-4 bg-accent" />
          Today
        </span>

      </div>

      {/* Timeline body */}
      <div
        className="flex-1 overflow-auto"
        ref={scrollRef}
      >
        <div
          className="flex"
          style={{
            minWidth: `${LABEL_W + totalWidth}px`,
          }}
        >
          {/* Left labels */}
          <div
            className="flex-shrink-0 bg-surface border-r border-border-light"
            style={{ width: LABEL_W }}
          >
            <div className="h-8 border-b border-border-light" />

            {grouped.map(group => (
              <div key={group.value}>

                {/* Category */}
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-canvas border-b border-border-light">
                  <span className="text-xs font-medium text-text-secondary truncate">
                    {group.label}
                  </span>
                </div>

                {/* Features */}
                {group.items.map(f => (
                  <div
                    key={f.id}
                    className="flex items-center px-3 border-b border-border-light cursor-pointer hover:bg-canvas transition-colors"
                    style={{ height: ROW_H }}
                    onClick={() =>
                      navigate('project-detail', f.id)
                    }
                  >
                    <span className="text-xs text-text-base truncate font-medium">
                      {f.name}
                    </span>
                  </div>
                ))}

              </div>
            ))}

            {undated.length > 0 && (
              <>
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-canvas border-b border-border-light">
                  <span className="text-xs font-medium text-text-muted">
                    No dates
                  </span>
                </div>

                {undated.map(f => (
                  <div
                    key={f.id}
                    className="flex items-center px-3 border-b border-border-light cursor-pointer hover:bg-canvas"
                    style={{ height: ROW_H }}
                    onClick={() =>
                      navigate('project-detail', f.id)
                    }
                  >
                    <span className="text-xs text-text-base truncate">
                      {f.name}
                    </span>
                  </div>
                ))}
              </>
            )}

          </div>

          {/* Scrollable chart area */}
          <div
            className="flex-1 relative"
            style={{ width: totalWidth }}
          >
            {/* Month headers */}
            <div className="flex h-8 border-b border-border-light bg-surface sticky top-0 z-10">
              {months.map(month => {
                const left = getLeft(month)
                const daysInMonth =
                  differenceInCalendarDays(
                    endOfMonth(month),
                    startOfMonth(month)
                  ) + 1

                const w = daysInMonth * DAY_PX

                return (
                  <div
                    key={month.toISOString()}
                    className="flex items-center px-2 border-r border-border-light text-xs text-text-muted font-medium flex-shrink-0"
                    style={{ width: w }}
                  >
                    {format(month, 'MMM yyyy')}
                  </div>
                )
              })}
            </div>

            {/* Today line */}
            {todayLeft >= 0 && todayLeft <= totalWidth && (
              <div
                className="absolute top-8 bottom-0 w-px bg-accent z-20 pointer-events-none"
                style={{ left: todayLeft }}
              />
            )}

            {/* Grid lines (every month) */}
            {months.map(month => {
              const left = getLeft(month)

              return (
                <div
                  key={month.toISOString()}
                  className="absolute top-8 bottom-0 w-px bg-border-light"
                  style={{ left }}
                />
              )
            })}

            {/* Feature rows */}
            {grouped.map(group => (
              <div key={group.value}>
                {/* Category section header */}
                <div
                  className="border-b border-border-light bg-canvas"
                  style={{ height: 33 }}
                />

                {/* Feature bars */}
                {group.items.map(f => {
                  const start = f.start_date
                    ? parseISO(f.start_date)
                    : null

                  const end = f.due_date
                    ? parseISO(f.due_date)
                    : null

                  return (
                    <div
                      key={f.id}
                      className="relative border-b border-border-light hover:bg-canvas/50 transition-colors"
                      style={{ height: ROW_H }}
                    >
                      {start && end ? (
                        // Full bar: start → end
                        <div
                          className={`absolute top-1/2 -translate-y-1/2 rounded-full border cursor-pointer hover:opacity-80 transition-opacity flex 
                            items-center px-2 ${categoryBarLight[f.category]}`}
                          style={{
                            left: getLeft(start),
                            width: getWidth(start, end),
                            height: 24,
                          }}
                          onClick={() =>
                            navigate('project-detail', f.id)
                          }
                          title={`${f.name}\n${format(
                            start,
                            'MMM d'
                          )} → ${format(end, 'MMM d, yyyy')}`}
                        >
                          <span className="text-xs font-medium truncate text-text-base">
                            {f.name}
                          </span>
                        </div>
                      ) : start ? (
                        // Start only — open-ended arrow
                        <div
                          className={`absolute top-1/2 -translate-y-1/2 rounded-l-full border cursor-pointer hover:opacity-80 flex items-center px-2 
                            ${categoryBarLight[f.category]}`}
                          style={{
                            left: getLeft(start),
                            width: 120,
                            height: 24,
                          }}
                          onClick={() =>
                            navigate('project-detail', f.id)
                          }
                          title={`${f.name}\nFrom ${format(
                            start,
                            'MMM d'
                          )}`}
                        >
                          <span className="text-xs font-medium truncate text-text-base">
                            {f.name}
                          </span>

                          <span className="ml-1 text-text-muted">
                            →
                          </span>
                        </div>
                      ) : end ? (
                        // End only — deadline marker
                        <div
                          className={`absolute top-1/2 -translate-y-1/2 rounded-full border cursor-pointer hover:opacity-80 flex items-center px-2 ${categoryBarLight[f.category]}`}
                          style={{
                            left: Math.max(
                              0,
                              getLeft(end) - 100
                            ),
                            width: 100,
                            height: 24,
                          }}
                          onClick={() =>
                            navigate('project-detail', f.id)
                          }
                          title={`${f.name}\nDue ${format(
                            end,
                            'MMM d'
                          )}`}
                        >
                          <span className="text-xs font-medium truncate text-text-base">
                            {f.name}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            ))}

            {/* Undated rows (no bar, just empty) */}
            {undated.length > 0 && (
              <>
                <div
                  className="border-b border-border-light bg-canvas"
                  style={{ height: 33 }}
                />

                {undated.map(f => (
                  <div
                    key={f.id}
                    className="relative border-b border-border-light"
                    style={{ height: ROW_H }}
                  >
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-text-muted italic">
                      No dates set
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}