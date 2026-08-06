import { useState, useEffect, useCallback } from 'react'
import { Plus, Search } from 'lucide-react'
import { format, parseISO, getMonth, getYear } from 'date-fns'
import type { JournalEntry, JournalDateGroup } from '../types'
import { JournalEntryCard } from '../components/journal/JournalEntryCard'
import { JournalSearch } from '../components/journal/JournalSearch'

const noStyle = { WebkitAppRegion: 'no-drag' } as React.CSSProperties

export function JournalPage() {
  const [dates, setDates] = useState<JournalDateGroup[]>([])
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  )
  const [entries, setEntries] = useState<JournalEntry[]>([])
  const [searchOpen, setSearchOpen] = useState(false)

  const todayStr = new Date().toISOString().split('T')[0]

  const loadDates = async () => {
    const d = await window.api.journal.listDates()
    setDates(d as JournalDateGroup[])
  }

  const loadEntries = async (date: string) => {
    const e = await window.api.journal.listByDate(date)
    setEntries(e)
  }

  useEffect(() => {
    loadDates()
    loadEntries(selectedDate)
  }, [])

  useEffect(() => {
    loadEntries(selectedDate)
  }, [selectedDate])

  // Cmd+K shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const createEntry = async () => {
    const entry = await window.api.journal.create({
      date: selectedDate,
      title: '',
      tags: [],
    })

    setEntries(prev => [entry, ...prev])

    if (!dates.find(d => d.date === selectedDate)) {
      setDates(prev => [{ date: selectedDate, count: 1 }, ...prev])
    } else {
      setDates(prev =>
        prev.map(d =>
          d.date === selectedDate
            ? { ...d, count: d.count + 1 }
            : d
        )
      )
    }
  }

  const updateEntry = async (
    id: string,
    data: Partial<JournalEntry>
  ) => {
    // Never pass undefined values — causes silent DB update failures
    const clean: Record<string, unknown> = {}

    for (const [k, v] of Object.entries(data)) {
      if (v !== undefined) clean[k] = v
    }

    await window.api.journal.update(id, clean)

    setEntries(prev =>
      prev.map(e =>
        e.id === id
          ? { ...e, ...data }
          : e
      )
    )
  }

  const deleteEntry = async (id: string) => {
    await window.api.journal.delete(id)

    setEntries(prev =>
      prev.filter(e => e.id !== id)
    )

    await loadDates()
  }

  // Group dates by month
  const monthGroups = dates.reduce((acc, d) => {
    const key = `${getYear(parseISO(d.date))}-${String(
      getMonth(parseISO(d.date)) + 1
    ).padStart(2, '0')}`

    if (!acc[key]) acc[key] = []

    acc[key].push(d)

    return acc
  }, {} as Record<string, JournalDateGroup[]>)

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div
        className="flex items-center justify-between px-6 py-3 border-b border-border-light bg-surface"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <div className="flex items-center gap-2" style={noStyle}>
          <h1 className="font-semibold text-text-base text-sm">
            Journal
          </h1>

          <span className="text-xs text-text-muted">
            {format(
              parseISO(selectedDate),
              'EEEE, MMMM d, yyyy'
            )}
          </span>
        </div>

        <div className="flex items-center gap-2" style={noStyle}>
          <button
            className="btn-ghost flex items-center gap-1.5 text-xs"
            onClick={() => setSearchOpen(true)}
          >
            <Search className="w-3.5 h-3.5" />
            Search
          </button>

          <button
            className="btn-primary flex items-center gap-1.5"
            onClick={createEntry}
          >
            <Plus className="w-3.5 h-3.5" />
            New Entry
          </button>
        </div>
      </div>

      <div className="flex-1 flex min-h-0">
  {/* Date sidebar */}
  <div className="w-48 flex-shrink-0 border-r border-border-light bg-sidebar flex flex-col">
    {/* Today shortcut */}
    <button
      className={`flex items-center justify-between px-3 py-2.5 border-b border-border-light text-xs font-medium transition-colors ${
        selectedDate === todayStr
          ? 'bg-accent-light text-accent'
          : 'text-text-secondary hover:bg-border-light'
      }`}
      onClick={() => setSelectedDate(todayStr)}
    >
      <span>Today</span>

      {dates.find(d => d.date === todayStr) && (
        <span className="bg-accent text-white px-1.5 py-px rounded-full text-xs">
          {dates.find(d => d.date === todayStr)?.count}
        </span>
      )}
    </button>

    <div className="flex-1 overflow-y-auto py-1">
      {Object.entries(monthGroups)
        .sort(([a], [b]) => b.localeCompare(a))
        .map(([monthKey, monthDates]) => (
          <div key={monthKey}>
            <p className="px-3 py-1 text-xs font-semibold text-text-muted uppercase tracking-wide sticky top-0 bg-sidebar">
              {format(parseISO(`${monthKey}-01`), 'MMMM yyyy')}
            </p>

            {monthDates
              .sort((a, b) => b.date.localeCompare(a.date))
              .map(d => (
                <button
                  key={d.date}
                  className={`w-full flex items-center justify-between px-3 py-1.5 text-xs transition-colors ${
                    selectedDate === d.date
                      ? 'bg-accent-light text-accent font-medium border-r-2 border-accent'
                      : 'text-text-secondary hover:bg-border-light'
                  }`}
                  onClick={() => setSelectedDate(d.date)}
                >
                  <span>{format(parseISO(d.date), 'MMM d')}</span>

                  <span
                    className={`px-1.5 py-px rounded-full ${
                      selectedDate === d.date
                        ? 'bg-accent text-white'
                        : 'bg-border-base text-text-muted'
                    }`}
                  >
                    {d.count}
                  </span>
                </button>
              ))}
          </div>
        ))}
    </div>
  </div>

  {/* Entries area */}
<div className="flex-1 flex flex-col overflow-hidden">
  <div className="flex-1 overflow-y-auto p-6">
    {entries.length === 0 ? (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <span className="text-4xl mb-3">📖</span>

        <p className="font-medium text-text-base mb-1">
          No entries for {format(parseISO(selectedDate), 'MMMM d')}
        </p>

        <p className="text-text-muted text-sm mb-4">
          Capture what you learned, read, or thought about today
        </p>

        <button
          className="btn-primary flex items-center gap-1.5"
          onClick={createEntry}
        >
          <Plus className="w-3.5 h-3.5" />
          New Entry
        </button>
      </div>
    ) : (
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {entries.map(entry => (
          <JournalEntryCard
            key={entry.id}
            entry={entry}
            onUpdate={data => updateEntry(entry.id, data)}
            onDelete={() => deleteEntry(entry.id)}
          />
        ))}
      </div>
    )}
  </div>
</div>
    </div>

    <JournalSearch
  open={searchOpen}
  onClose={() => setSearchOpen(false)}
  onSelectDate={date => {
    setSelectedDate(date)
    setSearchOpen(false)
  }}
/>
</div>
  )
}




