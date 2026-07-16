import React from 'react';
import { Task } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { PriorityBadge } from '../common/PriorityBadge';

interface Props {
    tasks: Task[];
    onTaskClick: (id: string) => void;
}

export const TaskList: React.FC<Props> = ({ tasks, onTaskClick }) => {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead className="text-text-muted font-semibold uppercase tracking-wider text-[10px]">
                    <tr>
                        <th className="px-4 py-2">Task</th>
                        <th className="px-4 py-2">Status</th>
                        <th className="px-4 py-2">Priority</th>
                        <th className="px-4 py-2">Type</th>
                        <th className="px-4 py-2">Due Date</th>
                        <th className="px-4 py-2">Subtasks</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border-light">
                    {tasks.map(task => (
                        <tr
                            key={task.id}
                            className="hover:bg-border-light group cursor-pointer transition-colors"
                            onClick={() => onTaskClick(task.id)}
                        >
                            <td className="px-4 py-3 font-medium text-text-base truncate max-w-xs">{task.name}</td>
                            <td className="px-4 py-3"><StatusBadge status={task.status as any} size="sm" /></td>
                            <td className="px-4 py-3"><PriorityBadge priority={task.priority} showLabel={false} /></td>
                            <td className="px-4 py-3 text-text-secondary">{task.type}</td>
                            <td className="px-4 py-3 text-text-secondary">{task.due_date || 'No date'}</td>
                            <td className="px-4 py-3 text-text-secondary">
                                {task.subtask_count || 0}/{task.completed_subtask_count || 0}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};
