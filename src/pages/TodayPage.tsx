import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import {
    ChevronDown,
    ChevronRight,
    CheckCircle2,
    AlertCircle,
    ArrowUp
} from 'lucide-react';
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

import { useAppStore } from '../store';
import { Task } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { PriorityBadge } from '../components/common/PriorityBadge';
import { DailyScratchPad } from '../components/common/DailyScratchpad';

// Groups for Priority and Status views
const PRIORITY_GROUPS = [
    { id: 'urgent', label: 'Urgent', color: 'prio-urgent-fg' },
    { id: 'high', label: 'High', color: 'prio-high-fg' },
    { id: 'medium', label: 'Medium', color: 'prio-med-fg' },
    { id: 'low', label: 'Low', color: 'prio-low-fg' },
];

const STATUS_GROUPS = [
    { id: 'in_progress', label: 'In Progress' },
    { id: 'on_hold', label: 'On Hold' },
    { id: 'backlog', label: 'Backlog' },
    { id: 'completed', label: 'Completed' },
    { id: 'cancelled', label: 'Cancelled' },
];

interface TaskRowProps {
    task: Task;
    onToggle: (id: string) => void;
    onSelect: (id: string) => void;
}

function TaskRow({ task, onToggle, onSelect }: TaskRowProps) {
    const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: task.id });

    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Transform.toString(transform), transition }}
            className="flex items-center gap-3 px-3 py-2 hover:bg-border-light rounded-lg group cursor-pointer"
            onClick={() => onSelect(task.id)}
        >
            <div
                {...attributes}
                {...listeners}
                className="w-4 h-4 rounded-full border-2 border-border-base flex items-center justify-center hover:border-accent transition-colors"
                onClick={(e) => {
                    e.stopPropagation();
                    onToggle(task.id);
                }}
            >
                {task.status === 'completed' && <CheckCircle2 className="w-3 h-3 text-completed-fg" />}
            </div>
            <div className="flex-1 min-w-0">
                <p className={`text-sm truncate ${task.status === 'completed' ? 'text-text-muted line-through' : 'text-text-base'}`}>
                    {task.name}
                </p>
            </div>
            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <StatusBadge status={task.status} size="sm" />
                <PriorityBadge priority={task.priority} showLabel={false} />
            </div>
        </div>
    );
}

export const TodayPage: React.FC = () => {
    const {
        tasks,
        studyingSubtopics,
        setDrawerTask,
        setDrawerSubtopic,
        setTasks,
        loadingTasks
    } = useAppStore();
    const [viewMode, setViewMode] = useState<'priority' | 'status'>('priority');
    const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({ completed: true });

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor)
    );

    const todayStr = format(new Date(), 'yyyy-MM-dd');

    useEffect(() => {
        if (loadingTasks) return;

        const lastRollover = localStorage.getItem('mytasks_last_rollover');
        if (lastRollover !== todayStr) {
            const overdue = tasks.filter(t => t.due_date && t.due_date < todayStr && t.status !== 'completed' && t.status !== 'cancelled');

            if (overdue.length > 0) {
                Promise.all(overdue.map(t => window.api.tasks.update(t.id, { due_date: todayStr })))
                    .then(() => {
                        window.api.tasks.list().then(setTasks);
                        localStorage.setItem('mytasks_last_rollover', todayStr);
                    });
            } else {
                localStorage.setItem('mytasks_last_rollover', todayStr);
            }
        }
    }, [loadingTasks, tasks, todayStr, setTasks]);
    const todayTasks = tasks.filter(t => t.due_date === todayStr);
    const overdueTasks = tasks.filter(t => t.due_date && t.due_date < todayStr && t.status !== 'completed' && t.status !== 'cancelled');

    const completedCount = todayTasks.filter(t => t.status === 'completed').length;
    const progress = todayTasks.length ? (completedCount / todayTasks.length) * 100 : 0;

    const handleToggleTask = async (id: string) => {
        const task = tasks.find(t => t.id === id);
        if (!task) return;
        const newStatus = task.status === 'completed' ? 'backlog' : 'completed';
        await window.api.tasks.updateStatus(id, newStatus);
        const updatedTasks = await window.api.tasks.list();
        setTasks(updatedTasks);
    };

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over || active.id === over.id) return;

        // In a real app, we'd determine if the drop target is a "bucket" or another task
        // For this MVP, we'll assume the target ID is a group ID if it's not a task ID
        const targetId = over.id as string;
        const taskId = active.id as string;
        const task = tasks.find(t => t.id === taskId);
        if (!task) return;

        let updateData: Partial<Task> = {};
        if (viewMode === 'priority' && PRIORITY_GROUPS.some(g => g.id === targetId)) {
            updateData.priority = targetId as any;
        } else if (viewMode === 'status' && STATUS_GROUPS.some(g => g.id === targetId)) {
            updateData.status = targetId as any;
        }

        if (Object.keys(updateData).length > 0) {
            await window.api.tasks.update(taskId, updateData);
            const updatedTasks = await window.api.tasks.list();
            setTasks(updatedTasks);
        }
    };

    const toggleGroup = (id: string) => setCollapsedGroups(prev => ({ ...prev, [id]: !prev[id] }));

    const moveTaskToToday = async (id: string) => {
        await window.api.tasks.update(id, { due_date: todayStr });
        const updatedTasks = await window.api.tasks.list();
        setTasks(updatedTasks);
    };

    return (
        <div className="flex-1 overflow-y-auto p-6 space-y-8 pb-32">
            <header className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-text-base">{format(new Date(), 'EEEE, MMMM d')}</h1>
                    <p className="text-text-secondary text-sm mt-1">
                        {todayTasks.length} tasks for today • {completedCount} completed
                    </p>
                </div>
                <div className="w-48 h-2 bg-border-light rounded-full overflow-hidden">
                    <div
                        className="h-full bg-accent transition-all duration-500"
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </header>

            <div className="flex items-center justify-between">
                <div className="flex bg-border-light p-1 rounded-lg">
                    <button
                        onClick={() => setViewMode('priority')}
                        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${viewMode === 'priority' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary'}`}
                    >
                        Priority
                    </button>
                    <button
                        onClick={() => setViewMode('status')}
                        className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors ${viewMode === 'status' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary'}`}
                    >
                        Status
                    </button>
                </div>
            </div>

            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <div className="space-y-6">
                    {(viewMode === 'priority' ? PRIORITY_GROUPS : STATUS_GROUPS).map(group => {
                        const groupTasks = todayTasks.filter(t =>
                            viewMode === 'priority' ? t.priority === group.id : t.status === group.id
                        );
                        if (groupTasks.length === 0 && group.id === 'completed') return null;
                        if (groupTasks.length === 0) return null; // hide empty groups except maybe backlog

                        return (
                            <div key={group.id} className="space-y-2">
                                <div
                                    className="flex items-center gap-2 cursor-pointer group"
                                    onClick={() => toggleGroup(group.id)}
                                >
                                    {collapsedGroups[group.id] ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
                                    <span className="text-sm font-semibold text-text-secondary uppercase tracking-wide">
                                        {group.label} ({groupTasks.length})
                                    </span>
                                </div>
                                {!collapsedGroups[group.id] && (
                                    <SortableContext items={groupTasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                                        <div className="pl-6 space-y-1" id={group.id}>
                                            {groupTasks.map(task => (
                                                <TaskRow
                                                    key={task.id}
                                                    task={task}
                                                    onToggle={handleToggleTask}
                                                    onSelect={(id) => setDrawerTask(id)}
                                                />
                                            ))}
                                        </div>
                                    </SortableContext>
                                )}
                            </div>
                        );
                    })}
                </div>
            </DndContext>

            {studyingSubtopics.length > 0 && (
                <section className="space-y-3">
                    <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wide px-1">Currently Studying</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {studyingSubtopics.map(subtopic => (
                            <div
                                key={subtopic.id}
                                className="card p-3 cursor-pointer hover:border-accent transition-colors group"
                                onClick={() => setDrawerSubtopic(subtopic.id)}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium truncate">{subtopic.name}</span>
                                    <StatusBadge status={subtopic.status as any} size="sm" />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {overdueTasks.length > 0 && (
                <section className="space-y-3">
                    <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wide px-1 flex items-center gap-2">
                        <AlertCircle size={14} className="text-cancelled-fg" />
                        Overdue
                    </h2>
                    <div className="space-y-1 pl-6">
                        {overdueTasks.map(task => (
                            <div
                                key={task.id}
                                className="flex items-center justify-between px-3 py-2 hover:bg-border-light rounded-lg group cursor-pointer"
                                onClick={() => setDrawerTask(task.id)}
                            >
                                <div className="flex items-center gap-3 overflow-hidden">
                                    <div className="w-4 h-4 rounded-full border-2 border-border-base flex items-center justify-center">
                                        {task.status === 'completed' && <CheckCircle2 className="w-3 h-3 text-completed-fg" />}
                                    </div>
                                    <span className={`text-sm truncate ${task.status === 'completed' ? 'text-text-muted line-through' : 'text-text-base'}`}>
                                        {task.name}
                                    </span>
                                </div>
                                <button
                                    className="p-1 rounded hover:bg-canvas text-text-muted hover:text-accent transition-colors"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        moveTaskToToday(task.id);
                                    }}
                                    title="Move to today"
                                >
                                    <ArrowUp size={14} />
                                </button>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            <div className="pt-8">
                <DailyScratchPad />
            </div>
        </div>
    );
};
