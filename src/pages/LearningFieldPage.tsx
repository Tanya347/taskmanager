import React, { useState, useEffect } from 'react';
import { ChevronLeft, Trash2, Plus } from 'lucide-react';
import { useAppStore } from '../store';
import { TopicAccordian } from '../components/learning/TopicAccordian';
import { SubtopicKanban } from '../components/learning/SubtopicKanban';
import { SubtopicCalendar } from '../components/learning/SubtopicCalendar';
import { TopicMindMap } from '../components/learning/TopicMindMap';

export const LearningFieldPage: React.FC = () => {
    const {
        selectedProjectId,
        navigate,
        addRecentField
    } = useAppStore();
    const [field, setField] = useState<any>(null);
    const [topics, setTopics] = useState<any[]>([]);
    const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
    const [subtopicView, setSubtopicView] = useState<'status' | 'calendar' | 'mindmap'>('status');

    useEffect(() => {
        if (selectedProjectId) {
            window.api.learning.fields.get(selectedProjectId).then(f => {
                setField(f);
                addRecentField(f.id, f.name);
                window.api.learning.topics.list(f.id).then(setTopics);
            });
        }
    }, [selectedProjectId]);

    if (!field) return <div className="p-8 text-text-secondary">Field not found</div>;

    return (
        <div className="flex-1 overflow-hidden flex flex-col">
            <header className="p-6 border-b border-border-base bg-surface flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate('learning')}
                        className="p-2 hover:bg-border-light rounded-lg transition-colors"
                    >
                        <ChevronLeft size={20} />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-text-base">{field.name}</h1>
                        <p className="text-text-secondary text-sm">{field.description}</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        className="p-2 hover:bg-border-light rounded-lg transition-colors text-text-secondary"
                        onClick={() => {}}
                    >
                        <Trash2 size={18} />
                    </button>
                    <button
                        onClick={() => {}}
                        className="btn-primary flex items-center gap-2"
                    >
                        <Plus size={16} />
                        New Topic
                    </button>
                </div>
            </header>

            <div className="flex-1 overflow-hidden flex">
                <div className="w-72 border-r border-border-base bg-sidebar/50 overflow-y-auto p-4 space-y-2">
                    {topics.map(topic => (
                        <TopicAccordian
                            key={topic.id}
                            topic={topic}
                            isSelected={selectedTopicId === topic.id}
                            onClick={() => setSelectedTopicId(topic.id)}
                        />
                    ))}
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {!selectedTopicId ? (
                        <div className="h-full flex items-center justify-center text-text-muted">
                            <p className="text-sm">Select a topic to view subtopics</p>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-xl font-bold text-text-base">
                                    {topics.find(t => t.id === selectedTopicId)?.name}
                                </h2>
                                <div className="flex bg-border-light p-1 rounded-lg">
                                    <button
                                        onClick={() => setSubtopicView('status')}
                                        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${subtopicView === 'status' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary'}`}
                                    >
                                        Status
                                    </button>
                                    <button
                                        onClick={() => setSubtopicView('calendar')}
                                        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${subtopicView === 'calendar' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary'}`}
                                    >
                                        Calendar
                                    </button>
                                    <button
                                        onClick={() => setSubtopicView('mindmap')}
                                        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${subtopicView === 'mindmap' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary'}`}
                                    >
                                        Mind Map
                                    </button>
                                </div>
                            </div>

                            {subtopicView === 'status' && (
                                <SubtopicKanban topicId={selectedTopicId} />
                            )}
                            {subtopicView === 'calendar' && (
                                <SubtopicCalendar topicId={selectedTopicId} />
                            )}
                            {subtopicView === 'mindmap' && (
                                <TopicMindMap topicId={selectedTopicId} />
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};
