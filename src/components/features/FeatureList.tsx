import { useState } from 'react'
import {
  Pencil,
  Trash2,
  ExternalLink,
  Calendar,
  ChevronUp,
  ChevronDown,
  Plus,
} from 'lucide-react'

import type { Feature } from '../../types'
import { CATEGORIES } from '../../types'
import { StatusBadge } from '../common/StatusBadge'
import { PriorityBadge } from '../common/PriorityBadge'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { useStore } from '../../store'
import { format } from 'date-fns'

type SortKey =
  | 'name'
  | 'status'
  | 'priority'
  | 'category'
  | 'due_date'
  | 'updated_at'

interface Props {
  features: Feature[]
  onEdit: (f: Feature) => void
  onNew: () => void
}

export function FeatureList({
  features,
  onEdit,
  onNew,
}: Props) {
  const { navigate, deleteFeature, deleteFeatures } = useStore()

  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [sortKey, setSortKey] = useState<SortKey>('updated_at')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [confirmDelete, setConfirmDelete] = useState<Feature | null>(null)
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false)

  const sorted = [...features].sort((a, b) => {
    const aVal = String(a[sortKey] ?? '')
    const bVal = String(b[sortKey] ?? '')
    return sortDir === 'asc'
      ? aVal.localeCompare(bVal)
      : bVal.localeCompare(aVal)
  })

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const toggleAll = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setSelected(
      e.target.checked
        ? new Set(features.map(f => f.id))
        : new Set()
    )
  }

  const toggleOne = (id: string) => {
    setSelected(prev => {
      const s = new Set(prev)
      s.has(id) ? s.delete(id) : s.add(id)
      return s
    })
  }

  const SortIcon = ({ k }: { k: SortKey }) => {
    if (sortKey !== k) {
      return (
        <ChevronUp className="w-3 h-3 text-text-muted opacity-0 group-hover:opacity-50" />
      )
    }

    return sortDir === 'asc' ? (
      <ChevronUp className="w-3 h-3 text-accent" />
    ) : (
      <ChevronDown className="w-3 h-3 text-accent" />
    )
  }

  const getCategoryLabel = (cat: string) =>
    CATEGORIES.find(c => c.value === cat)?.label ?? cat

  return (
    <div className="h-full flex flex-col">

      {/* Toolbar */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-border-light bg-surface">
        <div className="flex items-center gap-3">

          {selected.size > 0 && (
            <button
              className="btn-danger flex items-center gap-1.5 text-xs"
              onClick={() => setConfirmBulkDelete(true)}
            >
              <Trash2 className="w-3 h-3" />
              Delete {selected.size}
            </button>
          )}

          {selected.size === 0 && (
            <span className="text-sm text-text-muted">
              {features.length} features
            </span>
          )}

        </div>

        <button
          className="btn-primary flex items-center gap-1.5"
          onClick={onNew}
        >
          <Plus className="w-3.5 h-3.5" />
          New
        </button>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-sm border-collapse">

          <thead className="sticky top-0 bg-surface z-10">
            <tr className="border-b border-border-light">

              <th className="w-10 py-2 pl-6 pr-2">
                <input
                  type="checkbox"
                  className="accent-accent"
                  checked={
                    selected.size === features.length &&
                    features.length > 0
                  }
                  onChange={toggleAll}
                />
              </th>

              {(
                [
                  ['name', 'Name'],
                  ['category', 'Category'],
                  ['status', 'Status'],
                  ['priority', 'Priority'],
                  ['due_date', 'Due Date'],
                  ['updated_at', 'Updated'],
                ] as [SortKey, string][]
              ).map(([key, label]) => (
                <th
                  key={key}
                  className="text-left py-2 px-3 text-xs font-medium text-text-muted cursor-pointer group hover:text-text-base whitespace-nowrap"
                  onClick={() => toggleSort(key)}
                >
                  <span className="flex items-center gap-1">
                    {label}
                    <SortIcon k={key} />
                  </span>
                </th>
              ))}

              <th className="w-16 py-2 pr-6" />
            </tr>
          </thead>

        <tbody>
  {sorted.map(feature => (
    <tr
      key={feature.id}
      className={`border-b border-border-light hover:bg-canvas transition-colors cursor-pointer group ${
        selected.has(feature.id) ? 'bg-accent-light' : ''
      }`}
    >
      <td
        className="w-10 py-2.5 pl-6 pr-2"
        onClick={e => e.stopPropagation()}
      >
        <input
          type="checkbox"
          className="accent-accent"
          checked={selected.has(feature.id)}
          onChange={() => toggleOne(feature.id)}
        />
      </td>

      <td
        className="py-2.5 px-3"
        onClick={() => navigate('project-detail', feature.id)}
      >
        <span className="font-medium text-text-base truncate max-w-xs">
          {feature.name}
        </span>
      </td>

      <td
        className="py-2.5 px-3"
        onClick={() => navigate('project-detail', feature.id)}
      >
      </td>

      <td
        className="py-2.5 px-3"
        onClick={() => navigate('project-detail', feature.id)}
      >
        <StatusBadge status={feature.status} size="sm" />
      </td>

      <td
        className="py-2.5 px-3"
        onClick={() => navigate('project-detail', feature.id)}
      >
        <PriorityBadge priority={feature.priority} />
      </td>

      <td
        className="py-2.5 px-3 text-xs text-text-muted"
        onClick={() => navigate('project-detail', feature.id)}
      >
        {feature.due_date
          ? format(new Date(feature.due_date), 'MMM d')
          : '—'}
      </td>

      <td
        className="py-2.5 px-3 text-xs text-text-muted"
        onClick={() => navigate('project-detail', feature.id)}
      >
        {format(new Date(feature.updated_at), 'MMM d')}
      </td>

      <td
        className="py-2.5 pr-6"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            className="p-1 rounded hover:bg-border-base text-text-muted transition-colors"
            onClick={() => onEdit(feature)}
          >
            <Pencil className="w-3 h-3" />
          </button>

          <button
            className="p-1 rounded hover:bg-cancelled-bg text-text-muted hover:text-cancelled-fg transition-colors"
            onClick={() => setConfirmDelete(feature)}
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </td>
    </tr>
  ))}
</tbody>
    </table>

{features.length === 0 && (
  <div className="flex flex-col items-center justify-center py-20 text-center">
    <p className="text-text-muted text-sm">No features found</p>

    <button
      className="btn-primary mt-4 flex items-center gap-1.5"
      onClick={onNew}
    >
      <Plus className="w-3.5 h-3.5" />
      New Feature
    </button>
  </div>
)}
 
 </div>

<ConfirmDialog
      open={!!confirmDelete}
      onOpenChange={open => !open && setConfirmDelete(null)}
      title="Delete Project"
      message={`Delete "${confirmDelete?.name}"? This cannot be undone.`}
      confirmLabel="Delete"
      onConfirm={() => {
        if (confirmDelete) {
          deleteFeature(confirmDelete.id)
        }
      }}
      danger
    />

    <ConfirmDialog
      open={confirmBulkDelete}
      onOpenChange={setConfirmBulkDelete}
      title={`Delete ${selected.size} Projects`}
      message="This will permanently delete the selected features and all their tasks."
      confirmLabel={`Delete ${selected.size}`}
      onConfirm={() => {
        deleteFeatures(Array.from(selected))
        setSelected(new Set())
      }}
      danger
    />
  </div>
)
}