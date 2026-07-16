import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, CheckCircle2, Circle, Calendar, AlignLeft, Link as LinkIcon, FileText } from 'lucide-react';
import { useAppStore } from '../../store';
import { LearningSubtopic, LearningStatus } from '../../types';
import { LearningStatusBadge } from './LearningStatusBadge';
import { NotesEditor } from '../common/NotesEditor';
import { LinksPanel } from '../common/LinksPanel';
import { AttachmentsPanel } from '../common/AttachmentsPanel';

interface ChecklistItem {
    id: string;
    name: string;
    completed: boolean;
}

export const SubtopicDrawer: React.FC = () => {
    const { drawerSubtopicId, setDrawerSubtopic } = useAppStore();
    const [subtopic, setSubtopic] = useState<LearningSubtopic | null>(null);
    const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
    const [newName, setNewName] = useState('');

    useEffect(() => {
        if (!drawerSubtopicId) return;
        loadSubtopic();
    }, [drawerSubtopicId]);

    const loadSubtopic = async () => {
        const data = await window.api.learning.subtopics.get(drawerSubtopicId!);
        setSubtopic(data);
        if (data) {
            const items = await window.api.learning.checklist.list(drawerSubtopicId!);
            setChecklist(items.map((i: any) => ({
                id: i.id,
                name: i.name,
                completed: i.status === 'completed'
            })));
        }
    };

    if (!drawerSubtopicId || !subtopic) return null;

    const handleUpdate = async (data: Partial<LearningSubtopic>) => {
        await window.api.learning.subtopics.update(drawerSubtopicId!, data);
        setSubtopic(prev => prev ? { ...prev, ...data } : null);
    };

    const toggleChecklistItem = async (id: string) => {
        await window.api.learning.checklist.toggle(id);
        const updated = await window.api.learning.checklist.list(drawerSubtopicId!);
        setChecklist(updated.map((i: any) => ({
            id: i.id,
            name: i.name,
            completed: i.status === 'completed'
        })));
    };

    const addChecklistItem = async () => {
        if (!newName.trim()) return;
        await window.api.learning.checklist.create(drawerSubtopicId!, newName);
        setNewName('');
        const updated = await window.api.learning.checklist.list(drawerSubtopicId!);
        setChecklist(updated.map((i: any) => ({
            id: i.id,
            name: i.name,
            completed: i.status === 'completed'
        })));
    };

    const deleteChecklistItem = async (id: string) => {
        await window.api.learning.checklist.delete(id);
        const updated = await window.api.learning.checklist.list(drawerSubtopicId!);
        setChecklist(updated.map((i: any) => ({
            id: i.id,
            name: i.name,
            completed: i.status === 'completed'
        })));
    };

    const checklistProgress = checklist.length ? (checklist.filter(i => i.completed).length / checklist.length) * 100 : 0;

    return (
        <div className="fixed right-0 top-0 h-full w-[400px] bg-surface shadow-drawer border-l border-border-light z-50 animate-slide-in-right flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border-light bg-canvas">
                <div className="flex items-center gap-2">
                    <span className="tag bg-accent-light text-accent text-[10px] uppercase font-bold">Subtopic</span>
                    <span className="text-xs text-text-secondary truncate max-w-[200px]">
                        {subtopic.topic_name || 'Learning Path'}
                    </span>
                </div>
                <button onClick={() => setDrawerSubtopic(null)} className="p-1 hover:bg-border-light rounded-md transition-colors">
                    <X size={16} className="text-text-secondary" />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
                <section className="space-y-4">
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Name</label>
                        <input
                            className="input-base text-sm font-medium"
                            value={subtopic.name}
                            onChange={e => handleUpdate({ name: e.target.value })}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Status</label>
                            <select
                                className="input-base text-xs"
                                value={subtopic.status}
                                onChange={e => handleUpdate({ status: e.target.value as LearningStatus })}
                            >
                                <option value="not_started">Not Started</option>
                                <option value="in_progress">In Progress</option>
                                <option value="on_hold">On Hold</option>
                                <option value="completed">Completed</option>
                            </select>
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Field</label>
                            <div className="px-3 py-1.5 text-xs bg-border-light rounded-lg text-text-secondary truncate">
                                {subtopic.field_name || 'Unknown'}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Description</label>
                        <textarea
                            className="input-base text-xs min-h-[80px] resize-none"
                            value={subtopic.description || ''}
                            onChange={e => handleUpdate({ description: e.target.value })}
                            placeholder="What are the goals for this subtopic?"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider flex items-center gap-1">
                                <Calendar size={10} /> Start Date
                            </label>
                            <input
                                type="date"
                                className="input-base text-xs"
                                value={subtopic.start_date || ''}
                                onChange={e => handleUpdate({ start_date: e.target.value })}
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider flex items-center gap-1">
                                <Calendar size={10} /> End Date
                            </label>
                            <input
                                type="date"
                                className="input-base text-xs"
                                value={subtopic.end_date || ''}
                                onChange={e => handleUpdate({ end_date: e.target.value })}
                            />
                        </div>
                    </div>
                </section>

                <section className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-2">
                            <CheckCircle2 size={14} /> Checklist
                        </h3>
                        <div className="flex items-center gap-2">
                            <div className="w-16 h-1 bg-border-light rounded-full overflow-hidden">
                                <div className="h-full bg-accent transition-all" style={{ width: `${checklistProgress}%` }} />
                            </div>
                            <span className="text-[10px] text-text-muted font-medium">{checklist.filter(i => i.completed).length}/{checklist.length}</span>
                        </div>
                    </div>
                    <div className="space-y-1">
                        {checklist.map(item => (
                            <div key={item.id} className="flex items-center gap-2 p-2 hover:bg-border-light rounded-lg transition-colors group">
                                <button onClick={() => toggleChecklistItem(item.id)} className="text-text-muted hover:text-accent transition-colors">
                                    {item.completed ? <CheckCircle2 size={14} className="text-completed-fg" /> : <Circle size={14} />}
                                </button>
                                <span className={`text-xs flex-1 truncate ${item.completed ? 'text-text-muted line-through' : 'text-text-base'}`}>
                                    {item.name}
                                </span>
                                <button onClick={() => deleteChecklistItem(item.id)} className="opacity-0 group-hover:opacity-100 p-1 hover:text-cancelled-fg transition-colors">
                                    <Trash2 size={12} />
                                </button>
                            </div>
                        ))}
                    </div>
                    <div className="flex gap-2">
                        <input
                            className="input-base text-xs"
                            placeholder="Add item..."
                            value={newName}
                            onChange={e => setNewName(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && addChecklistItem()}
                        />
                        <button onClick={addChecklistItem} className="p-1.5 bg-accent text-white rounded-lg hover:opacity-90 transition-opacity">
                            <Plus size={14} />
                        </button>
                    </div>
                </section>

                <section className="space-y-3">
                    <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-2">
                        <AlignLeft size={14} /> Notes
                    </h3>
                    <NotesEditor entityType="learning_subtopic" entityId={drawerSubtopicId!} />
                </section>

                <section className="space-y-3">
                    <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-2">
                        <LinkIcon size={14} /> Resources
                    </h3>
                    <LinksPanel entityType="learning_subtopic" entityId={drawerSubtopicId!} />
                </section>

                <section className="space-y-3">
                    <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider flex items-center gap-2">
                        <FileText size={14} /> Files
                    </h3>
                    <AttachmentsPanel entityType="learning_subtopic" entityId={drawerSubtopicId!} />
                </section>
            </div>
        </div>
    );
};
