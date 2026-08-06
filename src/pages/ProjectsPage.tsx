import { useState } from 'react'
import {
  Plus,
  LayoutGrid,
  List,
  Kanban,
  AlignLeft,
  RefreshCw,
} from 'lucide-react'

import { useStore } from '../store'
import type { Feature, ViewMode } from '../types'
import { CATEGORIES } from '../types'

import { FeatureCard } from '../components/features/FeatureCard'
import { FeatureList } from '../components/features/FeatureList'
import { FeatureModal } from '../components/features/FeatureModal'
import { FeatureKanbanBoard } from '../components/features/FeatureKanbanBoard'
import { FeatureTimeline } from '../components/features/FeatureTimeline'

const noStyle = {
  WebkitAppRegion: 'no-drag',
} as React.CSSProperties

const VIEWS: {
  key: ViewMode
  icon: React.ReactNode
  label: string
}[] = [
  {
    key: 'gallery',
    icon: <LayoutGrid className="w-3.5 h-3.5" />,
    label: 'Gallery',
  },
  {
    key: 'list',
    icon: <List className="w-3.5 h-3.5" />,
    label: 'List',
  },
  {
    key: 'kanban',
    icon: <Kanban className="w-3.5 h-3.5" />,
    label: 'Board',
  },
  {
    key: 'timeline',
    icon: <AlignLeft className="w-3.5 h-3.5" />,
    label: 'Timeline',
  },
]

export function ProjectsPage() {
  const {
    features,
    projectView,
    setProjectView,
    projectTypeFilter,
    setProjectTypeFilter,
    loadingFeatures,
  } = useStore()

  const [modalOpen, setModalOpen] = useState(false)
  const [editFeature, setEditFeature] = useState<Feature | null>(null)

  const openEdit = (f: Feature) => {
    setEditFeature(f)
    setModalOpen(true)
  }

  const openNew = () => {
    setEditFeature(null)
    setModalOpen(true)
  }

  const filtered = projectTypeFilter
    ? features.filter(f => f.category === projectTypeFilter)
    : features

  // Timeline and Board show all features
  const isFullView =
    projectView === 'timeline' || projectView === 'kanban'

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Top bar */}

    <div className="flex items-center justify-between px-6 py-3 border-b border-border-light bg-surface">
        <div className="flex items-center gap-2" style={noStyle}>
            <h1 className="font-semibold text-text-base text-sm">Projects</h1>
            {loadingFeatures && <RefreshCw className='w-3.5 h-3.5 text-text-muted animate-spin' />}
        </div>
        <div className="flex items-center gap-2" style={noStyle}>
        {/* View toggle */}
        <div className="flex items-center gap-0.5 bg-canvas rounded-lg p-0.5 border border-border-light">
            {VIEWS.map(v => (
            <button
                key={v.key}
                onClick={() => setProjectView(v.key)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium transition-all ${
                projectView === v.key
                    ? 'bg-surface shadow-soft text-accent'
                    : 'text-text-muted hover:text-text-base'
                }`}
                title={v.label}
            >
                {v.icon}
                <span className="hidden sm:inline">{v.label}</span>
            </button>
            ))}
        </div>

        <button
            className="btn-primary flex items-center gap-1.5"
            onClick={openNew}
        >
            <Plus className="w-3.5 h-3.5" />
            New Project
        </button>
        </div>
    </div>

    {/* Type filter tabs - shown for gallery/list only; board/timeline show all */}
    {!isFullView && (
    <div className="flex items-center gap-0 px-6 border-b border-border-light bg-surface overflow-x-auto">
        <TypeTab
        label="All"
        count={features.length}
        active={!projectTypeFilter}
        onClick={() => setProjectTypeFilter(null)}
        />

        {CATEGORIES.map(cat => {
        const count = features.filter(f => f.category === cat.value).length

        return (
            <TypeTab
            key={cat.value}
            label={`${cat.label}`}
            count={count}
            active={projectTypeFilter === cat.value}
            onClick={() => setProjectTypeFilter(cat.value)}
            />
        )
        })}
    </div>
    )}

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {projectView === 'gallery' && (
          <div className="h-full overflow-y-auto">
            <div className="p-6">
              {filtered.length === 0 ? (
                <EmptyState onNew={openNew} />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filtered.map(f => (
                    <FeatureCard
                      key={f.id}
                      feature={f}
                      onEdit={openEdit}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {projectView === 'list' && (
          <FeatureList
            features={filtered}
            onEdit={openEdit}
            onNew={openNew}
          />
        )}

        {projectView === 'kanban' && (
          <div className="h-full p-4 overflow-x-auto">
            <FeatureKanbanBoard
              features={filtered}
              onEdit={openEdit}
              onNew={openNew}
            />
          </div>
        )}

        {projectView === 'timeline' && (
          <FeatureTimeline features={filtered} />
        )}
      </div>

      <FeatureModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        feature={editFeature}
      />
    </div>
  )
}





function TypeTab({
  label,
  count,
  active,
  onClick,
}: {
  label: string
  count: number
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border-b-2 -mb-px whitespace-nowrap transition-all ${
        active
          ? 'border-accent text-accent'
          : 'border-transparent text-text-muted hover:text-text-base'
      }`}
    >
      {label}

      <span
        className={`px-1.5 py-px rounded-full text-xs ${
          active
            ? 'bg-accent-light text-accent'
            : 'bg-border-base text-text-muted'
        }`}
      >
        {count}
      </span>
    </button>
  )
}

function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-2xl bg-accent-light flex items-center justify-center mb-4">
        <span className="text-3xl">📁</span>
      </div>

      <h3 className="font-medium text-text-base mb-1">
        No projects yet
      </h3>

      <p className="text-text-muted text-sm mb-4">
        Create your first project to get started
      </p>

      <button
        className="btn-primary flex items-center gap-1.5"
        onClick={onNew}
      >
        <Plus className="w-3.5 h-3.5" />
        New Project
      </button>
    </div>
  )
}