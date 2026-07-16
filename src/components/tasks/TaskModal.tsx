import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Task, Priority, Status } from '../../types';
import { X } from 'lucide-react';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    featureId?: string;
    task?: Task;
}

export const TaskModal: React.FC<Props> = ({ isOpen, onClose, featureId, task }) => {
    const [data, setData] = useState<Partial<Task>>(task || {
        name: '',
        description: '',
        status: 'backlog',
        priority: 'medium',
        type: 'task',
        due_date: '',
    });

    const handleSave = async () => {
        if (!data.name) return;
        if (task) {
            await window.api.tasks.update(task.id, data);
        } else {
            await window.api.tasks.create({
                ...data,
                feature_id: featureId
            });
        }
        window.dispatchEvent(new Event('tasks-updated'));
        onClose();
    };

    return (
        <Dialog.Root open={isOpen} onOpenChange={onClose}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[100]" />
                <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-surface rounded-2xl shadow-modal z-[101] overflow-hidden">
                    <div className="flex items-center justify-between p-4 border-b border-border-light">
                        <Dialog.Title className="font-bold text-text-base">
                            {task ? 'Edit Task' : 'New Task'}
                        </Dialog.Title>
                        <button onClick={onClose} className="p-1 hover:bg-canvas rounded-lg transition-colors">
                            <X size={18} className="text-text-secondary" />
                        </button>
                    </div>

                    <div className="p-6 space-y-4">
                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-text-secondary uppercase">Task Name</label>
                            <input
                                className="input-base"
                                value={data.name}
                                onChange={e => setData({...data, name: e.target.value})}
                                placeholder="What needs to be done?"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-text-secondary uppercase">Description</label>
                            <textarea
                                className="input-base h-24 resize-none"
                                value={data.description}
                                onChange={e => setData({...data, description: e.target.value})}
                                placeholder="Add more details..."
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-text-secondary uppercase">Status</label>
                                <select
                                    className="input-base"
                                    value={data.status}
                                    onChange={e => setData({...data, status: e.target.value as Status})}
                                >
                                    <option value="backlog">Backlog</option>
                                    <option value="in_progress">In Progress</option>
                                    <option value="completed">Completed</option>
                                    <option value="on_hold">On Hold</option>
                                    <option value="cancelled">Cancelled</option>
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-text-secondary uppercase">Priority</label>
                                <select
                                    className="input-base"
                                    value={data.priority}
                                    onChange={e => setData({...data, priority: e.target.value as Priority})}
                                >
                                    <option value="low">Low</option>
                                    <option value="medium">Medium</option>
                                    <option value="high">High</option>
                                    <option value="urgent">Urgent</option>
                                </select>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-text-secondary uppercase">Type</label>
                                <select
                                    className="input-base"
                                    value={data.type}
                                    onChange={e => setData({...data, type: e.target.value})}
                                >
                                    <option value="feature">Feature</option>
                                    <option value="bug">Bug</option>
                                    <option value="chore">Chore</option>
                                    <option value="research">Research</option>
                                    <option value="design">Design</option>
                                    <option value="docs">Docs</option>
                                    <option value="other">Other</option>
                                    <option value="learning">Learning</option>
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-text-secondary uppercase">Due Date</label>
                                <input
                                    type="date"
                                    className="input-base"
                                    value={data.due_date || ''}
                                    onChange={e => setData({...data, due_date: e.target.value})}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="p-4 bg-canvas border-t border-border-light flex justify-end gap-3">
                        <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-text-base transition-colors">
                            Cancel
                        </button>
                        <button onClick={handleSave} className="btn-primary px-6">
                            Save Task
                        </button>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
};
