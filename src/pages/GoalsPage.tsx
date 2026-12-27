import { useEffect, useState } from 'react'
import { Plus, Gift, Check, Circle, Pencil, Trash2, ExternalLink, X, ChevronDown, ChevronRight } from 'lucide-react'
import { ConfirmDialog } from '../components/common/ConfirmDialog'
import type { Goal, GoalItemType, GoalLink, GoalOption, Reward } from '../types'

const TYPE_LABELS: Record<GoalItemType, string> = { task: 'Task', project: 'Project', topic: 'Topic' }
const PART_LABELS: Record<GoalItemType, string> = { task: 'subtasks', project: 'tasks', topic: 'subtopics' }
const noDrag = { WebkitAppRegion: 'no-drag' } as React.CSSProperties

// Electron wraps errors thrown by the backend in its own prefix
const message = (err: unknown) => (err as Error).message.replace(/^.*?Error: /, '').replace(/^error: /, '')

export function GoalsPage() {
    const [goals, setGoals] = useState<Goal[] | null>(null)
    const [rewards, setRewards] = useState<Reward[]>([])
    const [editing, setEditing] = useState<Goal | 'new' | null>(null)
    const [deleting, setDeleting] = useState<Goal | null>(null)
    const [error, setError] = useState('')

    const load = async () => {
        try {
            const [goalList, rewardList] = await Promise.all([window.api.goals.list(), window.api.rewards.list()])
            setGoals(goalList)
            setRewards(rewardList)
            setError('')
        } catch (err) { setError(message(err)) }
    }

    // Also refresh when the window regains focus, to pick up changes made on the phone
    useEffect(() => {
        load()
        window.addEventListener('focus', load)
        return () => window.removeEventListener('focus', load)
    }, [])

    // Returns whether it worked, so forms know when to clear
    const run = async (action: Promise<void>) => {
        try { await action; await load(); return true } catch (err) {
            setError(message(err))
            return false
        }
    }

    return (
        <div className="flex-1 flex flex-col h-full overflow-hidden">
            <div className="px-6 py-4 border-b border-border-light bg-surface flex items-center justify-between"
                style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}>
                <div>
                    <h1 className="font-semibold text-text-base text-base">Goals</h1>
                    <p className="text-xs text-text-muted mt-0.5">Finish what's linked to a goal to unlock its reward</p>
                </div>
                <button className="btn-primary flex items-center gap-1.5 text-xs" style={noDrag} onClick={() => setEditing('new')}>
                    <Plus className="w-3.5 h-3.5" />
                    New Goal
                </button>
            </div>

            <div className="flex-1 overflow-y-auto">
                <div className="max-w-2xl mx-auto px-6 py-5 space-y-4">
                    {error && <p className="text-sm text-cancelled-fg">{error}</p>}
                    {goals && <RewardList rewards={rewards} run={run} />}
                    {goals?.length === 0 && (
                        <p className="py-4 px-4 bg-canvas rounded-xl border border-border-light text-text-muted text-sm">
                            No goals yet. Create one and give yourself something to look forward to.
                        </p>
                    )}
                    {goals?.map(goal => (
                        <GoalCard
                            key={goal.id}
                            goal={goal}
                            onEdit={() => setEditing(goal)}
                            onDelete={() => setDeleting(goal)}
                            onClaim={claimed => run(window.api.goals.claim(goal.id, claimed))}
                        />
                    ))}
                </div>
            </div>

            {editing && (
                <GoalForm
                    goal={editing === 'new' ? null : editing}
                    rewards={rewards}
                    onClose={() => setEditing(null)}
                    onSaved={() => { setEditing(null); load() }}
                />
            )}

            {deleting && (
                <ConfirmDialog
                    open
                    danger
                    title="Delete goal"
                    message={`Delete "${deleting.name}"? The linked tasks, projects and topics are not affected.`}
                    confirmLabel="Delete"
                    onOpenChange={open => { if (!open) setDeleting(null) }}
                    onConfirm={() => run(window.api.goals.delete(deleting.id))}
                />
            )}
        </div>
    )
}

function RewardList({ rewards, run }: { rewards: Reward[], run: (action: Promise<void>) => Promise<boolean> }) {
    const [name, setName] = useState('')
    const [open, setOpen] = useState(false)

    const add = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!name.trim()) return
        if (await run(window.api.rewards.add(name))) setName('')
    }

    return (
        <div className="card p-4 space-y-2">
            <button type="button" className="w-full flex items-center gap-2 text-left" aria-expanded={open} onClick={() => setOpen(!open)}>
                {open ? <ChevronDown className="w-4 h-4 text-text-muted" /> : <ChevronRight className="w-4 h-4 text-text-muted" />}
                <h2 className="font-semibold text-sm text-text-base flex-1">Reward list</h2>
                <span className="text-xs text-text-muted">{rewards.filter(r => !r.done).length} to pick from</span>
            </button>
            {open && <>
            <ul className="max-h-48 overflow-y-auto">
                {rewards.map(r => (
                    <li key={r.id} className="flex items-center gap-2 py-1 text-sm group">
                        <input type="checkbox" checked={r.done} aria-label={r.name} onChange={() => run(window.api.rewards.setDone(r.id, !r.done))} />
                        <span className={`flex-1 min-w-0 truncate ${r.done ? 'line-through text-text-muted' : ''}`}>{r.name}</span>
                        <button className="text-text-muted opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label={`Remove ${r.name}`}
                            onClick={() => run(window.api.rewards.delete(r.id))}>
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </li>
                ))}
            </ul>
            <form className="flex gap-2" onSubmit={add}>
                <input className="input-base" placeholder="Add a reward…" value={name} onChange={e => setName(e.target.value)} maxLength={255} />
                <button className="btn-secondary" disabled={!name.trim()}>Add</button>
            </form>
            </>}
        </div>
    )
}

function GoalCard({ goal, onEdit, onDelete, onClaim }: {
    goal: Goal
    onEdit: () => void
    onDelete: () => void
    onClaim: (claimed: boolean) => void
}) {
    const done = goal.items.filter(i => i.done).length
    const unlocked = goal.items.length > 0 && done === goal.items.length
    const claimed = !!goal.claimed_at

    return (
        <div className={`card p-4 space-y-3 ${claimed ? 'opacity-60' : ''}`}>
            <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0">
                    <h2 className="font-semibold text-sm text-text-base break-words">{goal.name}</h2>
                    <div className="flex items-center gap-1.5 mt-1 text-sm text-learn-fg">
                        <Gift className="w-3.5 h-3.5 flex-shrink-0" />
                        <span className="break-words min-w-0">{goal.reward}</span>
                        {goal.reward_url && (
                            <button className="text-accent flex-shrink-0" title={goal.reward_url} aria-label="Open reward link"
                                onClick={() => window.api.links.openExternal(goal.reward_url!)}>
                                <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                </div>
                <button className="btn-ghost !p-1.5" aria-label="Edit goal" onClick={onEdit}><Pencil className="w-3.5 h-3.5" /></button>
                <button className="btn-ghost !p-1.5" aria-label="Delete goal" onClick={onDelete}><Trash2 className="w-3.5 h-3.5" /></button>
            </div>

            {goal.items.length > 0 ? (
                <>
                    <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-border-base rounded-full overflow-hidden">
                            <div className="h-full bg-completed-fg rounded-full transition-all duration-500"
                                style={{ width: `${(done / goal.items.length) * 100}%` }} />
                        </div>
                        <span className="text-xs text-text-muted">{done}/{goal.items.length}</span>
                    </div>
                    <ul className="space-y-1.5">
                        {goal.items.map(item => (
                            <li key={item.item_type + item.item_id} className="flex items-center gap-2 text-sm">
                                {item.done
                                    ? <Check className="w-3.5 h-3.5 text-completed-fg flex-shrink-0" />
                                    : <Circle className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />}
                                <span className="flex-1 min-w-0 truncate">{item.name}</span>
                                <span className="text-xs text-text-muted flex-shrink-0">
                                    {TYPE_LABELS[item.item_type]}
                                    {item.parts > 0 && ` · ${item.parts_done}/${item.parts} ${PART_LABELS[item.item_type]}`}
                                </span>
                            </li>
                        ))}
                    </ul>
                </>
            ) : (
                <p className="text-xs text-text-muted">Nothing linked yet. Edit the goal to add tasks, projects or topics.</p>
            )}

            {claimed ? (
                <p className="text-xs text-completed-fg">
                    Reward claimed · <button className="underline" onClick={() => onClaim(false)}>Undo</button>
                </p>
            ) : unlocked && (
                <button className="btn-primary w-full" onClick={() => onClaim(true)}>Reward unlocked. Mark as claimed</button>
            )}
        </div>
    )
}

function GoalForm({ goal, rewards, onClose, onSaved }: { goal: Goal | null, rewards: Reward[], onClose: () => void, onSaved: () => void }) {
    const [name, setName] = useState(goal?.name ?? '')
    const [reward, setReward] = useState(goal?.reward ?? '')
    const [url, setUrl] = useState(goal?.reward_url ?? '')
    const [items, setItems] = useState<GoalLink[]>(goal?.items.map(i => ({ type: i.item_type, id: i.item_id })) ?? [])
    const [options, setOptions] = useState<GoalOption[]>([])
    const [search, setSearch] = useState('')
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        window.api.goals.options().then(setOptions).catch(err => setError(message(err)))
    }, [])

    const selected = (o: GoalLink) => items.some(i => i.type === o.type && i.id === o.id)
    const toggle = (o: GoalLink) => setItems(list => selected(o)
        ? list.filter(i => !(i.type === o.type && i.id === o.id))
        : [...list, { type: o.type, id: o.id }])

    // Finished work is hidden unless it is already linked
    const visible = options.filter(o =>
        (!o.closed || selected(o)) && `${o.name} ${o.context ?? ''}`.toLowerCase().includes(search.toLowerCase()))

    const submit = async (e: React.FormEvent) => {
        e.preventDefault()
        setSaving(true)
        try {
            await window.api.goals.save({ id: goal?.id, name, reward, reward_url: url, items })
            onSaved()
        } catch (err) {
            const text = message(err)
            setError(text.includes('reward_url') ? 'The reward link must be a web address (http or https).' : text)
            setSaving(false)
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 animate-fade-in">
            <form onSubmit={submit} className="card shadow-modal w-full max-w-md max-h-[85vh] flex flex-col p-5 gap-3">
                <div className="flex items-center justify-between">
                    <h2 className="font-semibold text-sm">{goal ? 'Edit goal' : 'New goal'}</h2>
                    <button type="button" className="btn-ghost !p-1.5" aria-label="Close" onClick={onClose}><X className="w-4 h-4" /></button>
                </div>
                <input className="input-base" placeholder="Goal" value={name} onChange={e => setName(e.target.value)} maxLength={255} autoFocus />
                <input className="input-base" placeholder="Reward" value={reward} onChange={e => setReward(e.target.value)} maxLength={255} />
                {rewards.some(r => !r.done) && (
                    <div className="flex flex-wrap items-center gap-1.5 max-h-20 overflow-y-auto">
                        <span className="text-xs text-text-muted">From your list:</span>
                        {rewards.filter(r => !r.done).map(r => (
                            <button key={r.id} type="button" className={`tag border ${reward === r.name ? 'bg-accent-light text-accent border-accent' : 'border-border-base text-text-secondary'}`}
                                onClick={() => setReward(r.name)}>
                                {r.name}
                            </button>
                        ))}
                    </div>
                )}
                <input className="input-base" placeholder="Reward link (optional)" value={url} onChange={e => setUrl(e.target.value)} maxLength={990} />

                <p className="text-xs font-medium text-text-secondary">Linked to ({items.length})</p>
                <input className="input-base" placeholder="Search tasks, projects and topics…" value={search} onChange={e => setSearch(e.target.value)} />
                <div className="flex-1 min-h-[140px] overflow-y-auto border border-border-light rounded-lg">
                    {(['project', 'task', 'topic'] as GoalItemType[]).map(type => {
                        const list = visible.filter(o => o.type === type)
                        return list.length > 0 && (
                            <div key={type}>
                                <p className="sticky top-0 bg-canvas px-3 py-1 text-xs font-medium text-text-muted uppercase tracking-wider">
                                    {TYPE_LABELS[type]}s
                                </p>
                                {list.map(o => (
                                    <label key={o.id} className="flex items-center gap-2 px-3 py-1.5 text-sm cursor-pointer hover:bg-canvas">
                                        <input type="checkbox" checked={selected(o)} onChange={() => toggle(o)} />
                                        <span className="flex-1 min-w-0 truncate">{o.name}</span>
                                        {o.context && <span className="text-xs text-text-muted truncate max-w-[40%]">{o.context}</span>}
                                    </label>
                                ))}
                            </div>
                        )
                    })}
                    {!visible.length && <p className="p-3 text-sm text-text-muted">Nothing to show</p>}
                </div>

                {error && <p className="text-sm text-cancelled-fg">{error}</p>}
                <div className="flex justify-end gap-2">
                    <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
                    <button className="btn-primary disabled:opacity-50" disabled={saving || !name.trim() || !reward.trim()}>Save</button>
                </div>
            </form>
        </div>
    )
}
