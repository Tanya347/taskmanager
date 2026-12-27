import { useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  Check,
  Brain
} from 'lucide-react'
import type { LearningTopic, LearningSubtopic } from '../../types'
import { LEARNING_STATUSES } from '../../types'
import { LearningStatusBadge } from './LearningStatusBadge'
import { format, parseISO } from 'date-fns'
import { GoalPicker } from '../common/GoalPicker'

interface Props {
  topics: LearningTopic[]
  subtopicsMap: Record<string, LearningSubtopic[]>
  onAddSubtopic: (topicId: string, name: string) => Promise<void>
  onUpdateSubtopic: (
    id: string,
    data: Partial<LearningSubtopic>
  ) => Promise<void>
  onDeleteSubtopic: (
    id: string,
    topicId: string
  ) => Promise<void>
  onOpenSubtopic: (sub: LearningSubtopic) => void
  onOpenMindMap: (topic: LearningTopic) => void
  onUpdateTopic: (
    id: string,
    data: Partial<LearningTopic>
  ) => Promise<void>
  onDeleteTopic: (id: string) => Promise<void>
  onAddTopic: () => void
}

export function TopicAccordion({
  topics,
  subtopicsMap,
  onAddSubtopic,
  onUpdateSubtopic,
  onDeleteSubtopic,
  onOpenSubtopic,
  onOpenMindMap,
  onUpdateTopic,
  onDeleteTopic,
  onAddTopic
}: Props) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [addingSubtopic, setAddingSubtopic] = useState<string | null>(null)
  const [newSubtopicName, setNewSubtopicName] = useState('')
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null)
  const [topicNameInput, setTopicNameInput] = useState('')

  const toggle = (id: string) =>
    setCollapsed(prev => {
      const s = new Set(prev)
      s.has(id) ? s.delete(id) : s.add(id)
      return s
    })

  const addSub = async (topicId: string) => {
    if (!newSubtopicName.trim()) return

    await onAddSubtopic(topicId, newSubtopicName.trim())
    setNewSubtopicName('')
    setAddingSubtopic(null)
  }

  const saveTopicName = async (id: string) => {
    if (topicNameInput.trim()) {
      await onUpdateTopic(id, {
        name: topicNameInput.trim()
      })
    }

    setEditingTopicId(null)
  }

  return (
    <div className="space-y-2">
      {topics.map(topic => {
        const subtopics = subtopicsMap[topic.id] ?? []
        const isCollapsed = collapsed.has(topic.id)
        const done = subtopics.filter(
          s => s.status === 'completed'
        ).length

        return (
          <div key={topic.id} className="card overflow-hidden">
            {/* Topic header */}
            <div className="flex items-center gap-2 px-4 py-3 group hover:bg-canvas transition-colors">
              <button
                onClick={() => toggle(topic.id)}
                className="flex-shrink-0 text-text-muted"
              >
                {isCollapsed ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {editingTopicId === topic.id ? (
                <input
                  autoFocus
                  className="flex-1 text-sm font-medium bg-transparent outline-none border-b border-accent"
                  value={topicNameInput}
                  onChange={e => setTopicNameInput(e.target.value)}
                  onBlur={() => saveTopicName(topic.id)}
                  onKeyDown={e => {
                    if (e.key === 'Enter')
                      saveTopicName(topic.id)

                    if (e.key === 'Escape')
                      setEditingTopicId(null)
                  }}
                />
              ) : (
                <span
                  className="flex-1 text-sm font-medium text-text-base cursor-pointer"
                  onClick={() => toggle(topic.id)}
                >
                  {topic.name}
                </span>
              )}

              <div className="flex items-center gap-2">
                <LearningStatusBadge
                  status={topic.status}
                  size="sm"
                />
                <span className="text-xs text-text-muted">
                  {done}/{subtopics.length}
                </span>
              </div>

              <GoalPicker type="topic" itemId={topic.id} iconOnly className="opacity-0 group-hover:opacity-100 focus:opacity-100 data-[state=open]:opacity-100" />

              {/* Topic actions */}
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  title="Mind Map"
                  className="p-1 rounded hover:bg-canvas text-text-muted hover:text-accent"
                  onClick={e => {
                    e.stopPropagation()
                    onOpenMindMap(topic)
                  }}
                >
                  <Brain className="w-3.5 h-3.5" />
                </button>

                <button
                  className="p-1 rounded hover:bg-canvas text-text-muted"
                  onClick={() => {
                    setEditingTopicId(topic.id)
                    setTopicNameInput(topic.name)
                  }}
                >
                  <Pencil className="w-3 h-3" />
                </button>

                <button
                  className="p-1 rounded hover:bg-cancelled-bg text-text-muted hover:text-cancelled-fg"
                  onClick={() => onDeleteTopic(topic.id)}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
                <button
                  className="p-1 rounded hover:bg-inprogress-bg text-text-muted hover:text-inprogress-fg"
                  onClick={() => {
                    setAddingSubtopic(topic.id)
                    setNewSubtopicName('')
                  }}
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Subtopics */}
            {!isCollapsed && (
              <div className="border-t border-border-light divide-y divide-border-light">
                {subtopics.map(sub => (
                  <div
                    key={sub.id}
                    className="flex items-center gap-3 px-6 py-2.5 hover:bg-canvas cursor-pointer transition-colors group/sub"
                    onClick={() => onOpenSubtopic(sub)}
                  >
                    <button
                      className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 border transition-all ${
                        sub.status === 'completed'
                          ? 'bg-completed-fg border-completed-fg text-white'
                          : 'border-border-base hover:border-accent'
                      }`}
                      onClick={e => {
                        e.stopPropagation()
                        onUpdateSubtopic(sub.id, {
                          status: sub.status === 'completed'
                            ? 'not_started'
                            : 'completed'
                        })
                      }}
                    >
                      {sub.status === 'completed' && (
                        <Check className="w-2.5 h-2.5" />
                      )}
                    </button>

                    <span
                      className={`flex-1 text-sm ${
                        sub.status === 'completed'
                          ? 'line-through text-text-muted'
                          : 'text-text-base'
                      }`}
                    >
                      {sub.name}
                    </span>

                    <div className="flex items-center gap-2">
                      {!!sub.extra_topic_ids?.length && (
                        <span className="tag bg-accent-light text-accent">
                          in {sub.extra_topic_ids.length + 1} topics
                        </span>
                      )}
                      {(sub.start_date || sub.end_date) && (
                        <span className="text-xs text-text-muted">
                          {sub.start_date
                            ? format(parseISO(sub.start_date), 'MMM d')
                            : ''}
                          {sub.start_date && sub.end_date ? ' -> ' : ''}
                          {sub.end_date
                            ? format(parseISO(sub.end_date), 'MMM d')
                            : ''}
                        </span>
                      )}

                      <LearningStatusBadge
                        status={sub.status}
                        size="sm"
                      />
                    </div>

                    <button
                      title={sub.extra_topic_ids?.length ? 'Remove from this topic' : 'Delete subtopic'}
                      className="p-0.5 rounded hover:bg-cancelled-bg text-text-muted hover:text-cancelled-fg opacity-0 group-hover/sub:opacity-100 transition-all"
                      onClick={e => {
                        e.stopPropagation()
                        onDeleteSubtopic(sub.id, topic.id)
                      }}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}

                {/* Add subtopic inline */}
                {addingSubtopic === topic.id ? (
                  <div className="flex items-center gap-3 px-6 py-2">
                    <div className="w-4 h-4 rounded border border-border-base flex-shrink-0" />

                    <input
                      autoFocus
                      className="flex-1 text-sm bg-transparent outline-none border-b border-accent"
                      placeholder="Subtopic name…"
                      value={newSubtopicName}
                      onChange={e => setNewSubtopicName(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') addSub(topic.id)
                        if (e.key === 'Escape') setAddingSubtopic(null)
                      }}
                      onBlur={() => {
                        if (!newSubtopicName.trim()) setAddingSubtopic(null)
                      }}
                    />
                  </div>
                ) : (
                  <button
                    className="flex items-center gap-2 px-6 py-2 text-xs text-text-muted hover:text-accent hover:bg-canvas w-full transition-colors"
                    onClick={() => {
                      setAddingSubtopic(topic.id)
                      setNewSubtopicName('')
                    }}
                  >
                    <Plus className="w-3 h-3" />
                    Add subtopic
                  </button>
                )}
              </div>
            )}
            </div>
        )
      })}

            <button
              className="flex items-center gap-2 w-full px-4 py-2.5 rounded-xl border-2 border-dashed border-border-base text-text-muted hover:border-accent hover:text-accent transition-colors text-sm"
              onClick={onAddTopic}
            >
              <Plus className="w-3.5 h-3.5" />
              Add topic
            </button>

    </div>
  )
}




