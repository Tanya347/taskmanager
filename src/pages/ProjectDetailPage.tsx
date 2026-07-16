import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store';
import { Feature, Task } from '../types';
import {
    Calendar,
    LayoutGrid,
    List,
    ChevronLeft,
    Plus,
    Save
} from 'lucide-react';
import { StatusBadge } from '../components/common/StatusBadge';
import { PriorityBadge } from '../components/common/PriorityBadge';
import { KanbanBoard } from '../components/tasks/KanbanBoard';
import { TaskList } from '../components/tasks/TaskList';
import { TaskCalendar } from '../components/tasks/TaskCalendar';
import { TaskModal } from '../components/tasks/TaskModal';

export const ProjectDetailPage: React.FC = () => {
    const {
        selectedProjectId,
        navigate,
        taskView,
        setTaskView,
        features,
        tasks,
        setTasks,
        setDrawerTask
    } = useAppStore();

    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [feature, setFeature] = useState<Feature | null>(null);

    useEffect(() => {
        if (selectedProjectId) {
            setFeature(features.find(f => f.id === selectedProjectId) || null);
            loadTasks();
        }
    }, [selectedProjectId, features]);

    const loadTasks = async () => {
        if (!selectedProjectId) return;
        const data = await window.api.tasks.list(selectedProjectId);
        setTasks(data);
    };

    if (!feature) return <div className="p-8 text-text-secondary">Project not found</div>;

    return (
        <div className="flex-1 overflow-y-auto flex flex-col">
            <header className="p-6 border-b border-border-base bg-surface sticky top-0 z-10">
                <div className="flex items-center gap-4 mb-6">
                    <button
                        onClick={() => navigate('projects')}
                        className="p-2 hover:bg-border-light rounded-lg transition-colors"
                    >
                        <ChevronLeft size={20} />
                    </button>
                    <div className="flex-1 min-w-0">
                        <h1 className="text-2xl font-bold text-text-base truncate">{feature.name}</h1>
                        <div className="flex items-center gap-2 mt-1">
                            <StatusBadge status={feature.status} size="sm" />
                            <PriorityBadge priority={feature.priority} showLabel={false} />
                            <span className="text-xs text-text-muted uppercase font-semibold">{feature.category}</span>
                        </div>
                    </div>
                    <button
                        onClick={() => setIsTaskModalOpen(true)}
                        className="btn-primary flex items-center gap-2"
                    >
                        <Plus size={16} />
                        New Task
                    </button>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex bg-border-light p-1 rounded-lg w-fit">
                        <button
                            onClick={() => setTaskView('kanban')}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${taskView === 'kanban' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary'}`}
                        >
                            <div className="flex items-center gap-2">
                                <LayoutGrid size={14} />
                                Kanban
                            </div>
                        </button>
                        <button
                            onClick={() => setTaskView('list')}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${taskView === 'list' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary'}`}
                        >
                            <div className="flex items-center gap-2">
                                <List size={14} />
                                List
                            </div>
                        </button>
                        <button
                            onClick={() => setTaskView('calendar')}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${taskView === 'calendar' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary'}`}
                        >
                            <div className="flex items-center gap-2">
                                <Calendar size={14} />
                                Calendar
                            </div>
                        </button>
                    </div>
                </div>
            </header>

            <main className="p-6 flex-1 overflow-auto">
                {taskView === 'kanban' && (
                    <KanbanBoard
                        featureId={selectedProjectId!}
                        tasks={tasks.filter(t => t.feature_id === selectedProjectId)}
                        onTaskClick={setDrawerTask}
                    />
                )}
                {taskView === 'list' && (
                    <TaskList
                        tasks={tasks.filter(t => t.feature_id === selectedProjectId)}
                        onTaskClick={setDrawerTask}
                    />
                )}
                {taskView === 'calendar' && (
                    <TaskCalendar
                        tasks={tasks.filter(t => t.feature_id === selectedProjectId)}
                        onTaskClick={setDrawerTask}
                    />
                )}
            </main>

            <TaskModal
                isOpen={isTaskModalOpen}
                onClose={() => setIsTaskModalOpen(false)}
                featureId={selectedProjectId}
            />
        </div>
    );
};
