import { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { TextStyle } from '@tiptap/extension-text-style'
import { Color } from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import { Bold, Italic, List, ListOrdered, Code, StickyNote } from 'lucide-react'
import { RichToolbarButtons } from './RichToolbarButtons'

// Kept outside the component: a save can still be running after you leave the page and come back
let note: { id: string, content: string } | null = null
let edits = 0           // changes typed so far
let savedEdits = 0      // how many of them the database has
let saving: Promise<void> = Promise.resolve()

/** Writes the latest content, one save at a time. A failed save stays pending for the next try. */
function save() {
    saving = saving.then(async () => {
        if (!note || savedEdits === edits) return
        const upTo = edits
        await window.api.scratch.saveContent(note.id, note.content)
        savedEdits = upTo
    }).catch(err => console.error('Scratch pad not saved:', err))
    return saving
}

const parse = (content: string) => {
    try { return JSON.parse(content) } catch { return content }
}

export function DailyScratchPad() {
    const [open, setOpen] = useState(true)
    const [status, setStatus] = useState('Loading…')
    const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

    const editor = useEditor({
        extensions: [
            StarterKit,
            Placeholder.configure({placeholder: 'Rough notes, reminders, ideas...'}),
            TextStyle,
            Color,
            Highlight.configure({ multicolor: true }),
            TaskList,
            TaskItem.configure({nested: true}),
        ],
        content: note ? parse(note.content) : '',
        // Typing is off until the saved note arrives, or it would replace what was typed
        editable: false,
        editorProps: {attributes: {class: 'tiptap outline-none text-sm leading-relaxed min-h-[80px]'}},
        onUpdate: ({ editor }) => {
            if (!note) return
            note.content = JSON.stringify(editor.getJSON())
            edits++
            if (saveTimer.current) clearTimeout(saveTimer.current)
            saveTimer.current = setTimeout(async () => {
                saveTimer.current = null
                await save()
                setStatus(savedEdits === edits ? '' : 'Not saved yet')
            }, 400)
        }
    })

    // Load on open, and again when the window regains focus (the phone may have changed it)
    useEffect(() => {
        if(!editor) return
        const load = async () => {
            await save()    // read only after our own changes are written
            if (editor.isDestroyed) return
            if (savedEdits !== edits) {     // couldn't save: what's here wins
                editor.setEditable(true, false)
                setStatus('Not saved yet')
                return
            }
            const before = edits
            try {
                const row = await window.api.scratch.getScratchPad()
                // Anything typed while reading is newer than what was read
                if (editor.isDestroyed || edits !== before) return
                note = { id: row.id, content: row.content ?? '' }
                if (note.content !== JSON.stringify(editor.getJSON())) {
                    editor.commands.setContent(parse(note.content), { emitUpdate: false })
                }
                editor.setEditable(true, false)
                setStatus('')
            } catch {
                setStatus("Couldn't load")
            }
        }
        load()
        window.addEventListener('focus', load)
        return () => window.removeEventListener('focus', load)
    }, [editor])

    // Flush a pending edit when leaving the page
    useEffect(() => {
        return () => {
            if(saveTimer.current) clearTimeout(saveTimer.current)
            save()
        }
    }, [])

    if(!editor) return null

    const ToolBtn = ({ onClick, active, title, children }: {
        onClick: () => void; active?: Boolean; title: string; children: React.ReactNode
    }) => (
        <button
            type="button"
            title={title}
            onClick={onClick}
            className={`p-1 rounded transition-colors ${active ? 'bg-accent-light text-accent' : 'text-text-muted hover:text-text-base hover:bg-canvas'}`}
        >
            {children}
        </button>
    )

    return (
        <div className="card overflow-hidden">
            <button
                className="w-full flex items-center gap-2 px-4 py-2.5 hover:bg-canvas transition-colors"
                onClick={() => setOpen(o => !o)}
            >
                <StickyNote className="w-3.5 h-3.5 text-text-muted flex-shrink-0"/>
                <span className="text-sm font-medium text-text-secondary flex-1 text-left">Scratch</span>
                {status && <span className="text-xs text-text-muted">{status}</span>}
            </button>

            {open && (
                <>
                    <div className="flex items-center gap-0.5 px-3 py-1 border-t border-border-light bg-canvas flex-wrap">
                        <ToolBtn onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive('bold')} title="Bold">
                            <Bold className="w-3.5 h-3.5" />
                        </ToolBtn>
                        <ToolBtn onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive('italic')} title="Italic">
                            <Italic className="w-3.5 h-3.5" />
                        </ToolBtn>
                        <ToolBtn onClick={() => editor.chain().focus().toggleCode().run()} active={editor.isActive('code')} title="Inline code">
                            <Code className="w-3.5 h-3.5" />
                        </ToolBtn>
                        <div className="w-px h-3.5 bg-border-base mx-0.5"></div>
                        <ToolBtn onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive('bulletList')} title="Bullet list">
                            <List className="w-3.5 h-3.5" />
                        </ToolBtn>
                        <ToolBtn onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive('orderedList')} title="Numbered list">
                            <ListOrdered className="w-3.5 h-3.5" />
                        </ToolBtn>
                        <RichToolbarButtons
                            editor={editor}
                            btnClass="p-1 rounded transition-colors text-text-muted hover:text-text-base hover:bg-canvas"
                            activeClass="bg-accent-light text-accent"
                        />
                    </div>

                    <div
                        className="px-4 py-3 cursor-text"
                        onClick={() => editor.commands.focus()}
                    >
                        <EditorContent editor={editor} />
                    </div>
                </>
            )}
        </div>
    )
}
