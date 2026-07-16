import React, { useState, useEffect } from 'react';
import { Task } from '../../types';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent
} from '@dnd-kit/core';
import {
    SortableContext,
    verticalListSortingStrategy,
    useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useAppStore } from '../../store';
import { StatusBadge } from '../common/StatusBadge';

const COLUMNS = [
    { id: 'backlog', label: 'Backlog' },
    { id: 'in_progress', label: 'In Progress' },
    { id: 'testing', label: 'Testing' },
    { id: 'pr_raised', label: 'PR Raised' },
    { id: 'completed', label: 'Completed' },
    { id: 'cancelled', label: 'Cancelled' },
];

function SortableTaskCard({ task, onSelect }: { task: Task; onSelect: (id: string) => void }) {
    const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: task.id });

    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Transform.toString(transform), transition }}
            {...attributes}
            {...listeners}
            className="card p-3 mb-3 cursor-grab active:cursor-grabbing hover:border-accent transition-colors group"
            onClick={() => onSelect(task.id)}
        >
            <div className="flex items-start justify-between mb-2">
                <span className="text-xs font-medium text-text-secondary truncate">{task.name}</span>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <StatusBadge status={task.status as any} size="sm" />
                </div>
            </div>
            <div className="flex items-center justify-between text-[10px] text-text-muted">
                <span>{task.type}</span>
                <span>{task.due_date || 'No date'}</span>
            </div>
        </div>
    );
}

export const KanbanBoard: React.FC<{
    featureId: string;
    tasks: Task[];
    onTaskClick: (id: string) => void;
}> = ({ featureId, tasks, onTaskClick }) => {
    const { setTasks } = useAppStore();

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor)
    );

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over) return;

        const taskId = active.id as string;
        const targetId = over.id as string;

        if (COLUMNS.some(c => c.id === targetId)) {
            await window.api.tasks.updateStatus(taskId, targetId as any);
            const updatedTasks = await window.api.tasks.list();
            setTasks(updatedTasks);
        }
    };

    return (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <div className="flex gap-6 overflow-x-auto pb-6 h-full">
                {COLUMNS.map(col => (
                    <div key={col.id} className="flex-shrink-0 w-72 flex flex-col">
                        <div className="flex items-center justify-between mb-3 px-2">
                            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                                {col.label} ({tasks.filter(t => t.status === col.id).length})
                            </span>
                        </div>
                        <div
                            className="flex-1 bg-border-light/50 p-3 rounded-2xl min-h-[500px]"
                            id={col.id}
                        >
                            <SortableContext items={tasks.filter(t => t.status === col.id).map(t => t.id)} strategy={verticalListSortingStrategy}>
                                {tasks.filter(t => t.status === col.id).map(task => (
                                    <SortableTaskCard
                                        key={task.id}
                                        task={task}
                                        onSelect={onTaskClick}
                                    />
                                ))}
                            </SortableContext>
                        </div>
                    </div>
                ))}
            </div>
        </DndContext>
    );
};
