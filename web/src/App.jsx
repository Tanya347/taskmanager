import { useCallback, useEffect, useRef, useState } from 'react'
import { call } from './api.js'
import { Scratch } from './Scratch.jsx'
import { Goals } from './Goals.jsx'

export function App() {
    const [data, setData] = useState(null)
    const [needsLogin, setNeedsLogin] = useState(false)
    const [error, setError] = useState('')
    const [tab, setTab] = useState(() => location.hash === '#goals' ? 'goals' : 'today')

    const show = next => {
        history.replaceState(null, '', next === 'goals' ? '#goals' : location.pathname)
        setTab(next)
        window.scrollTo(0, 0)
    }

    const fail = useCallback(err => {
        if (err.status === 401) setNeedsLogin(true)
        else setError(err.message)
    }, [])

    const latest = useRef(0)

    const load = useCallback(async () => {
        const askedAt = latest.current = performance.now()
        try {
            const page = await call()
            if (askedAt !== latest.current) return    // a newer request replaces this one
            setData({ ...page, askedAt })
            setNeedsLogin(false)
            setError('')
        } catch (err) { fail(err) }
    }, [fail])

    // Refresh whenever the page comes back to the foreground
    useEffect(() => {
        load()
        const onShow = () => document.visibilityState === 'visible' && load()
        document.addEventListener('visibilitychange', onShow)
        return () => document.removeEventListener('visibilitychange', onShow)
    }, [load])

    const act = async (action, payload) => {
        try {
            await call(action, payload)
            await load()
            return true
        } catch (err) { fail(err); return false }
    }

    if (needsLogin) return <Login onDone={load} />
    if (!data) return <p className="center">{error || 'Loading…'} {error && <button onClick={load}>Retry</button>}</p>

    const inProgress = data.tasks.filter(t => t.status === 'in_progress')
    const prioritized = data.tasks.filter(t => t.status === 'prioritized')

    // Today stays mounted while hidden, so unsaved scratch pad typing isn't lost on switching
    return (
        <>
        <main hidden={tab !== 'today'}>
            <header>
                <h1>{new Date(`${data.today}T00:00`).toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}</h1>
                <p>{inProgress.length} in progress · {prioritized.length} prioritized · {data.completedToday} done today</p>
            </header>

            {error && <p className="error">{error}</p>}

            <NewTask onCreate={name => act('createTask', { name })} />

            <Section title="In Progress">
                {inProgress.map(t => <Task key={t.id} task={t} today={data.today} act={act} />)}
                {!inProgress.length && <li className="empty">Nothing in progress</li>}
            </Section>

            {prioritized.length > 0 && (
                <Section title="Prioritized Backlog">
                    {prioritized.map(t => <Task key={t.id} task={t} today={data.today} act={act} />)}
                </Section>
            )}

            {data.subtopics.length > 0 && (
                <Section title="Learning">
                    {data.subtopics.map(s => (
                        <li key={s.id}>
                            <div className="grow">
                                <p className="name">{s.name}</p>
                                <p className="meta">{s.field} · {s.topic}</p>
                            </div>
                            <span className={`tag ${s.status}`}>{s.status === 'prioritized' ? 'Prioritized' : 'In Progress'}</span>
                        </li>
                    ))}
                </Section>
            )}

            <Scratch scratch={data.scratch} askedAt={data.askedAt} onError={fail} />

            <button className="link" onClick={async () => { await call('logout').catch(() => {}); setData(null); setNeedsLogin(true) }}>
                Sign out
            </button>
        </main>

        {tab === 'goals' && <Goals onError={fail} />}

        <nav className="tabs">
            {[['today', 'Today'], ['goals', 'Goals']].map(([id, label]) => (
                <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => show(id)}>{label}</button>
            ))}
        </nav>
        </>
    )
}

function Section({ title, children }) {
    return (
        <section>
            <h2>{title}</h2>
            <ul className="card">{children}</ul>
        </section>
    )
}

function Task({ task, today, act }) {
    const [busy, setBusy] = useState(false)
    const change = async status => {
        setBusy(true)
        await act('setStatus', { id: task.id, status })
        setBusy(false)
    }
    return (
        <li>
            <button className="check" disabled={busy} aria-label={`Complete ${task.name}`} onClick={() => change('completed')} />
            <div className="grow">
                <p className="name">{task.name}</p>
                <p className="meta">
                    <span className={`dot ${task.priority}`} /> {task.priority}
                    {task.project && ` · ${task.project}`}
                    {task.subtask_count > 0 && ` · ${task.subtasks_done}/${task.subtask_count} subtasks`}
                    {task.due_date && (
                        <span className={task.due_date < today ? 'late' : ''}>
                            {' · due '}{new Date(`${task.due_date}T00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
                        </span>
                    )}
                </p>
            </div>
            {task.status === 'prioritized' && <button className="start" disabled={busy} onClick={() => change('in_progress')}>Start</button>}
        </li>
    )
}

function NewTask({ onCreate }) {
    const [name, setName] = useState('')
    const [busy, setBusy] = useState(false)
    const submit = async e => {
        e.preventDefault()
        if (!name.trim() || busy) return
        setBusy(true)
        if (await onCreate(name)) setName('')
        setBusy(false)
    }
    return (
        <form className="row" onSubmit={submit}>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="New task…" maxLength={255} enterKeyHint="done" />
            <button className="primary" disabled={busy || !name.trim()}>Add</button>
        </form>
    )
}

function Login({ onDone }) {
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const submit = async e => {
        e.preventDefault()
        try {
            await call('login', { password })
            await onDone()
        } catch (err) { setError(err.message) }
    }
    return (
        <form className="login" onSubmit={submit}>
            <h1>MyTasks</h1>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" autoComplete="current-password" />
            <button className="primary">Sign in</button>
            {error && <p className="error">{error}</p>}
        </form>
    )
}
