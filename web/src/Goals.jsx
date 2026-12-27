import { useCallback, useEffect, useState } from 'react'
import { call } from './api.js'

const TYPES = { project: 'Project', task: 'Task', topic: 'Topic' }
const PARTS = { project: 'tasks', task: 'subtasks', topic: 'subtopics' }

export function Goals({ onError }) {
    const [data, setData] = useState(null)
    const [editing, setEditing] = useState(null)     // a goal, or {} for a new one
    const [error, setError] = useState('')

    const load = useCallback(async () => {
        try {
            setData(await call(undefined, { view: 'goals' }))
            setError('')
        } catch (err) { setError(err.message); onError(err) }
    }, [onError])

    useEffect(() => {
        load()
        const onShow = () => document.visibilityState === 'visible' && load()
        document.addEventListener('visibilitychange', onShow)
        return () => document.removeEventListener('visibilitychange', onShow)
    }, [load])

    // Returns an error message, or nothing on success
    const act = async (action, payload) => {
        try {
            await call(action, payload)
            await load()
        } catch (err) {
            if (err.status === 401) onError(err)
            return err.message
        }
    }
    const run = async (action, payload) => setError(await act(action, payload) ?? '')

    if (!data) return <p className="center">{error || 'Loading…'} {error && <button onClick={load}>Retry</button>}</p>

    if (editing) {
        return <GoalForm goal={editing} rewards={data.rewards} options={data.options} act={act} onClose={() => setEditing(null)} />
    }

    return (
        <main>
            <header>
                <h1>Goals</h1>
                <p>Finish what's linked to a goal to unlock its reward</p>
            </header>

            {error && <p className="error">{error}</p>}
            <RewardList rewards={data.rewards} act={act} run={run} />
            <button className="primary" onClick={() => setEditing({})}>New goal</button>
            {!data.goals.length && <p className="empty">No goals yet</p>}

            {data.goals.map(goal => {
                const done = goal.items.filter(i => i.done).length
                const unlocked = goal.items.length > 0 && done === goal.items.length
                return (
                    <section key={goal.id} className={`card goal ${goal.claimed_at ? 'claimed' : ''}`}>
                        <p className="name">{goal.name}</p>
                        <p className="reward">
                            🎁 {goal.reward}
                            {goal.reward_url && <> · <a href={goal.reward_url} target="_blank" rel="noopener noreferrer">Open link</a></>}
                        </p>

                        {goal.items.length > 0 && (
                            <>
                                <progress value={done} max={goal.items.length} aria-label={`${done} of ${goal.items.length} done`} />
                                <ul>
                                    {goal.items.map(i => (
                                        <li key={i.item_type + i.item_id}>
                                            <span className={i.done ? 'tick done' : 'tick'} aria-label={i.done ? 'Done' : 'Not done'}>{i.done ? '✓' : '○'}</span>
                                            <div className="grow">
                                                <p className="name">{i.name}</p>
                                                <p className="meta">{TYPES[i.item_type]}{i.parts > 0 && ` · ${i.parts_done}/${i.parts} ${PARTS[i.item_type]}`}</p>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </>
                        )}
                        {!goal.items.length && <p className="meta">Nothing linked yet</p>}

                        {!goal.claimed_at && unlocked && (
                            <button className="primary" onClick={() => run('claimGoal', { id: goal.id, claimed: true })}>Reward unlocked. Mark as claimed</button>
                        )}
                        <div className="actions">
                            {goal.claimed_at && <button onClick={() => run('claimGoal', { id: goal.id, claimed: false })}>Undo claim</button>}
                            <button onClick={() => setEditing(goal)}>Edit</button>
                            <button onClick={() => confirm(`Delete "${goal.name}"?`) && run('deleteGoal', { id: goal.id })}>Delete</button>
                        </div>
                    </section>
                )
            })}
        </main>
    )
}

function RewardList({ rewards, act, run }) {
    const [name, setName] = useState('')
    const [error, setError] = useState('')

    const add = async e => {
        e.preventDefault()
        if (!name.trim()) return
        const failed = await act('addReward', { name })
        setError(failed ?? '')
        if (!failed) setName('')
    }

    return (
        <details className="card goal">
            <summary className="name">Reward list <small>· {rewards.filter(r => !r.done).length} to pick from</small></summary>
            {rewards.length > 0 && (
                <ul className="rewards">
                    {rewards.map(r => (
                        <li key={r.id}>
                            <label className="grow">
                                <input type="checkbox" checked={r.done} onChange={() => run('setRewardDone', { id: r.id, done: !r.done })} />
                                <span className={r.done ? 'struck' : ''}>{r.name}</span>
                            </label>
                            <button aria-label={`Remove ${r.name}`} onClick={() => confirm(`Remove "${r.name}"?`) && run('deleteReward', { id: r.id })}>✕</button>
                        </li>
                    ))}
                </ul>
            )}
            <form className="fields" onSubmit={add}>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="Add a reward…" maxLength={255} />
                {name && <button>Add reward</button>}
                {error && <p className="error">{error}</p>}
            </form>
        </details>
    )
}

function GoalForm({ goal, rewards, options, act, onClose }) {
    const [name, setName] = useState(goal.name ?? '')
    const [reward, setReward] = useState(goal.reward ?? '')
    const [url, setUrl] = useState(goal.reward_url ?? '')
    const [items, setItems] = useState(goal.items?.map(i => ({ type: i.item_type, id: i.item_id })) ?? [])
    const [search, setSearch] = useState('')
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    const selected = o => items.some(i => i.type === o.type && i.id === o.id)
    const toggle = o => setItems(list => selected(o)
        ? list.filter(i => !(i.type === o.type && i.id === o.id))
        : [...list, { type: o.type, id: o.id }])

    // Finished work is hidden unless it is already linked
    const visible = options.filter(o =>
        (!o.closed || selected(o)) && `${o.name} ${o.context ?? ''}`.toLowerCase().includes(search.toLowerCase()))

    const submit = async e => {
        e.preventDefault()
        setBusy(true)
        const failed = await act('saveGoal', { id: goal.id, name, reward, reward_url: url, items })
        if (failed) { setError(failed); setBusy(false) }
        else onClose()
    }

    return (
        <main>
            <h1>{goal.id ? 'Edit goal' : 'New goal'}</h1>
            <form className="fields" onSubmit={submit}>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="Goal" maxLength={255} />
                <input value={reward} onChange={e => setReward(e.target.value)} placeholder="Reward" maxLength={255} />
                {rewards.some(r => !r.done) && (
                    <div className="chips">
                        {rewards.filter(r => !r.done).map(r => (
                            <button key={r.id} type="button" aria-pressed={reward === r.name} onClick={() => setReward(r.name)}>
                                {r.name}
                            </button>
                        ))}
                    </div>
                )}
                <input value={url} onChange={e => setUrl(e.target.value)} placeholder="Reward link (optional)" maxLength={990} inputMode="url" autoCapitalize="none" />

                <h2>Linked to ({items.length})</h2>
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search…" />
                <div className="card picker">
                    {Object.keys(TYPES).map(type => {
                        const list = visible.filter(o => o.type === type)
                        return list.length > 0 && (
                            <div key={type}>
                                <p className="group">{TYPES[type]}s</p>
                                {list.map(o => (
                                    <label key={o.id}>
                                        <input type="checkbox" checked={selected(o)} onChange={() => toggle(o)} />
                                        <span className="grow">{o.name}{o.context && <small> · {o.context}</small>}</span>
                                    </label>
                                ))}
                            </div>
                        )
                    })}
                    {!visible.length && <p className="group">Nothing to show</p>}
                </div>

                {error && <p className="error">{error}</p>}
                <div className="row">
                    <button type="button" onClick={onClose}>Cancel</button>
                    <button className="primary grow" disabled={busy || !name.trim() || !reward.trim()}>Save</button>
                </div>
            </form>
        </main>
    )
}
