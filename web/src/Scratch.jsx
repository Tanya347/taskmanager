import { useEffect, useRef, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { TextStyle } from '@tiptap/extension-text-style'
import { Color } from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import { call } from './api.js'

const parse = content => {
    try { return JSON.parse(content) } catch { return content ?? '' }
}

export function Scratch({ scratch, askedAt, onError }) {
    const base = useRef(scratch.content)     // what the server held when we last read or wrote it
    const timer = useRef(null)
    const dirty = useRef(false)
    const queue = useRef(Promise.resolve())  // one save at a time
    const conflicted = useRef(false)
    const changedAt = useRef(0)              // last time this device typed or saved
    const [theirs, setTheirs] = useState(null)
    const [status, setStatus] = useState('')

    // Must support everything the Mac app's scratch pad can write, or saving here would strip it
    const editor = useEditor({
        extensions: [
            StarterKit,
            Placeholder.configure({ placeholder: 'Rough notes, reminders, ideas...' }),
            TextStyle,
            Color,
            Highlight.configure({ multicolor: true }),
            TaskList,
            TaskItem.configure({ nested: true }),
        ],
        content: parse(scratch.content),
        onUpdate: () => {
            dirty.current = true
            changedAt.current = performance.now()
            clearTimeout(timer.current)
            timer.current = setTimeout(() => save(), 800)
        },
    })

    function save(options) {
        clearTimeout(timer.current)
        queue.current = queue.current.then(async () => {
            if (!dirty.current || conflicted.current || !editor || editor.isDestroyed) return
            dirty.current = false
            const content = JSON.stringify(editor.getJSON())
            try {
                await call('saveScratch', { id: scratch.id, content, base: base.current }, options)
                base.current = content
                changedAt.current = performance.now()
                setStatus('Saved')
            } catch (err) {
                dirty.current = true
                if (err.status === 409) {
                    conflicted.current = true
                    setTheirs(err.body.scratch.content)
                    setStatus('')
                } else {
                    setStatus('Not saved yet')
                    onError(err)
                }
            }
        })
    }

    // Take newer content from the server. Ignore a copy asked for before our latest typing
    // or save: it can arrive late and would put old text back.
    useEffect(() => {
        if (!editor || dirty.current || askedAt <= changedAt.current || scratch.content === base.current) return
        base.current = scratch.content
        editor.commands.setContent(parse(scratch.content), { emitUpdate: false })
    }, [scratch, askedAt, editor])

    // Phones suspend background pages, so save as soon as this one is hidden
    useEffect(() => {
        const onHide = () => document.visibilityState === 'hidden' && save({ keepalive: true })
        document.addEventListener('visibilitychange', onHide)
        return () => document.removeEventListener('visibilitychange', onHide)
    }, [editor])

    const resolve = keepMine => {
        base.current = theirs
        conflicted.current = false
        setTheirs(null)
        if (keepMine) {
            dirty.current = true
            save()
        } else {
            dirty.current = false
            editor.commands.setContent(parse(theirs), { emitUpdate: false })
        }
    }

    if (!editor) return null

    const tool = (label, run) => (
        <button type="button" onMouseDown={e => e.preventDefault()} onClick={run}>{label}</button>
    )

    return (
        <section>
            <h2>Scratch <small>{status}</small></h2>
            {theirs !== null && (
                <div className="conflict">
                    This note was changed on another device.
                    <button onClick={() => resolve(true)}>Keep mine</button>
                    <button onClick={() => resolve(false)}>Load theirs</button>
                </div>
            )}
            <div className="card">
                <div className="toolbar">
                    {tool(<b>B</b>, () => editor.chain().focus().toggleBold().run())}
                    {tool(<i>I</i>, () => editor.chain().focus().toggleItalic().run())}
                    {tool('• List', () => editor.chain().focus().toggleBulletList().run())}
                    {tool('☑ Checklist', () => editor.chain().focus().toggleTaskList().run())}
                </div>
                <EditorContent editor={editor} />
            </div>
        </section>
    )
}
