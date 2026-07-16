import React, { useState, useEffect } from 'react';
import { Subtask } from '../../types';
import { Plus, Trash2, CheckCircle2, Circle } from 'lucide-react';

interface Props {
    taskId: string;
}

export const SubtaskList: React.FC<Props> = ({ taskId }) => {
    const [subtasks, setSubtasks] = useState<Subtask[]>([]);
    const [newName, setNewName] = useState('');

    useEffect(() => {
        load();
    }, [taskId]);

    const load = async () => {
        const data = await window.api.subtasks.list(taskId);
        setSubtasks(data);
    };

    const handleAdd = async () => {
        if (!newName.trim()) return;
        await window.api.subtasks.create({
            task_id: taskId,
            name: newName,
            status: 'backlog',
            position: subtasks.length
        });
        setNewName('');
        await load();
    };

    const handleToggle = async (id: string) => {
        await window.api.subtasks.toggle(id);
        await load();
    };

    const handleDelete = async (id: string) => {
        await window.api.subtasks.delete(id);
        await load();
    };

    const progress = subtasks.length ? (subtasks.filter(s => s.status === 'completed').length / subtasks.length) * 100 : 0;

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between mb-2">
                <div className="flex-1 h-1.5 bg-border-light rounded-full overflow-hidden mr-3">
                    <div
                        className="h-full bg-accent transition-all"
                        style={{ width: `${progress}%` }}
                    />
                </div>
                <span className="text-[10px] text-text-muted font-medium">
                    {subtasks.filter(s => s.status === 'completed').length}/{subtasks.length}
                </span>
            </div>

            <div className="space-y-1">
                {subtasks.map(st => (
                    <div
                        key={st.id}
                        className="flex items-center gap-2 p-2 hover:bg-border-light rounded-lg transition-colors group"
                    >
                        <button
                            onClick={() => handleToggle(st.id)}
                            className="text-text-muted hover:text-accent transition-colors"
                        >
                            {st.status === 'completed' ? <CheckCircle2 size={14} className="text-completed-fg" /> : <Circle size={14} />}
                        </button>
                        <span className={`text-xs flex-1 truncate ${st.status === 'completed' ? 'text-text-muted line-through' : 'text-text-base'}`}>
                            {st.name}
                        </span>
                        <button
                            onClick={() => handleDelete(st.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 hover:text-cancelled-fg transition-colors"
                        >
                            <Trash2 size={12} />
                        </button>
                    </div>
                ))}
            </div>

            <div className="flex gap-2 mt-4">
                <input
                    className="input-base text-xs"
                    placeholder="New subtask..."
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAdd()}
                />
                <button
                    onClick={handleAdd}
                    className="p-1.5 bg-accent text-white rounded-lg hover:opacity-90 transition-opacity"
                >
                    <Plus size={14} />
                </button>
            </div>
        </div>
    );
};
