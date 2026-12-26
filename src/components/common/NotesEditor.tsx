import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import { TextStyle } from '@tiptap/extension-text-style'
import { Color } from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import { useEffect, useRef } from "react";
import { Bold, Italic, List, ListOrdered, Code, Link as LinkIcon, Heading2 } from 'lucide-react'
import type { EntityType } from '../../types'
import { RichToolbarButtons } from './RichToolbarButtons'

interface Props {
    entityType: EntityType
    entityId: string
}

export function NotesEditor({entityType, entityId} : Props) {

    const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
    const pendingSave = useRef<(() => void) | null>(null)

    const flushSave = () => {
        if(saveTimer.current) clearTimeout(saveTimer.current)
        saveTimer.current = null
        pendingSave.current?.()
        pendingSave.current = null
    }

    const editor = useEditor({
        extensions: [
            StarterKit,
            Link.configure({ openOnClick: false, HTMLAttributes: {class : 'text-accent underline cursor-pointer'}}),
            Placeholder.configure({placeholder: 'Add notes, ideas, or documentation..'}),
            TextStyle,
            Color,
            Highlight.configure({ multicolor: true }),
            TaskList,
            TaskItem.configure({nested: true}),
        ],
        editorProps: {attributes: {class: 'tiptap'}},
        onUpdate: ({ editor }) => {
            if(saveTimer.current) clearTimeout(saveTimer.current)
            // Capture the content now, so a late save can't pick up another item's note
            const json = JSON.stringify(editor.getJSON())
            pendingSave.current = () => { window.api.notes.save(entityType, entityId, json) }
            saveTimer.current = setTimeout(flushSave, 800)
        }
    })

    // Load notes when entity changes
    useEffect(() => {
        if(!editor) return
        let stale = false
        // Loading a note is not an edit, so don't trigger onUpdate
        const load = (content: any) => editor.commands.setContent(content, { emitUpdate: false })
        window.api.notes.get(entityType, entityId).then((note: any) => {
            if(stale) return
            if(note?.content) {
                try {
                    load(JSON.parse(note.content))
                } catch {
                    load(note.content)
                }
            } else {
                load('')
            }
        })
        // Save unsaved edits right away when switching item or closing the panel
        return () => {
            stale = true
            flushSave()
        }
    }, [entityType, entityId, editor])

    if(!editor) return null

    const ToolBtn = ({ onClick, active, title, children }: {
        onClick: () => void; active?: Boolean; title: string; children: React.ReactNode
    }) => (
        <button
            type="button"
            title={title}
            onClick={onClick}
            className={`p-1 rounded hover:bg-canvas transition-colors ${active ? 'bg-canvas text-accent' : 'text-text-muted hover:text-text-base'}`}
        >
            {children}
        </button>
    )

    return (
        <div className="border border-border-base rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-accent/20 focus-within:border-accent transition-all">
            <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-border-light bg-canvas flex-wrap">
                <ToolBtn onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive('bold')} title="Bold">
                    <Bold className="w-3.5 h-3.5" />
                </ToolBtn>
                <ToolBtn onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive('italic')} title="Italic">
                    <Italic className="w-3.5 h-3.5" />
                </ToolBtn>
                <ToolBtn onClick={() => editor.chain().focus().toggleHeading({level: 2}).run()} active={editor.isActive('heading', { level: 2 })} title="Heading">
                    <Heading2 className="w-3.5 h-3.5" />
                </ToolBtn>
                <div className="w-px h-3.5 bg-border-base mx-0.5"></div>
                <ToolBtn onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive('bulletList')} title="Bullet list">
                    <List className="w-3.5 h-3.5" />
                </ToolBtn>
                <ToolBtn onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive('orderedList')} title="Numbered list">
                    <ListOrdered className="w-3.5 h-3.5" />
                </ToolBtn>
                <ToolBtn onClick={() => editor.chain().focus().toggleCode().run()} active={editor.isActive('code')} title="Inline code">
                    <Code className="w-3.5 h-3.5" />
                </ToolBtn>
                <ToolBtn
                    onClick={() => {
                        const url = window.prompt('URL:')
                        if(url) editor.chain().focus().setLink({ href: url }).run()
                    }}
                    active={editor.isActive('link')}
                    title="Link"
                >
                    <LinkIcon className='w-3.5 h-3.5' />
                </ToolBtn>
                <RichToolbarButtons 
                    editor={editor}
                />
            </div>
            {/* Editor */}
            <div className="p-3 min-h-[120px] bg-surface">
                <EditorContent editor={editor} />
            </div>
        </div>

    )
}

