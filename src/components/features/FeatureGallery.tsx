import { Plus } from 'lucide-react'
import type { Feature } from '../../types'
import { CATEGORIES } from '../../types'
import { FeatureCard } from './FeatureCard'

interface Props {
  features: Feature[]
  sidebarCategory: string | null
  onEdit: (f: Feature) => void
  onNew: () => void
}

const categoryStyles: Record<string, string> = {
  work: 'text-work-fg',
  side_project: 'text-side-fg',
  learning: 'text-learn-fg',
  other: 'text-other-fg',
}

export function FeatureGallery({
  features,
  sidebarCategory,
  onEdit,
  onNew,
}: Props) {
  if (sidebarCategory) {
    // Single category — flat grid
    const cat = CATEGORIES.find(c => c.value === sidebarCategory)

    return (
      <div className="h-full overflow-y-auto">
        <div className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2
              className={`font-semibold text-lg flex items-center gap-2 ${
                categoryStyles[sidebarCategory] || 'text-text-base'
              }`}
            >
              {cat?.label}
              <span className="text-sm font-normal text-text-muted ml-1">
                {features.length}
              </span>
            </h2>

            <button
              className="btn-primary flex items-center gap-1.5"
              onClick={onNew}
            >
              <Plus className="w-3.5 h-3.5" />
              New Feature
            </button>
          </div>

          {features.length === 0 ? (
            <EmptyState onNew={onNew} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {features.map(f => (
                <FeatureCard
                  key={f.id}
                  feature={f}
                  onEdit={onEdit}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  // All categories — grouped sections
  const grouped = CATEGORIES.map(cat => ({
    ...cat,
    items: features.filter(f => f.category === cat.value),
  })).filter(group => group.items.length > 0)

  return (
    <div className="h-full overflow-y-auto">
        <div className="p-6 space-y-8">
            {grouped.length === 0 ? (
                <EmptyState onNew={onNew} />
            ) : (
                grouped.map(group => (
                    <section key={group.value}>
                        <div className="flex items-center gap-2 mb-4">
                            <h2 className={`font-semibold text-sm ${categoryStyles[group.value]}`}>{group.label}</h2>
                            <span className='text-xs text-text-muted bg-border-base px-2 py-0.5 rounded-full'>
                                {group.items.length}
                            </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {group.items.map(f => <FeatureCard key={f.id} feature={f} onEdit={onEdit} />)}
                        </div>
                    </section>
                ))
            )}
        </div>
    </div>
  )
}

function EmptyState({onNew} : {onNew : () => void}) {
    return (
        <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-accent-light flex items-center justify-center mb-4">
                <span className='text-xl'>
                    🎯
                </span>
            </div>
            <h3 className='font-medium text-text-base mb-1'>No features yet</h3>
            <p className='text-text-muted text-sm mb-4'>Create your first feature to get started</p>
            <button className='btn-primary flex items-center gap-1.5' onClick={onNew}>
                <Plus className='w-3.5 h-3.5'/>New Feature
            </button>
        </div>
    )
}