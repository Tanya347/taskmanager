import React, { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Feature, Priority, Category, Status } from '../../types';
import { X } from 'lucide-react';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    feature?: Feature;
}

export const FeatureModal: React.FC<Props> = ({ isOpen, onClose, feature }) => {
    const [data, setData] = useState<Partial<Feature>>(feature || {
        name: '',
        description: '',
        status: 'backlog',
        priority: 'medium',
        category: 'side_project',
    });

    const handleSave = async () => {
        if (!data.name) return;
        if (feature) {
            await window.api.features.update(feature.id, data);
        } else {
            await window.api.features.create(data);
        }
        window.dispatchEvent(new Event('features-updated'));
        onClose();
    };

    return (
        <Dialog.Root open={isOpen} onOpenChange={onClose}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[100]" />
                <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-surface rounded-2xl shadow-modal z-[101] overflow-hidden">
                    <div className="flex items-center justify-between p-4 border-b border-border-light">
                        <Dialog.Title className="font-bold text-text-base">
                            {feature ? 'Edit Project' : 'New Project'}
                        </Dialog.Title>
                        <button onClick={onClose} className="p-1 hover:bg-canvas rounded-lg transition-colors">
                            <X size={18} className="text-text-secondary" />
                        </button>
                    </div>

                    <div className="p-6 space-y-4">
                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-text-secondary uppercase">Project Name</label>
                            <input
                                className="input-base"
                                value={data.name}
                                onChange={e => setData({...data, name: e.target.value})}
                                placeholder="Enter project name..."
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-text-secondary uppercase">Description</label>
                            <textarea
                                className="input-base h-24 resize-none"
                                value={data.description}
                                onChange={e => setData({...data, description: e.target.value})}
                                placeholder="What is this project about?"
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
                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-text-secondary uppercase">Category</label>
                            <select
                                className="input-base"
                                value={data.category}
                                onChange={e => setData({...data, category: e.target.value as Category})}
                            >
                                <option value="learning">Learning</option>
                                <option value="side_project">Side Project</option>
                                <option value="other">Other</option>
                                <option value="chore">Chore</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-text-secondary uppercase">Color</label>
                            <div className="flex gap-2">
                                {['#7868EE', '#F87171', '#4ADE80', '#FACC15', '#60A5FA', '#C084FC', '#E2DDD5'].map(color => (
                                    <button
                                        key={color}
                                        onClick={() => setData({...data, color})}
                                        className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${data.color === color ? 'border-text-base scale-110' : 'border-transparent'}`}
                                        style={{ backgroundColor: color }}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="p-4 bg-canvas border-t border-border-light flex justify-end gap-3">
                        <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-text-secondary hover:text-text-base transition-colors">
                            Cancel
                        </button>
                        <button onClick={handleSave} className="btn-primary px-6">
                            Save Project
                        </button>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
};
