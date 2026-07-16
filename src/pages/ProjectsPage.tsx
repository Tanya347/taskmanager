import React, { useState, useEffect } from 'react';
import { Plus, Filter, List, LayoutGrid, Calendar as CalIcon, Kanban } from 'lucide-react';
import { useAppStore } from '../store';
import { FeatureGallery } from '../components/features/FeatureGallery';
import { FeatureList } from '../components/features/FeatureList';
import { FeatureKanbanBoard } from '../components/features/FeatureKanbanBoard';
import { FeatureTimeline } from '../components/features/FeatureTimeline';
import { FeatureModal } from '../components/features/FeatureModal';

export const ProjectsPage: React.FC = () => {
    const {
        features,
        setFeatures,
        navigate,
        projectView,
        setProjectView,
        projectTypeFilter,
        setProjectTypeFilter
    } = useAppStore();
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        const load = async () => {
            const data = await window.api.features.list();
            setFeatures(data);
        };
        load();

        window.addEventListener('features-updated', async () => {
            const data = await window.api.features.list();
            setFeatures(data);
        });

        return () => window.removeEventListener('features-updated', async () => {});
    }, [setFeatures]);

    const filteredFeatures = features.filter(f =>
        !projectTypeFilter || f.category === projectTypeFilter
    );

    const handleSelect = (id: string) => {
        navigate('project-detail', id);
    };

    const handleEdit = async (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        setIsModalOpen(true);
        // In a real implementation, the modal would be passed the feature to edit
    };

    const handleDelete = async (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        if (confirm('Are you sure you want to delete this project?')) {
            await window.api.features.delete(id);
            const data = await window.api.features.list();
            setFeatures(data);
        }
    };

    return (
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <header className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-text-base">Projects</h1>
                    <p className="text-text-secondary text-sm mt-1">
                        Manage your high-level goals and initiatives.
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex bg-border-light p-1 rounded-lg">
                        <button
                            onClick={() => setProjectView('gallery')}
                            className={`p-1.5 rounded-md transition-colors ${projectView === 'gallery' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary hover:text-text-base'}`}
                        >
                            <LayoutGrid size={16} />
                        </button>
                        <button
                            onClick={() => setProjectView('list')}
                            className={`p-1.5 rounded-md transition-colors ${projectView === 'list' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary hover:text-text-base'}`}
                        >
                            <List size={16} />
                        </button>
                        <button
                            onClick={() => setProjectView('timeline')}
                            className={`p-1.5 rounded-md transition-colors ${projectView === 'timeline' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary hover:text-text-base'}`}
                        >
                            <CalIcon size={16} />
                        </button>
                        <button
                            onClick={() => setProjectView('kanban')}
                            className={`p-1.5 rounded-md transition-colors ${projectView === 'kanban' ? 'bg-surface text-accent shadow-soft' : 'text-text-secondary hover:text-text-base'}`}
                        >
                            <Kanban size={16} />
                        </button>
                    </div>
                    <div className="relative group">
                        <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border-base text-sm text-text-secondary hover:bg-border-light transition-colors">
                            <Filter size={14} />
                            Filter
                        </button>
                        <div className="absolute right-0 top-full mt-1 w-40 bg-surface border border-border-light rounded-xl shadow-card p-2 opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all z-10">
                            {['learning', 'side_project', 'other', 'chore'].map(cat => (
                                <button
                                    key={cat}
                                    onClick={() => setProjectTypeFilter(cat)}
                                    className={`w-full text-left px-2 py-1.5 rounded-md text-xs ${projectTypeFilter === cat ? 'bg-accent-light text-accent font-medium' : 'text-text-secondary hover:bg-border-light'}`}
                                >
                                    {cat.replace('_', ' ')}
                                </button>
                            ))}
                            <button
                                onClick={() => setProjectTypeFilter(null)}
                                className="w-full text-left px-2 py-1.5 rounded-md text-xs text-text-muted hover:bg-border-light"
                            >
                                All Categories
                            </button>
                        </div>
                    </div>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="btn-primary flex items-center gap-2"
                    >
                        <Plus size={16} />
                        New Project
                    </button>
                </div>
            </header>

            <div className="transition-all">
                {projectView === 'gallery' && (
                    <FeatureGallery
                        features={filteredFeatures}
                        onSelect={handleSelect}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                    />
                )}
                {projectView === 'list' && (
                    <FeatureList
                        features={filteredFeatures}
                        onSelect={handleSelect}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                    />
                )}
                {projectView === 'kanban' && (
                    <FeatureKanbanBoard
                        features={filteredFeatures}
                        onSelect={handleSelect}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                    />
                )}
                {projectView === 'timeline' && (
                    <FeatureTimeline
                        features={filteredFeatures}
                        onSelect={handleSelect}
                    />
                )}
            </div>

            <FeatureModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
        </div>
    );
};
