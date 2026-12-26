import { useState, useEffect, useRef } from 'react'
import {
  X,
  Link2,
  FileText,
  ExternalLink,
  Plus,
  Trash2,
  Bold,
  Italic,
  List,
  ListOrdered,
  Code,
  Heading2,
  Link as LinkIcon,
  Check,
} from 'lucide-react'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Link from '@tiptap/extension-link'
import {TextStyle} from '@tiptap/extension-text-style'
import { Color } from '@tiptap/extension-color'
import Highlight from '@tiptap/extension-highlight'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'

import { RichToolbarButtons } from '../common/RichToolbarButtons'
import { format, parseISO } from 'date-fns'

import type { LearningSubtopic, LearningTopic } from '../../types'
import { LEARNING_STATUSES } from '../../types'
import { useStore } from '../../store'

interface ChecklistItem {
  id: string
  name: string
  done: boolean
}

interface Props {
  subtopic: LearningSubtopic
  onClose: () => void
  onChange: (updated: Partial<LearningSubtopic>) => void
}

export function SubtopicDrawer({
  subtopic,
  onClose,
  onChange,
}: Props) {
  const { loadStudyingSubtopics } = useStore()

  const [editingName, setEditingName] = useState(false)
  const [nameInput, setNameInput] = useState(subtopic.name)

  // Topics it can be assigned to (all topics in the same field)
  const [topics, setTopics] = useState<LearningTopic[]>([])

  // Checklist state
  const [checklist, setChecklist] = useState<ChecklistItem[]>([])
  const [newCheckItem, setNewCheckItem] = useState('')
  const [addingCheck, setAddingCheck] = useState(false)
  const [editCheckId, setEditCheckId] = useState<string | null>(null)
  const [editCheckVal, setEditCheckVal] = useState('')

  // Links state
  const [links, setLinks] = useState<any[]>([])
  const [addingLink, setAddingLink] = useState(false)
  const [linkForm, setLinkForm] = useState({
    url: '',
    title: '',
  })

  // Attachments state
  const [attachments, setAttachments] = useState<any[]>([])

  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isLoadingNote = useRef(false)

  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({
        openOnClick: false,
      }),
      Placeholder.configure({
        placeholder: 'Add notes, resources, or summaries…',
      }),
      TextStyle,
      Color,
      Highlight.configure({
        multicolor: true,
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
    ],

    editorProps: {
      attributes: {
        class: 'tiptap outline-none min-h-[100px]',
      },
    },

    onUpdate: ({ editor }) => {
      if (isLoadingNote.current) return

      if (noteTimer.current) {
        clearTimeout(noteTimer.current)
      }

      noteTimer.current = setTimeout(() => {
        window.api.learning.notes.save(
          'subtopic',
          subtopic.id,
          JSON.stringify(editor.getJSON())
        )
      }, 700)
    },
  })

  useEffect(() => {
    setNameInput(subtopic.name)
  }, [subtopic.id])

  useEffect(() => {
    if (!subtopic.field_id) return
    window.api.learning.topics
      .list(subtopic.field_id)
      .then(setTopics)
  }, [subtopic.field_id])

  useEffect(() => {
    if (!editor) return

    window.api.learning.notes
      .get('subtopic', subtopic.id)
      .then(note => {
        isLoadingNote.current = true

        if (note?.content) {
          try {
            editor.commands.setContent(
              JSON.parse(note.content as string)
            )
          } catch {
            editor.commands.setContent(note.content as string)
          }
        } else {
          editor.commands.setContent('')
        }

        setTimeout(() => {
          isLoadingNote.current = false
        }, 50)
      })

    // Load links, attachments, checklist
    window.api.learning.links
      .list('subtopic', subtopic.id)
      .then(setLinks)

    window.api.learning.attachments
      .list('subtopic', subtopic.id)
      .then(setAttachments)

    window.api.learning.checklist
      .list(subtopic.id)
      .then(items =>
        setChecklist(
          items.map(i => ({
            id: i.id,
            name: i.name,
            done: !!i.done,
          }))
        )
      )
  }, [subtopic.id, editor])

  const update = async (
    data: Partial<LearningSubtopic>
  ) => {
    const dates = await window.api.learning.subtopics.update(
      subtopic.id,
      data
    )

    onChange({ ...data, ...dates })

    if (data.status) {
      loadStudyingSubtopics()
    }
  }

  const extraTopicIds = subtopic.extra_topic_ids ?? []

  const changeParent = (topicId: string) =>
    update({
      topic_id: topicId,
      topic_name: topics.find(t => t.id === topicId)?.name,
      extra_topic_ids: extraTopicIds.filter(id => id !== topicId),
    })

  const saveName = () => {
    if (
      nameInput.trim() &&
      nameInput !== subtopic.name
    ) {
      update({
        name: nameInput.trim(),
      })
    }

    setEditingName(false)
  }

  // Checklist handlers

  const addCheckItem = async () => {
    if (!newCheckItem.trim()) return

    const item =
      await window.api.learning.checklist.create(
        subtopic.id,
        newCheckItem.trim()
      )

    setChecklist(prev => [
      ...prev,
      {
        id: item.id,
        name: item.name,
        done: !!item.done,
      },
    ])

    setNewCheckItem('')
    setAddingCheck(false)
  }

  const toggleCheck = async (id: string) => {
    const result =
      await window.api.learning.checklist.toggle(id)

    setChecklist(prev =>
      prev.map(i =>
        i.id === id
          ? {
              ...i,
              done: result.done,
            }
          : i
      )
    )
  }

  const deleteCheckItem = async (id: string) => {
    await window.api.learning.checklist.delete(id)

    setChecklist(prev =>
      prev.filter(i => i.id !== id)
    )
  }

  const commitCheckEdit = async (id: string) => {
  const trimmed = editCheckVal.trim()

  if (
    trimmed &&
    trimmed !== checklist.find(i => i.id === id)?.name
  ) {
        await window.api.learning.checklist.update(id, trimmed)

        setChecklist(prev =>
        prev.map(i =>
            i.id === id
            ? { ...i, name: trimmed }
            : i
        )
        )
    }

    setEditCheckId(null)
    setEditCheckVal('')
    }

// — Link handlers —

const addLink = async () => {
  if (!linkForm.url.trim()) return

  const link = await window.api.learning.links.create({
    entity_type: 'subtopic',
    entity_id: subtopic.id,
    ...linkForm,
  })

  setLinks(prev => [link, ...prev])

  setLinkForm({
    url: '',
    title: '',
  })

  setAddingLink(false)
}

const deleteLink = async (id: string) => {
  await window.api.learning.links.delete(id)

  setLinks(prev =>
    prev.filter(l => l.id !== id)
  )
}

// — Attachment handlers —

const addAttachment = async () => {
  const result =
    await window.api.learning.attachments.add(
      'subtopic',
      subtopic.id
    )

  if (result) {
    setAttachments(prev => [
      ...(Array.isArray(result)
        ? result
        : [result]),
      ...prev,
    ])
  }
}

const deleteAttachment = async (id: string) => {
  await window.api.learning.attachments.delete(id)

  setAttachments(prev =>
    prev.filter(a => a.id !== id)
  )
}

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
        ? 'bg-accent-light text-accent'
        : 'text-text-muted hover:bg-canvas hover:text-text-base'
    }`}
  >
    {children}
  </button>
)

const completedCount = checklist.filter(
  i => i.done
).length

return (
  <div className="fixed inset-0 z-40 flex justify-end pointer-events-none">

    <div
      className="absolute inset-0 pointer-events-auto"
      onClick={onClose}
    />

    <div className="relative w-[400px] h-full bg-surface shadow-drawer flex flex-col pointer-events-auto animate-slide-in-right overflow-hidden">

      {/* Header */}

      <div className="flex items-center justify-between px-4 py-3 border-b border-border-light">

        <div className="flex items-center gap-2">
          <span className="tag bg-learn-bg text-learn-fg text-xs border border-learn-fg/20">
            Subtopic
          </span>

          {subtopic.topic_name && (
            <span className="text-xs text-text-muted truncate max-w-[140px]">
              {subtopic.topic_name}
            </span>
          )}
        </div>

        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-canvas text-text-muted"
        >
          <X className="w-4 h-4" />
        </button>

      </div>

      <div className="flex-1 overflow-y-auto">

        {/* Name */}

        <div className="px-4 pt-4 pb-3 border-b border-border-light">

          {editingName ? (
            <input
              autoFocus
              className="w-full text-base font-semibold bg-transparent outline-none border-b-2 border-accent pb-0.5"
              value={nameInput}
              onChange={e => setNameInput(e.target.value)}
              onBlur={saveName}
              onKeyDown={e => {
                if (e.key === 'Enter') saveName()
                if (e.key === 'Escape')
                  setEditingName(false)
              }}
            />
          ) : (
            <h2
              className="text-base font-semibold text-text-base cursor-text hover:bg-canvas rounded px-1 -mx-1 py-0.5 group"
              onClick={() => setEditingName(true)}
            >
              {subtopic.name}
            </h2>
          )}

        </div>

        {/* Properties */}

        <div className="px-4 py-3 border-b border-border-light">

          <div className="grid grid-cols-2 gap-2">

            <div>
              <p className="text-xs text-text-muted mb-1">
                Status
              </p>

              <select
                className="text-xs border border-border-base rounded-lg px-2 py-1 bg-surface outline-none focus:ring-1 focus:ring-accent w-full"
                value={subtopic.status}
                onChange={e =>
                  update({
                    status:
                      e.target.value as LearningSubtopic['status'],
                  })
                }
              >
                {LEARNING_STATUSES.map(s => (
                  <option
                    key={s.value}
                    value={s.value}
                  >
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="text-xs text-text-muted mb-1">
                Description
              </p>

              <input
                className="text-xs border border-border-base rounded-lg px-2 py-1 bg-surface outline-none focus:ring-1 focus:ring-accent w-full"
                placeholder="Brief description…"
                defaultValue={subtopic.description ?? ''}
                onBlur={e =>
                  update({
                    description:
                      e.target.value.trim() ||
                      undefined,
                  })
                }
              />
            </div>

            <div>
              <p className="text-xs text-text-muted mb-1">
                Start Date
              </p>

              <input
                type="date"
                className="text-xs border border-border-base rounded-lg px-2 py-1 bg-surface outline-none focus:ring-1 focus:ring-accent w-full"
                value={subtopic.start_date ?? ''}
                onChange={e =>
                  update({
                    start_date:
                      e.target.value || undefined,
                  })
                }
              />
            </div>

            <div>
              <p className="text-xs text-text-muted mb-1">
                End Date
              </p>

              <input
                type="date"
                className="text-xs border border-border-base rounded-lg px-2 py-1 bg-surface outline-none focus:ring-1 focus:ring-accent w-full"
                value={subtopic.end_date ?? ''}
                onChange={e =>
                  update({
                    end_date:
                      e.target.value || undefined,
                  })
                }
              />
            </div>

          </div>
        </div>

        {/* Topics */}

        <div className="px-4 py-3 border-b border-border-light space-y-2">

          <div>
            <p className="text-xs text-text-muted mb-1">
              Parent Topic
            </p>

            <select
              className="text-xs border border-border-base rounded-lg px-2 py-1 bg-surface outline-none focus:ring-1 focus:ring-accent w-full"
              value={subtopic.topic_id}
              onChange={e => changeParent(e.target.value)}
            >
              {topics.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs text-text-muted mb-1">
              Also in
            </p>

            <div className="flex items-center gap-1.5 flex-wrap">
              {topics
                .filter(t => extraTopicIds.includes(t.id))
                .map(t => (
                  <span
                    key={t.id}
                    className="tag bg-accent-light text-accent"
                  >
                    {t.name}
                    <button
                      title={`Remove from ${t.name}`}
                      onClick={() =>
                        update({
                          extra_topic_ids: extraTopicIds.filter(
                            id => id !== t.id
                          ),
                        })
                      }
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}

              <select
                className="text-xs border border-border-base rounded-lg px-2 py-1 bg-surface text-text-muted outline-none focus:ring-1 focus:ring-accent"
                value=""
                onChange={e =>
                  update({
                    extra_topic_ids: [
                      ...extraTopicIds,
                      e.target.value,
                    ],
                  })
                }
              >
                <option value="" disabled>
                  Add to topic…
                </option>
                {topics
                  .filter(
                    t =>
                      t.id !== subtopic.topic_id &&
                      !extraTopicIds.includes(t.id)
                  )
                  .map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>
        </div>

        {/* Checklist */}

        <div className="border-b border-border-light">

          <div className="flex items-center justify-between px-4 pt-3 pb-1">

            <p className="text-xs font-semibold text-text-muted uppercase tracking-wide">
              Checklist
            </p>

            {checklist.length > 0 && (
              <span className="text-xs text-text-muted">
                {completedCount}/{checklist.length}
              </span>
            )}

          </div>

          {checklist.length > 0 && (
            <div className="px-4 mb-1">

              <div className="h-1 bg-border-base rounded-full overflow-hidden">

                <div
                  className="h-full bg-completed-fg rounded-full transition-all"
                  style={{
                    width: `${
                      (completedCount /
                        checklist.length) *
                      100
                    }%`,
                  }}
                />

              </div>

            </div>
          )}

          <div className="px-4 pb-3 space-y-1">

            {checklist.map(item => (

              <div
                key={item.id}
                className="flex items-center gap-2 group py-0.5"
              >

                <button
                  className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 border transition-all ${
                    item.done
                      ? 'bg-completed-fg border-completed-fg text-white'
                      : 'border-border-base hover:border-accent'
                  }`}
                  onClick={() =>
                    toggleCheck(item.id)
                  }
                >

                                    {item.done && (
                      <Check className="w-2.5 h-2.5" />
                    )}
                  </button>

                  {editCheckId === item.id ? (
                    <input
                      autoFocus
                      className="text-sm flex-1 bg-transparent outline-none border-b border-accent pb-0.5"
                      value={editCheckVal}
                      onChange={e => setEditCheckVal(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') commitCheckEdit(item.id)
                        if (e.key === 'Escape') {
                          setEditCheckId(null)
                          setEditCheckVal('')
                        }
                      }}
                      onBlur={() => commitCheckEdit(item.id)}
                    />
                  ) : (
                    <span
                      className={`text-sm flex-1 cursor-text rounded px-0.5 hover:bg-canvas transition-colors ${
                        item.done
                          ? 'line-through text-text-muted'
                          : 'text-text-base'
                      }`}
                      onClick={() => {
                        setEditCheckId(item.id)
                        setEditCheckVal(item.name)
                      }}
                    >
                      {item.name}
                    </span>
                  )}

                  {editCheckId !== item.id && (
                    <button
                      className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-cancelled-bg text-text-muted hover:text-cancelled-fg transition-all"
                      onClick={() => deleteCheckItem(item.id)}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}

            {addingCheck ? (
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-4 h-4 rounded border border-border-base flex-shrink-0" />

                  <input
                    autoFocus
                    className="text-sm flex-1 bg-transparent outline-none border-b border-accent placeholder:text-text-muted"
                    placeholder="New item…"
                    value={newCheckItem}
                    onChange={e => setNewCheckItem(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') addCheckItem()
                      if (e.key === 'Escape') {
                        setAddingCheck(false)
                        setNewCheckItem('')
                      }
                    }}
                    onBlur={() => {
                      if (!newCheckItem.trim()) {
                        setAddingCheck(false)
                      }
                    }}
                  />
                </div>
              ) : (
                <button
                  className="flex items-center gap-1.5 mt-1 text-xs text-text-muted hover:text-accent transition-colors"
                  onClick={() => setAddingCheck(true)}
                >
                  <Plus className="w-3 h-3" />
                  Add item
                </button>
              )}
            </div>
          </div>

          {/* — Notes — */}

          <div className="border-b border-border-light">
            <p className="px-4 pt-3 pb-1 text-xs font-semibold text-text-muted uppercase tracking-wide">
              Notes
            </p>

            <div className="px-4 pb-4">
              {editor && (
                <div className="border border-border-base rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-accent/20">

                  <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-border-light bg-canvas">

                    <ToolBtn
                      onClick={() => editor.chain().focus().toggleBold().run()}
                      active={editor.isActive('bold')}
                      title="Bold"
                    >
                      <Bold className="w-3.5 h-3.5" />
                    </ToolBtn>

                    <ToolBtn
                      onClick={() => editor.chain().focus().toggleItalic().run()}
                      active={editor.isActive('italic')}
                      title="Italic"
                    >
                      <Italic className="w-3.5 h-3.5" />
                    </ToolBtn>

                    <ToolBtn
                      onClick={() =>
                        editor.chain().focus().toggleHeading({ level: 2 }).run()
                      }
                      active={editor.isActive('heading')}
                      title="Heading"
                    >
                      <Heading2 className="w-3.5 h-3.5" />
                    </ToolBtn>

                    <div className="w-px h-4 bg-border-base mx-1" />

                    <ToolBtn
                      onClick={() =>
                        editor.chain().focus().toggleBulletList().run()
                      }
                      active={editor.isActive('bulletList')}
                      title="Bullets"
                    >
                      <List className="w-3.5 h-3.5" />
                    </ToolBtn>

                    <ToolBtn
                      onClick={() =>
                        editor.chain().focus().toggleOrderedList().run()
                      }
                      active={editor.isActive('orderedList')}
                      title="Numbered"
                    >
                      <ListOrdered className="w-3.5 h-3.5" />
                    </ToolBtn>

                    <ToolBtn
                      onClick={() =>
                        editor.chain().focus().toggleCode().run()
                      }
                      active={editor.isActive('code')}
                      title="Code"
                    >
                      <Code className="w-3.5 h-3.5" />
                    </ToolBtn>

                    <ToolBtn
                      onClick={() => {
                        const url = window.prompt('URL:')
                        if (url) {
                          editor
                            .chain()
                            .focus()
                            .setLink({ href: url })
                            .run()
                        }
                      }}
                      active={editor.isActive('link')}
                      title="Link"
                    >
                      <LinkIcon className="w-3.5 h-3.5" />
                    </ToolBtn>

                    <RichToolbarButtons
                      editor={editor}
                      btnClass="p-1 rounded transition-colors text-text-muted hover:bg-canvas hover:text-text-base"
                      activeClass="bg-accent-light text-accent"
                    />
                  </div>

                  <div className="p-3 bg-surface">
                    <EditorContent editor={editor} />
                  </div>

                </div>
              )}
            </div>
          </div>

                  {/* — Links — */}

        <div className="border-b border-border-light">
          <p className="px-4 pt-3 pb-1 text-xs font-semibold text-text-muted uppercase tracking-wide">
            Links
          </p>

          <div className="px-4 pb-4 space-y-2">

            <button
              className="text-xs text-text-muted hover:text-accent flex items-center gap-1"
              onClick={() => setAddingLink(true)}
            >
              <Plus className="w-3 h-3" />
              Add link
            </button>

            {addingLink && (
              <div className="bg-canvas rounded-lg p-2 space-y-1.5">

                <input
                  className="input-base text-xs"
                  placeholder="URL"
                  value={linkForm.url}
                  onChange={e =>
                    setLinkForm(f => ({
                      ...f,
                      url: e.target.value,
                    }))
                  }
                  onKeyDown={e =>
                    e.key === 'Enter' && addLink()
                  }
                />

                <input
                  className="input-base text-xs"
                  placeholder="Title (optional)"
                  value={linkForm.title}
                  onChange={e =>
                    setLinkForm(f => ({
                      ...f,
                      title: e.target.value,
                    }))
                  }
                  onKeyDown={e =>
                    e.key === 'Enter' && addLink()
                  }
                />

                <div className="flex gap-1 justify-end">
                  <button
                    className="text-xs text-text-muted"
                    onClick={() => setAddingLink(false)}
                  >
                    Cancel
                  </button>

                  <button
                    className="btn-primary text-xs px-3 py-1"
                    onClick={addLink}
                  >
                    Add
                  </button>
                </div>

              </div>
            )}

            {links.map((l: any) => (

              <div
                key={l.id}
                className="flex items-center gap-2 p-2 bg-canvas rounded-lg group hover:bg-border-light"
              >

                <Link2 className="w-3 h-3 text-inprogress-fg flex-shrink-0" />

                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-text-base truncate">
                    {l.title || l.url}
                  </p>

                  <p className="text-xs text-text-muted truncate">
                    {l.url}
                  </p>
                </div>

                <div className="flex gap-1 opacity-0 group-hover:opacity-100">

                  <button
                    className="p-1 hover:bg-surface rounded"
                    onClick={() =>
                      window.api.learning.links.openExternal(l.url)
                    }
                  >
                    <ExternalLink className="w-3 h-3 text-text-muted" />
                  </button>

                  <button
                    className="p-1 hover:bg-cancelled-bg rounded"
                    onClick={() => deleteLink(l.id)}
                  >
                    <Trash2 className="w-3 h-3 text-cancelled-fg" />
                  </button>

                </div>

              </div>

            ))}

            {links.length === 0 && !addingLink && (
              <p className="text-xs text-text-muted">
                No links added
              </p>
            )}

          </div>
        </div>

        {/* — Files — */}

        <div className="border-b border-border-light">

          <p className="px-4 pt-3 pb-1 text-xs font-semibold text-text-muted uppercase tracking-wide">
            Files
          </p>

          <div className="px-4 pb-4 space-y-2">

            <button
              className="text-xs text-text-muted hover:text-accent flex items-center gap-1"
              onClick={addAttachment}
            >
              <Plus className="w-3 h-3" />
              Add file
            </button>

            {attachments.map((a: any) => (

              <div
                key={a.id}
                className="flex items-center gap-2 p-2 bg-canvas rounded-lg group hover:bg-border-light"
              >

                <FileText className="w-4 h-4 text-text-muted flex-shrink-0" />

                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-text-base truncate">
                    {a.file_name}
                  </p>
                </div>

                <div className="flex gap-1 opacity-0 group-hover:opacity-100">

                  <button
                    className="p-1 hover:bg-surface rounded"
                    onClick={() =>
                      window.api.learning.attachments.open(a.file_path)
                    }
                  >
                    <ExternalLink className="w-3 h-3 text-text-muted" />
                  </button>

                  <button
                    className="p-1 hover:bg-cancelled-bg rounded"
                    onClick={() => deleteAttachment(a.id)}
                  >
                    <Trash2 className="w-3 h-3 text-cancelled-fg" />
                  </button>

                </div>

              </div>

            ))}

            {attachments.length === 0 && (
              <p className="text-xs text-text-muted">
                No files attached
              </p>
            )}

          </div>
        </div>

        <div className="px-4 py-2 border-t border-border-light">
          <p className="text-xs text-text-muted">
            Created{' '}
            {format(
              parseISO(subtopic.created_at),
              'MMM d, yyyy'
            )}
          </p>
        </div>

      </div>
    </div>
  </div>
)
}