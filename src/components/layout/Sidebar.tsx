import React from 'react';
import {
    Calendar,
    Folder,
    Layers,
    GraduationCap,
    BookOpen,
    StickyNote,
    Settings,
    ChevronRight
} from 'lucide-react';
import { useAppStore, AppView } from '../../store';

const NAV_ITEMS: { label: string, view: AppView, icon: React.ElementType }[] = [
    { label: 'Today', view: 'today', icon: Calendar },
    { label: 'Projects', view: 'projects', icon: Folder },
    { label: 'All Tasks', view: 'all-tasks', icon: Layers },
    { label: 'Learning', view: 'learning', icon: GraduationCap },
    { label: 'Journal', view: 'journal', icon: BookOpen },
    { label: 'Notes', view: 'notes', icon: StickyNote },
];

export const Sidebar: React.FC = () => {
    const { view, navigate, recentFields, features } = useAppStore();

    // Get last 5 projects as well for the recent section
    const recentProjects = features.slice(0, 5);

    return (
        <aside className="w-[220px] h-full bg-sidebar flex flex-col border-r border-border-base">
            <div className="p-4 mb-4">
                <h1 className="text-xl font-bold text-text-base">MyTasks</h1>
            </div>

            <nav className="flex-1 px-2 space-y-1">
                <div className="mb-6">
                    <p className="px-3 text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">Menu</p>
                    {NAV_ITEMS.map(({ label, view: v, icon: Icon }) => (
                        <button
                            key={v}
                            onClick={() => navigate(v)}
                            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                                view === v
                                ? 'bg-accent-light text-accent font-medium'
                                : 'text-text-secondary hover:bg-border-light'
                            }`}
                        >
                            <Icon size={18} />
                            {label}
                        </button>
                    ))}
                </div>

                <div>
                    <p className="px-3 text-xs font-semibold text-text-muted uppercase tracking-wider mb-2">Recent</p>
                    <div className="space-y-1">
                        {recentFields.map(field => (
                            <button
                                key={field.id}
                                onClick={() => navigate('learning-field', field.id)}
                                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-text-secondary hover:bg-border-light transition-colors"
                            >
                                <GraduationCap size={16} className="text-text-muted" />
                                <span className="truncate">{field.name}</span>
                                <ChevronRight size={14} className="ml-auto opacity-50" />
                            </button>
                        ))}
                        {recentProjects.map(project => (
                            <button
                                key={project.id}
                                onClick={() => navigate('project-detail', project.id)}
                                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-text-secondary hover:bg-border-light transition-colors"
                            >
                                <Folder size={16} className="text-text-muted" />
                                <span className="truncate">{project.name}</span>
                                <ChevronRight size={14} className="ml-auto opacity-50" />
                            </button>
                        ))}
                        {recentFields.length === 0 && recentProjects.length === 0 && (
                            <p className="px-3 py-2 text-xs text-text-muted italic">No recent items</p>
                        )}
                    </div>
                </div>
            </nav>

            <div className="p-4 border-t border-border-base">
                <button
                    onClick={() => navigate('settings')}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                        view === 'settings'
                        ? 'bg-accent-light text-accent font-medium'
                        : 'text-text-secondary hover:bg-border-light'
                    }`}
                >
                    <Settings size={18} />
                    Settings
                </button>
            </div>
        </aside>
    );
};
