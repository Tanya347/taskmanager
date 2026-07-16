import React, { useState } from 'react';
import { Dialog } from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { LearningField } from '../../types';

interface Props {
    isOpen: boolean;
    onClose: () => void;
}

export const FieldModal: React.FC<Props> = ({ isOpen, onClose }) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [color, setColor] = useState('#7868EE');
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const handleCreate = async () => {
        if (!name.trim()) return;
        setLoading(true);
        try {
            await window.api.learning.fields.create({
                name,
                description,
                color,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            });
            onClose();
        } catch (e) {
            console.error('Failed to create field', e);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog.Root open={isOpen} onOpenChange={onClose}>
            <Dialog.Portal>
                <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
                    <Dialog.Content className="card w-full max-w-md p-6 space-y-6 animate-fade-in">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold text-text-base">New Learning Field</h3>
                            <button onClick={onClose} className="p-1 hover:bg-border-light rounded-md transition-colors">
                                <X size={16} className="text-text-secondary" />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Field Name</label>
                                <input
                                    className="input-base"
                                    placeholder="e.g. Computer Science, Painting, Japanese..."
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    autoFocus
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Description</label>
                                <textarea
                                    className="input-base min-h-[100px] resize-none"
                                    placeholder="What are you aiming to master in this field?"
                                    value={description}
                                    onChange={e => setDescription(e.target.value)}
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Theme Color</label>
                                <div className="flex items-center gap-3">
                                    <input
                                        type="color"
                                        className="w-10 h-10 rounded-lg cursor-pointer border-none bg-transparent"
                                        value={color}
                                        onChange={e => setColor(e.target.value)}
                                    />
                                    <span className="text-xs font-mono text-text-secondary">{color}</span>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-4">
                            <button onClick={onClose} className="px-4 py-1.5 text-xs font-medium text-text-secondary hover:text-text-base transition-colors">
                                Cancel
                            </button>
                            <button
                                onClick={handleCreate}
                                disabled={loading || !name.trim()}
                                className="btn-primary px-6 flex items-center gap-2 disabled:opacity-50"
                            >
                                {loading ? 'Creating...' : 'Create Field'}
                            </button>
                        </div>
                    </Dialog.Content>
                </div>
            </Dialog.Portal>
        </Dialog.Root>
    );
};
