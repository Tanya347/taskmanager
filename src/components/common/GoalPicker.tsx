import { useEffect, useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { Trophy } from 'lucide-react'
import { create } from 'zustand'
import type { Goal, GoalItemType } from '../../types'

// Shared by every picker on screen, so a list of topics loads the goals once
const useGoals = create<{ goals: Goal[], error: string, load: () => Promise<void> }>(set => {
    let pending: Promise<void> | null = null
    return {
        goals: [],
        error: '',
        load: () => pending ??= window.api.goals.list()
            .then(goals => set({ goals, error: '' }))
            .catch(() => set({ error: 'Could not load goals' }))
            .finally(() => { pending = null }),
    }
})

interface Props {
    type: GoalItemType
    itemId: string
    iconOnly?: boolean
    className?: string   // for the trigger when nothing is linked
}

/** Shows which goals an item belongs to, and adds or removes it */
export function GoalPicker({ type, itemId, iconOnly, className = '' }: Props) {
    const { goals, error, load } = useGoals()
    const [busy, setBusy] = useState(false)

    useEffect(() => { load() }, [type, itemId])

    const has = (goal: Goal) => goal.items.some(i => i.item_type === type && i.item_id === itemId)
    const linked = goals.filter(has)
    const label = linked.length === 0 ? 'Add to goal' : linked.length === 1 ? linked[0].name : `${linked.length} goals`

    const toggle = async (goal: Goal) => {
        setBusy(true)
        try {
            await window.api.goals.link(goal.id, type, itemId, !has(goal))
            await load()
        } catch {
            useGoals.setState({ error: 'Could not update the goal' })
        }
        setBusy(false)
    }

    return (
        <Popover.Root onOpenChange={open => { if (open) load() }}>
            <Popover.Trigger asChild>
                <button
                    type="button"
                    title={linked.length ? linked.map(g => g.name).join(', ') : 'Add to goal'}
                    aria-label="Goals"
                    onClick={e => e.stopPropagation()}
                    className={`flex items-center gap-1 rounded-lg text-xs hover:bg-canvas ${iconOnly ? 'p-1' : 'px-2 py-1 border border-border-base'} ${linked.length ? 'text-accent' : `text-text-muted ${className}`}`}
                >
                    <Trophy className="w-3.5 h-3.5 flex-shrink-0" />
                    {!iconOnly && <span className="truncate max-w-[220px]">{label}</span>}
                </button>
            </Popover.Trigger>
            <Popover.Portal>
                {/* Clicks in here must not reach the row the trigger sits in */}
                <Popover.Content align="start" sideOffset={4} onClick={e => e.stopPropagation()}
                    className="z-50 w-64 max-h-72 overflow-y-auto bg-surface border border-border-light rounded-xl shadow-modal p-1">
                    {goals.map(goal => (
                        <label key={goal.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm cursor-pointer hover:bg-canvas">
                            <input type="checkbox" checked={has(goal)} disabled={busy} onChange={() => toggle(goal)} />
                            <span className="min-w-0">
                                <span className="block truncate text-text-base">{goal.name}</span>
                                <span className="block truncate text-xs text-text-muted">{goal.claimed_at && 'Claimed · '}{goal.reward}</span>
                            </span>
                        </label>
                    ))}
                    {!goals.length && !error && <p className="p-2 text-xs text-text-muted">No goals yet. Create one on the Goals page.</p>}
                    {error && <p className="p-2 text-xs text-cancelled-fg">{error}</p>}
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    )
}
