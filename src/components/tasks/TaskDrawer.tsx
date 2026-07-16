import React, { useState, useEffect } from 'react';
import { X, Calendar, Tag, Folder, FileText, Paperclip, Link as LinkIcon, Trophy } from 'lucide-react';
import { useAppStore } from '../../store';
import { Task, Feature } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { PriorityBadge } from '../common/PriorityBadge';
import { SubtaskList } from '../subtasks/SubtaskList';
import { NotesEditor } from '../common/NotesEditor';
import { AttachmentsPanel } from '../common/AttachmentsPanel';
import { LinksPanel } from '../common/LinksPanel';

export const TaskDrawer: React.FC = () => {
    const { drawerTaskId, setDrawerTask, tasks, features } = useAppStore();
    const [task, setTask] = useState<Task | null>(null);
    const [feature, setFeature] = useState<Feature | null>(null);

    useEffect(() => {
        if (!drawerTaskId) return;
        const t = tasks.find(task => task.id === drawerTaskId);
        if (t) {
            setTask(t);
            if (t.feature_id) {
                setFeature(features.find(f => f.id === t.feature_id) || null);
            }
        }
    }, [drawerTaskId, tasks, features]);

    if (!task) return null;

    return (
        <div className="fixed right-0 top-0 h-full w-[420px] bg-surface shadow-drawer z-50 animate-slide-in-right flex flex-col border-l border-border-base">
            <header className="flex items-center justify-between p-4 border-b border-border-light">
                <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-border-light text-text-secondary text-[10px] font-bold uppercase">
                        {task.type}
                    </span>
                </div>
                <button
                    onClick={() => setDrawerTask(null)}
                    className="p-1 hover:bg-canvas rounded-lg transition-colors"
                >
                    <X size={18} className="text-text-secondary" />
                </button>
            </header>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
                <div className="space-y-1">
                    <input
                        className="text-xl font-bold text-text-base outline-none w-full bg-transparent"
                        value={task.name}
                        onChange={async (e) => {
                            const name = e.target.value;
                            await window.api.tasks.update(task.id, { name });
                            // Update store local state
                            useAppStore.getState().patchTaskLocal(task.id, { name });
                        }}
                    />
                    <p className="text-text-secondary text-sm">Task details and management</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-text-muted uppercase flex items-center gap-1">
                            <Tag size={10} /> Status
                        </label>
                        <select
                            className="input-base"
                            value={task.status}
                            onChange={async (e) => {
                                const status = e.target.value as any;
                                await window.api.tasks.updateStatus(task.id, status);
                                useAppStore.getState().patchTaskLocal(task.id, { status });
                            }}
                        >
                            <option value="backlog">Backlog</option>
                            <option value="in_progress">In Progress</option>
                            <option value="completed">Completed</option>
                            <option value="on_hold">On Hold</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-text-muted uppercase flex items-center gap-1">
                            <Trophy size={10} /> Priority
                        </label>
                        <select
                            className="input-base"
                            value={task.priority}
                            onChange={async (e) => {
                                const priority = e.target.value as any;
                                await window.api.tasks.update(task.id, { priority });
                                useAppStore.getState().patchTaskLocal(task.id, { priority });
                            }}
                        >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                            <option value="urgent">Urgent</option>
                        </select>
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-text-muted uppercase flex items-center gap-1">
                            <Calendar size={10} /> Due Date
                        </label>
                        <input
                            type="date"
                            className="input-base"
                            value={task.due_date || ''}
                            onChange={async (e) => {
                                const due_date = e.target.value;
                                await window.api.tasks.update(task.id, { due_date });
                                useAppStore.getState().patchTaskLocal(task.id, { due_date });
                            }}
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-text-muted uppercase flex items-center gap-1">
                            <Folder size={10} /> Project
                        </label>
                        <select
                            className="input-base"
                            value={task.feature_id || ''}
                            onChange={async (e) => {
                                const feature_id = e.target.value;
                                await window.api.tasks.update(task.id, { feature_id: feature_id || undefined });
                                useAppStore.getState().patchTaskLocal(task.id, { feature_id: feature_id || undefined });
                            }}
                        >
                            <option value="">No Project</option>
                            {features.map(f => (
                                <option key={f.id} value={f.id}>{f.name}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-text-base uppercase tracking-wider">Subtasks</h3>
                        <span className="text-[10px] text-text-muted">
                            {task.completed_subtask_count || 0} / {task.subtask_count || 0}
                        </span>
                    </div>
                    <SubtaskList taskId={task.id} />
                </div>

                <div className="space-y-3">
                    <h3 className="text-xs font-bold text-text-base uppercase tracking-wider flex items-center gap-2">
                        <FileText size={14} /> Notes
                    </h3>
                    <NotesEditor entityType="task" entityId={task.id} />
                </div>

                <div className="space-y-3">
                    <h3 className="text-xs font-bold text-text-base uppercase tracking-wider flex items-center gap-2">
                        <Paperclip size={14} /> Files
                    </h3>
                    <AttachmentsPanel entityType="task" entityId={task.id} />
                </div>

                <div className="space-y-3">
                    <h3 className="text-xs font-bold text-text-base uppercase tracking-wider flex items-center gap-2">
                        <LinkIcon size={14} /> Links
                    </h3>
                    <LinksPanel entityType="task" entityId={task.id} />
                </div>

                <footer className="pt-8 pb-4 text-[10px] text-text-muted space-y-1 border-t border-border-light">
                    <div className="flex justify-between">
                        <span>Created: {task.created_at}</span>
                    </div>
                    <div className="flex justify-between">
                        <span>Updated: {task.updated_at}</span>
                    </div>
                </footer >
            </div>
        </div>
    );
};
