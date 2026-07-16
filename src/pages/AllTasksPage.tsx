import React, { useState, useEffect } from 'react';
import { LayoutGrid, List, Calendar, Folder, GitGraph } from 'lucide-react';
import { useAppStore } from '../store';
import { KanbanBoard } from '../components/tasks/KanbanBoard';
import { TaskList } from '../components/tasks/TaskList';
import { TaskCalendar } from '../components/tasks/TaskCalendar';
import { TaskFlowChart } from '../components/flow/TaskFlowChart';

export const AllTasksPage: React.FC = () => {
    const {
        tasks,
        features,
        setTasks,
        allTasksView,
        setAllTasksView,
        setDrawerTask
    } = useAppStore();

    useEffect(() => {
        const load = async () => {
            const data = await window.api.tasks.list();
            setTasks(data);
        };
        load();

        window.addEventListener('tasks-updated', async () => {
            const data = await window.api.tasks.list();
            setTasks(data);
        });

        return () => window.removeEventListener('tasks-updated', async () => {});
    }, [setTasks]);

    return (
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <header className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-text-base">All Tasks</h1>
                    <p className="text-text-secondary text-sm mt-1">
                        Overview of all work across all projects.
                    </p>
                </div>
                <div className="flex bg-border-light p-1 rounded-lg">
                    <button
                        onClick={() => setAllTasksView('kanban')}
                        className={`p-1.5 rounded-md transition-colors ${allTasksView === 'kanban' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary hover:text-text-base'}`}
                    >
                        <LayoutGrid size={16} />
                    </button>
                    <button
                        onClick={() => setAllTasksView('list')}
                        className={`p-1.5 rounded-md transition-colors ${allTasksView === 'list' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary hover:text-text-base'}`}
                    >
                        <List size={16} />
                    </button>
                    <button
                        onClick={() => setAllTasksView('calendar')}
                        className={`p-1.5 rounded-md transition-colors ${allTasksView === 'calendar' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary hover:text-text-base'}`}
                    >
                        <Calendar size={16} />
                    </button>
                    <button
                        onClick={() => setAllTasksView('by-project')}
                        className={`p-1.5 rounded-md transition-colors ${allTasksView === 'by-project' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary hover:text-text-base'}`}
                    >
                        <Folder size={16} />
                    </button>
                    <button
                        onClick={() => setAllTasksView('flow')}
                        className={`p-1.5 rounded-md transition-colors ${allTasksView === 'flow' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary hover:text-text-base'}`}
                    >
                        <GitGraph size={16} />
                    </button>
                </div>
            </header>

            <div className="transition-all">
                {allTasksView === 'kanban' && (
                    <KanbanBoard
                        featureId="" // All tasks
                        tasks={tasks}
                        onTaskClick={setDrawerTask}
                    />
                )}
                {allTasksView === 'list' && (
                    <TaskList
                        tasks={tasks}
                        onTaskClick={setDrawerTask}
                    />
                )}
                {allTasksView === 'calendar' && (
                    <TaskCalendar
                        tasks={tasks}
                        onTaskClick={setDrawerTask}
                    />
                )}
                {allTasksView === 'by-project' && (
                    <div className="space-y-6">
                        {/* Simplified by-project view: tasks grouped by feature_id */}
                        {Array.from(new Set(tasks.map(t => t.feature_id))).map(fid => (
                            <div key={fid} className="space-y-2">
                                <h3 className="text-sm font-bold text-text-base flex items-center gap-2">
                                    <Folder size={14} />
                                    {fid ? (features.find(f => f.id === fid)?.name || 'Unknown Project') : 'No Project'}
                                </h3>
                                <TaskList tasks={tasks.filter(t => t.feature_id === fid)} onTaskClick={setDrawerTask} />
                            </div>
                        ))}
                    </div>
                )}
                {allTasksView === 'flow' && (
                    <TaskFlowChart />
                )}
            </div>
        </div>
    );
};
