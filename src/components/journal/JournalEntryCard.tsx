import { useState, useRef, useEffect } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Link from '@tiptap/extension-link'
import {TextStyle} from '@tiptap/extension-text-style'
import { Color } from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'

import {
  ChevronDown,
  ChevronUp,
  Trash2,
  Bold,
  Italic,
  List,
  ListOrdered,
  Code,
  Link as LinkIcon,
  Tag,
  X,
  Palette,
} from 'lucide-react'

import { RichToolbarButtons } from '../common/RichToolbarButtons'
import type { JournalEntry } from '../../types'
import { ConfirmDialog } from '../common/ConfirmDialog'

// 6 preset card colors (stored as hex so they survive page refreshes)
const COLORS: {
  hex: string
  label: string
  bg: string
  border: string
  text: string
}[] = [
  {
    hex: '',
    label: 'Default',
    bg: 'bg-surface',
    border: 'border-border-base',
    text: 'text-text-base',
  },
  {
    hex: '#FEF9C3',
    label: 'Yellow',
    bg: 'bg-learn-bg',
    border: 'border-learn-fg/30',
    text: 'text-learn-fg',
  },
  {
    hex: '#D8EAFA',
    label: 'Blue',
    bg: 'bg-inprogress-bg',
    border: 'border-inprogress-border',
    text: 'text-inprogress-fg',
  },
  {
    hex: '#D8F5E4',
    label: 'Green',
    bg: 'bg-completed-bg',
    border: 'border-completed-border',
    text: 'text-completed-fg',
  },
  {
    hex: '#FAD8D8',
    label: 'Pink',
    bg: 'bg-cancelled-bg',
    border: 'border-cancelled-border',
    text: 'text-cancelled-fg',
  },
  {
    hex: '#EDE0FF',
    label: 'Purple',
    bg: 'bg-praised-bg',
    border: 'border-praised-border',
    text: 'text-praised-fg',
  },
]

function getColorStyle(hex: string | undefined) {
  return COLORS.find(c => c.hex === (hex ?? '')) ?? COLORS[0]
}

interface Props {
  entry: JournalEntry
  onUpdate: (data: Partial<JournalEntry>) => void
  onDelete: () => void
}

export function JournalEntryCard({
  entry,
  onUpdate,
  onDelete,
}: Props) {
  const [expanded, setExpanded] = useState(true)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [tagInput, setTagInput] = useState('')
  const [showTagInput, setShowTagInput] = useState(false)
  const [showColorPicker, setShowColorPicker] = useState(false)

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isLoading = useRef(false)

  // Keep stable ref to onUpdate so the editor's closure never goes stale
  const onUpdateRef = useRef(onUpdate)

  useEffect(() => {
    onUpdateRef.current = onUpdate
  }, [onUpdate])

  const colorStyle = getColorStyle(entry.color)

  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false }),
      Placeholder.configure({
        placeholder: 'What did you learn today? Write freely…',
      }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
    ],

    content: entry.content
      ? (() => {
          try {
            return JSON.parse(entry.content!)
          } catch {
            return entry.content
          }
        })()
      : '',

    editorProps: {
      attributes: {
        class:
          'tiptap outline-none text-sm leading-relaxed min-h-[180px]',
      },
    },

    onUpdate: ({ editor }) => {
      if (isLoading.current) return

      if (saveTimer.current) {
        clearTimeout(saveTimer.current)
      }

      saveTimer.current = setTimeout(() => {
        onUpdateRef.current({
          content: JSON.stringify(editor.getJSON()),
        })
      }, 600)
    },
  })

  if (!editor) return null

  const ToolBtn = ({
    onClick,
    active,
    title,
    children,
  }: any) => (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`p-1 rounded ${
        active
          ? 'bg-accent/20 text-accent'
          : 'text-text-muted hover:text-text-base'
      }`}
    >
      {children}
    </button>
  )

  const addTag = () => {
    const tag = tagInput.trim()

    if (
      !tag ||
      (entry.tags ?? []).includes(tag)
    ) {
      setTagInput('')
      return
    }

    onUpdate({
      tags: [...(entry.tags ?? []), tag],
    })

    setTagInput('')
    setShowTagInput(false)
  }

  return (
    <>
      <div
        className={`rounded-2xl border overflow-hidden transition-all ${colorStyle.bg} ${colorStyle.border}`}
      >
        {/* — Collapsed view: title + tags only — */}
        {!expanded ? (
          <div className="px-3 py-2.5 flex items-start gap-2">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-text-base truncate">
                {entry.title || 'Untitled'}
              </p>

              {(entry.tags ?? []).length > 0 && (
                <div className="flex gap-1 flex-wrap mt-1">
                  {(entry.tags ?? []).map(t => (
                    <span
                      key={t}
                      className="text-xs text-text-muted"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={() => setExpanded(true)}
              className="text-text-muted hover:text-text-base p-0.5 flex-shrink-0"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-start gap-2 px-3 pt-3">
              <div className="flex-1 min-w-0">
                {/* Title */}
                <input
                  className="w-full text-sm font-semibold bg-transparent outline-none text-text-base placeholder:text-text-muted"
                  placeholder="Title…"
                  defaultValue={entry.title ?? ''}
                  onBlur={e =>
                    onUpdate({
                      title:
                        e.target.value.trim() || undefined,
                    })
                  }
                />
              </div>

              <div className="flex items-center gap-1 flex-shrink-0">
                {/* Color picker toggle */}
                <div className="relative">
                  <button
                    className="p-1 rounded hover:bg-black/5 text-text-muted"
                    onClick={() =>
                      setShowColorPicker(!showColorPicker)
                    }
                    title="Card color"
                  >
                    <Palette className="w-4 h-4" />
                  </button>

                  {showColorPicker && (
                    <div className="absolute right-0 top-6 z-50 bg-surface border border-border-light rounded-xl shadow-card p-2 flex gap-1.5">
                      {COLORS.map(c => (
                        <button
                          key={c.hex}
                          title={c.label}
                          className={`w-5 h-5 rounded-full border-2 transition-all hover:scale-110 ${
                            (entry.color ?? '') === c.hex
                              ? 'border-accent scale-110'
                              : 'border-border-base'
                          }`}
                          style={{ backgroundColor: c.hex || '#FFFFFF' }}
                          onClick={() => {
                            onUpdate({ color: c.hex || undefined })
                            setShowColorPicker(false)
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <button
                  className="p-1 rounded hover:bg-cancelled-bg text-text-muted hover:text-cancelled-fg"
                  onClick={() => setConfirmDelete(true)}
                  title="Delete"
                >
                  <Trash2 className="w-3 h-3" />
                </button>

                <button
                  className="p-1 rounded hover:bg-black/5 text-text-muted"
                  onClick={() => setExpanded(false)}
                  title="Collapse"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Tags */}
            <div className="flex items-center gap-1.5 flex-wrap px-3 pt-1.5 pb-2">
              {(entry.tags ?? []).map(tag => (
                <span
                  key={tag}
                  className="flex items-center gap-0.5 text-xs bg-black/10 text-text-secondary px-1.5 py-0.5 rounded-full"
                >
                  #{tag}

                  <button
                    onClick={() =>
                      onUpdate({
                        tags: (entry.tags ?? []).filter(t => t !== tag),
                      })
                    }
                    className="hover:text-cancelled-fg"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              ))}

              {showTagInput ? (
                <input
                  autoFocus
                  className="text-xs bg-transparent outline-none border-b border-text-muted/40 max-w-[80px]"
                  placeholder="tag..."
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') addTag()
                    if (e.key === 'Escape') {
                      setShowTagInput(false)
                      setTagInput('')
                    }
                  }}
                  onBlur={() => {
                    if (!tagInput.trim()) setShowTagInput(false)
                  }}
                />
              ) : (
                <button
                  className="text-xs text-text-muted hover:text-accent flex items-center gap-0.5"
                  onClick={() => setShowTagInput(true)}
                >
                  <Tag className="w-3 h-3" />
                  tag
                </button>
              )}
            </div>

              {/* Editor toolbar */}
              <div className="flex items-center gap-0.5 px-2 py-1 border-t border-black/10">

                <ToolBtn
                  onClick={() => editor.chain().focus().toggleBold().run()}
                  active={editor.isActive('bold')}
                  title="Bold"
                >
                  <Bold className="w-3 h-3" />
                </ToolBtn>

                <ToolBtn
                  onClick={() => editor.chain().focus().toggleItalic().run()}
                  active={editor.isActive('italic')}
                  title="Italic"
                >
                  <Italic className="w-3 h-3" />
                </ToolBtn>

                <ToolBtn
                  onClick={() => editor.chain().focus().toggleBulletList().run()}
                  active={editor.isActive('bulletList')}
                  title="Bullets"
                >
                  <List className="w-3 h-3" />
                </ToolBtn>

                <ToolBtn
                  onClick={() => editor.chain().focus().toggleOrderedList().run()}
                  active={editor.isActive('orderedList')}
                  title="Numbered"
                >
                  <ListOrdered className="w-3 h-3" />
                </ToolBtn>

                <ToolBtn
                  onClick={() => editor.chain().focus().toggleCode().run()}
                  active={editor.isActive('code')}
                  title="Code"
                >
                  <Code className="w-3 h-3" />
                </ToolBtn>

                <ToolBtn
                  onClick={() => {
                    const url = window.prompt('URL:')
                    if (url) {
                      editor.chain().focus().setLink({ href: url }).run()
                    }
                  }}
                  active={editor.isActive('link')}
                  title="Link"
                >
                  <LinkIcon className="w-3 h-3" />
                </ToolBtn>

                <RichToolbarButtons
                  editor={editor}
                  btnClass="p-1 rounded transition-colors text-text-muted hover:text-text-base"
                  activeClass="bg-accent/20 text-accent"
                />
              </div>

              {/* Editor */}
              <div
                className="px-3 pb-3 cursor-text"
                onClick={() => editor.commands.focus()}
              >
                <EditorContent editor={editor} />
              </div>
          </>
        )}
      </div>
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title="Delete entry?"
          message="This entry will be permanently deleted."
          confirmLabel="Delete"
          onConfirm={onDelete}
          danger
        />
    </>
  )
}
