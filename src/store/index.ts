import { create } from 'zustand';
import { Feature, Task, LearningSubtopic } from '../types';

export type AppView = 'today' | 'projects' | 'all-tasks' | 'project-detail' | 'learning' | 'learning-field' | 'journal' | 'notes' | 'settings';
export type AllTasksViewMode = 'kanban' | 'list' | 'calendar' | 'by-project' | 'flow';
export type ViewMode = 'gallery' | 'list' | 'kanban' | 'timeline';
export type TaskViewMode = 'kanban' | 'list' | 'calendar';

interface AppState {
    dbConnected: boolean;
    dbChecked: boolean;
    dbError: string | null;
    view: AppView;
    selectedProjectId: string | null;
    projectView: ViewMode;
    taskView: TaskViewMode;
    allTasksView: AllTasksViewMode;
    projectTypeFilter: string | null;
    drawerTaskId: string | null;
    drawerSubtopicId: string | null;
    features: Feature[];
    tasks: Task[];
    loadingFeatures: boolean;
    loadingTasks: boolean;
    studyingFeatures: boolean; // This looks like a typo in the spec "studyingFeatures, loadingTasks: boolean", likely meant loadingSubtopics?
    studyingSubtopics: LearningSubtopic[];
    recentFields: { id: string, name: string }[];

    // Actions
    navigate: (view: AppView, id?: string | null) => void;
    setProjectView: (view: ViewMode) => void;
    setTaskView: (view: TaskViewMode) => void;
    setAllTasksView: (view: AllTasksViewMode) => void;
    setProjectTypeFilter: (filter: string | null) => void;
    setDrawerTask: (id: string | null) => void;
    setDrawerSubtopic: (id: string | null) => void;
    setFeatures: (features: Feature[]) => void;
    setTasks: (tasks: Task[]) => void;
    setLoadingFeatures: (loading: boolean) => void;
    setLoadingTasks: (loading: boolean) => void;
    setStudyingSubtopics: (subtopics: LearningSubtopic[]) => void;
    addRecentField: (id: string, name: string) => void;
    setDbConnected: (connected: boolean, error?: string | null) => void;
    setDbChecked: (checked: boolean) => void;
    updateFeatureLocal: (id: string, data: Partial<Feature>) => void;
    patchTaskLocal: (id: string, data: Partial<Task>) => void;
    checkDB: () => Promise<void>;
    loadFeatures: () => Promise<void>;
    loadStudyingSubtopics: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
    dbConnected: false,
    dbChecked: false,
    dbError: null,
    view: 'today',
    selectedProjectId: null,
    projectView: 'gallery',
    taskView: 'kanban',
    allTasksView: 'kanban',
    projectTypeFilter: null,
    drawerTaskId: null,
    features: [],
    tasks: [],
    loadingFeatures: false,
    loadingTasks: false,
    studyingFeatures: false,
    studyingSubtopics: [],
    recentFields: [],

    navigate: (view, id = null) => {
        set({ view, selectedProjectId: id, drawerTaskId: null, drawerSubtopicId: null });
    },
    setProjectView: (projectView) => set({ projectView }),
    setTaskView: (taskView) => set({ taskView }),
    setAllTasksView: (allTasksView) => set({ allTasksView }),
    setProjectTypeFilter: (projectTypeFilter) => set({ projectTypeFilter }),
    setDrawerTask: (drawerTaskId) => set({ drawerTaskId }),
    setDrawerSubtopic: (drawerSubtopicId) => set({ drawerSubtopicId }),
    setFeatures: (features) => set({ features }),
    setTasks: (tasks) => set({ tasks }),
    setLoadingFeatures: (loadingFeatures) => set({ loadingFeatures }),
    setLoadingTasks: (loadingTasks) => set({ loadingTasks }),
    setStudyingSubtopics: (studyingSubtopics) => set({ studyingSubtopics }),
    addRecentField: (id, name) => {
        const { recentFields } = get();
        const filtered = recentFields.filter(f => f.id !== id);
        const newRecent = [{ id, name }, ...filtered].slice(0, 5);
        set({ recentFields: newRecent });
    },
    setDbConnected: (dbConnected, dbError = null) => set({ dbConnected, dbError }),
    setDbChecked: (dbChecked) => set({ dbChecked }),
    updateFeatureLocal: (id, data) => {
        const { features } = get();
        set({
            features: features.map(f => f.id === id ? { ...f, ...data } : f)
        });
    },
    patchTaskLocal: (id, data) => {
        const { tasks } = get();
        set({
            tasks: tasks.map(t => t.id === id ? { ...t, ...data } : t)
        });
    },
    checkDB: async () => {
        try {
            const { connected } = await window.api.config.get();
            set({ dbChecked: true, dbConnected: connected });
            if (connected) {
                get().loadFeatures();
                get().loadStudyingSubtopics();
            }
        } catch (e: any) {
            set({ dbChecked: true, dbConnected: false, dbError: e.message });
        }
    },
    loadFeatures: async () => {
        set({ loadingFeatures: true });
        try {
            const features = await window.api.features.list();
            set({ features, loadingFeatures: false });
        } catch (e) {
            set({ loadingFeatures: false });
        }
    },
    loadStudyingSubtopics: async () => {
        try {
            const subtopics = await window.api.learning.subtopics.inProgress();
            set({ studyingSubtopics: subtopics });
        } catch (e) {
            console.error('Failed to load studying subtopics', e);
        }
    }
}));
