import * as Dialog from '@radix-ui/react-dialog'
import { useState, useEffect } from 'react'
import { Search, X, Calendar } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import type { JournalEntry } from '../../types'

interface Props {
  open: boolean
  onClose: () => void
  onSelectDate: (date: string) => void
}

export function JournalSearch({ open, onClose, onSelectDate }: Props) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<JournalEntry[]>([])
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    if (!query.trim()) {
      setResults([])
      return
    }

    const timer = setTimeout(async () => {
      setSearching(true)

      try {
        const r = await window.api.journal.search(query)
        setResults(r)
      } finally {
        setSearching(false)
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [query])

  useEffect(() => {
    if (!open) {
      setQuery('')
      setResults([])
    }
  }, [open])

  return (
    <Dialog.Root open={open} onOpenChange={o => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 animate-fade-in" />

        <Dialog.Content className="fixed left-1/2 top-1/4 -translate-x-1/2 w-full max-w-lg bg-surface rounded-2xl shadow-modal z-50 animate-fade-in overflow-hidden">
          <Dialog.Title className="sr-only">
            Search Journal
          </Dialog.Title>

          <div className="flex items-center gap-3 px-4 py-3 border-b border-border-light">
            <Search className="w-4 h-4 text-text-muted flex-shrink-0" />

            <input
              autoFocus
              className="flex-1 bg-transparent outline-none text-text-base text-sm placeholder:text-text-muted"
              placeholder="Search journal entries…"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />

            {query && (
              <button
                onClick={() => setQuery('')}
                className="text-text-muted hover:text-text-base"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            <kbd className="text-xs text-text-muted bg-canvas px-1.5 py-0.5 rounded border border-border-base">
              esc
            </kbd>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {searching && (
              <p className="text-center text-xs text-text-muted py-4">
                Searching…
              </p>
            )}

            {!searching && query && results.length === 0 && (
              <p className="text-center text-xs text-text-muted py-6">
                No entries found for "{query}"
              </p>
            )}

            {!query && (
              <p className="text-center text-xs text-text-muted py-6">
                Type to search your journal entries
              </p>
            )}

            {results.map(entry => (
              <button
                key={entry.id}
                className="w-full flex items-start gap-3 px-4 py-3 hover:bg-canvas text-left transition-colors border-b border-border-light last:border-0"
                onClick={() => onSelectDate(entry.date)}
              >
                <Calendar className="w-3.5 h-3.5 text-text-muted mt-0.5 flex-shrink-0" />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-text-base truncate">
                      {entry.title || 'Untitled'}
                    </span>
                  </div>

                  <p className="text-xs text-text-muted mt-0.5">
                    {format(parseISO(entry.date), 'MMMM d, yyyy')}
                  </p>

                  {(entry.tags ?? []).length > 0 && (
                    <div className="flex gap-1 mt-1 flex-wrap">
                      {(entry.tags ?? [])
                        .slice(0, 4)
                        .map(t => (
                          <span
                            key={t}
                            className="text-xs text-text-muted"
                          >
                            #{t}
                          </span>
                        ))}
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}