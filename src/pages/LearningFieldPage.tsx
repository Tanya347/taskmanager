import { useState, useEffect, useMemo } from 'react'
import {
  ArrowLeft,
  Layers,
  Kanban,
  Calendar,
  Plus,
  Pencil,
  RefreshCw,
} from 'lucide-react'

import { useStore } from '../store'
import type {
  LearningField,
  LearningTopic,
  LearningSubtopic,
} from '../types'

import { TopicAccordion } from '../components/learning/TopicAccordian'
import { SubtopicKanban } from '../components/learning/SubtopicKanban'
import { SubtopicCalendar } from '../components/learning/SubtopicCalendar'
import { SubtopicDrawer } from '../components/learning/SubtopicDrawer'
import { TopicMindMap } from '../components/learning/TopicMindMap'
import { FieldModal } from '../components/learning/FieldModal'

type FieldView = 'topics' | 'status' | 'calendar'

const noStyle = {
  WebkitAppRegion: 'no-drag',
} as React.CSSProperties

export function LearningFieldPage() {
  const {
    selectedFieldId,
    navigate,
    loadStudyingSubtopics,
    addRecentField,
  } = useStore()

  const [field, setField] = useState<LearningField | null>(null)
  const [topics, setTopics] = useState<LearningTopic[]>([])
  const [allSubtopics, setAllSubtopics] = useState<LearningSubtopic[]>([])
  const [view, setView] = useState<FieldView>('topics')
  const [drawerSub, setDrawerSub] = useState<LearningSubtopic | null>(null)
  const [mindMapTopic, setMindMapTopic] = useState<LearningTopic | null>(null)

  const [editFieldOpen, setEditFieldOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const [addTopicMode, setAddTopicMode] = useState(false)
  const [newTopicName, setNewTopicName] = useState('')

  // A subtopic is listed under its parent topic and any extra topics
  const subtopicsMap = useMemo(() => {
    const map: Record<string, LearningSubtopic[]> = {}

    for (const t of topics) {
      map[t.id] = allSubtopics.filter(
        s =>
          s.topic_id === t.id ||
          s.extra_topic_ids?.includes(t.id)
      )
    }

    return map
  }, [topics, allSubtopics])

  const load = async () => {
    if (!selectedFieldId) return

    setLoading(true)

    try {
      const [fieldData, topicData, allSubs] = await Promise.all([
        window.api.learning.fields.get(selectedFieldId),
        window.api.learning.topics.list(selectedFieldId),
        window.api.learning.subtopics.listByField(selectedFieldId),
      ])

      setField(fieldData)

      if (fieldData) {
        addRecentField({
          id: fieldData.id,
          name: fieldData.name,
        })
      }

      setTopics(topicData)
      setAllSubtopics(allSubs)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [selectedFieldId])

  const addTopic = async () => {
    if (!newTopicName.trim() || !selectedFieldId) return

    const topic = await window.api.learning.topics.create({
      field_id: selectedFieldId,
      name: newTopicName.trim(),
    })

    setTopics(prev => [...prev, topic])

    setNewTopicName('')
    setAddTopicMode(false)
  }

  const updateTopic = async (
    id: string,
    data: Partial<LearningTopic>
  ) => {
    await window.api.learning.topics.update(id, data)

    setTopics(prev =>
      prev.map(t =>
        t.id === id
          ? { ...t, ...data }
          : t
      )
    )
  }

  const deleteTopic = async (id: string) => {
    await window.api.learning.topics.delete(id)

    setTopics(prev =>
      prev.filter(t => t.id !== id)
    )

    // Subtopics shared with another topic survive under a new parent, so re-read them
    if (selectedFieldId) {
      setAllSubtopics(
        await window.api.learning.subtopics.listByField(selectedFieldId)
      )
    }
  }

  const addSubtopic = async (
    topicId: string,
    name: string
  ) => {
    const sub = await window.api.learning.subtopics.create({
      topic_id: topicId,
      name,
    })

    setAllSubtopics(prev => [...prev, sub])
  }

  // Local state only; the drawer saves its own changes
  const applySubtopic = (
    id: string,
    data: Partial<LearningSubtopic>
  ) => {
    setAllSubtopics(prev =>
      prev.map(s =>
        s.id === id
          ? { ...s, ...data }
          : s
      )
    )

    if (drawerSub?.id === id) {
      setDrawerSub(s =>
        s
          ? { ...s, ...data }
          : s
      )
    }

    if (data.status) {
      loadStudyingSubtopics()
    }
  }

  const updateSubtopic = async (
    id: string,
    data: Partial<LearningSubtopic>
  ) => {
    const dates = await window.api.learning.subtopics.update(id, data)
    applySubtopic(id, { ...data, ...dates })
  }

  const deleteSubtopic = async (
    id: string,
    topicId: string
  ) => {
    // In several topics: only remove it from this one
    const sub = allSubtopics.find(s => s.id === id)
    const [parentId, ...extras] = [
      sub?.topic_id,
      ...(sub?.extra_topic_ids ?? []),
    ].filter((t): t is string => !!t && t !== topicId)

    if (parentId) {
      await updateSubtopic(id, {
        topic_id: parentId,
        topic_name: topics.find(t => t.id === parentId)?.name,
        extra_topic_ids: extras,
      })
      return
    }

    await window.api.learning.subtopics.delete(id)

    setAllSubtopics(prev =>
      prev.filter(s => s.id !== id)
    )

    if (drawerSub?.id === id) {
      setDrawerSub(null)
    }

    loadStudyingSubtopics()
  }

  const saveField = async (
    data: Partial<LearningField>
  ) => {
    if (!selectedFieldId) return

    await window.api.learning.fields.update(
      selectedFieldId,
      data
    )

    setField(prev =>
      prev
        ? { ...prev, ...data }
        : prev
    )
  }

  if (!field) {
    return (
      <div className="flex-1 flex items-center justify-center text-text-muted text-sm">
        {loading ? (
          <RefreshCw className="w-5 h-5 animate-spin" />
        ) : (
          'Field not found'
        )}
      </div>
    )
  }

  const mindMapSubtopics =
    mindMapTopic
      ? (subtopicsMap[mindMapTopic.id] ?? [])
      : []

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">

      {/* Header */}

      <div
        className="px-6 py-4 border-b border-border-light bg-surface"
        style={{
          WebkitAppRegion: 'drag',
        } as React.CSSProperties}
      >
        <div
          className="flex items-start gap-3"
          style={noStyle}
        >
          <button
            className="p-1.5 rounded-lg hover:bg-canvas text-text-muted mt-0.5"
            onClick={() => navigate('learning')}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              {field.color && (
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{
                    backgroundColor: field.color,
                  }}
                />
              )}

              <h1 className="font-bold text-text-base text-xl truncate">
                {field.name}
              </h1>

              <button
                className="p-1 rounded hover:bg-canvas text-text-muted"
                onClick={() =>
                  setEditFieldOpen(true)
                }
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>

              {loading && (
                <RefreshCw className="w-3.5 h-3.5 text-text-muted animate-spin" />
              )}
            </div>

            {field.description && (
              <p className="text-sm text-text-secondary mt-0.5">
                {field.description}
              </p>
            )}

            <div className="flex items-center gap-3 mt-1 text-xs text-text-muted">
                <span>{topics.length}</span>
                <span>{allSubtopics.length}</span>
                {allSubtopics.filter(s => s.status === 'in_progress').length > 0 && (
                    <span className='text-inprogress-fg font-medium'>
                        {allSubtopics.filter(s => s.status === 'in_progress').length} in progress
                    </span>
                )}
            </div>
            </div>
            </div>
            </div>

            <div className="flex items-center justify-between px-6 py-2 border-b border-border-light bg-surface">
            <div className="flex items-center gap-1 bg-canvas rounded-lg p-0.5">
                {(
                [
                    {
                    key: 'topics',
                    icon: <Layers className="w-3.5 h-3.5" />,
                    label: 'Topics',
                    },
                    {
                    key: 'status',
                    icon: <Kanban className="w-3.5 h-3.5" />,
                    label: 'Status',
                    },
                    {
                    key: 'calendar',
                    icon: <Calendar className="w-3.5 h-3.5" />,
                    label: 'Calendar',
                    },
                ] as const
                ).map(v => (
                <button
                    key={v.key}
                    onClick={() => setView(v.key)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-all ${
                    view === v.key
                        ? 'bg-surface shadow-soft text-text-base'
                        : 'text-text-muted hover:text-text-base'
                    }`}
                >
                    {v.icon}
                    {v.label}
                </button>
                ))}
            </div>
            </div>

            {/* Content */}

            <div className="flex-1 overflow-hidden">
            {view === 'topics' && (
                <div className="h-full overflow-y-auto p-6">
                <TopicAccordion
                    topics={topics}
                    subtopicsMap={subtopicsMap}
                    onAddSubtopic={addSubtopic}
                    onUpdateSubtopic={updateSubtopic}
                    onDeleteSubtopic={deleteSubtopic}
                    onOpenSubtopic={setDrawerSub}
                    onOpenMindMap={t => setMindMapTopic(t)}
                    onUpdateTopic={updateTopic}
                    onDeleteTopic={deleteTopic}
                    onAddTopic={() => setAddTopicMode(true)}
                />

                {addTopicMode && (
                    <div className="mt-2 flex items-center gap-2 px-4 py-2.5 bg-surface rounded-xl border border-border-base">
                    <input
                        autoFocus
                        className="flex-1 text-sm bg-transparent outline-none border-b border-accent"
                        placeholder="Topic name..."
                        value={newTopicName}
                        onChange={e => setNewTopicName(e.target.value)}
                        onKeyDown={e => {
                            if (e.key === 'Enter') addTopic()
                            if (e.key === 'Escape') setAddTopicMode(false)
                        }}
                        onBlur={() => {
                            if (!newTopicName.trim()) {
                                setAddTopicMode(false)
                            }
                        }}
                    />
                    </div>
                )}
                </div>
            )}

            {view === 'status' && (
                <div className="h-full p-4 overflow-x-auto">
                <SubtopicKanban
                    subtopics={allSubtopics}
                    onUpdateSubtopic={updateSubtopic}
                    onOpenSubtopic={setDrawerSub}
                />
                </div>
            )}

            {view === 'calendar' && (
                <SubtopicCalendar
                subtopics={allSubtopics}
                onOpenSubtopic={setDrawerSub}
                />
            )}
            </div>

            {drawerSub && (
            <SubtopicDrawer
                subtopic={drawerSub}
                onClose={() => setDrawerSub(null)}
                onChange={data => applySubtopic(drawerSub.id, data)}
            />
            )}

            <TopicMindMap
            open={!!mindMapTopic}
            onOpenChange={o => !o && setMindMapTopic(null)}
            topic={mindMapTopic}
            subtopics={mindMapSubtopics}
            />

            <FieldModal
            open={editFieldOpen}
            onOpenChange={setEditFieldOpen}
            field={field}
            onSave={saveField}
            />
            </div>
  )
}