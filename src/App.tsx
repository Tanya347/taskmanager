import { useEffect, Component, type ReactNode } from "react";
import { useStore } from './store'
import { Sidebar } from './components/layout/Sidebar'
import { TodayPage } from './pages/TodayPage'
// import { NotesPage } from './pages/NotesPage'
import { LearningPage } from './pages/LearningPage'
import { LearningFieldPage } from './pages/LearningFieldPage'
import { JournalPage } from './pages/JournalPage'
import { GoalsPage } from './pages/GoalsPage'
import { ProjectsPage } from './pages/ProjectsPage'
import { ProjectDetailPage } from './pages/ProjectDetailPage'
import { AllTasksPage } from './pages/AllTasksPage'
import { SettingsPage } from './pages/SettingsPage'
import { TaskDrawer } from './components/tasks/TaskDrawer'
import { SubtopicDrawer } from './components/learning/SubtopicDrawer'

class ErrorBoundary extends Component<
    { children: ReactNode},
    { error: Error | null}
> {
    state = {error: null}
    static getDerivedStateFromError(error: Error) {
        return { error }
    }
    render() {
        if(this.state.error) {
            return(
                <div style={{ padding: 32, fontFamily: 'monospace', background: '#fff1f1', height: '100vh', overflow: 'auto'}} >
                    <h2 style={{ color: '#c0392b', marginBottom: 12}}>Render error</h2>
                    <pre style={{whiteSpace: 'pre-wrap', fontSize: 13, color: '#333'}}>
                        {(this.state.error as Error).message}
                        {'\n\n'}
                        {(this.state.error as Error).stack}
                    </pre>
                </div>
            )
        }
        return this.props.children
    }
}

function AppInner() {
    const { dbConnected, dbChecked, view, drawerTaskId, checkDB } = useStore()

    useEffect(() => {
        checkDB()
    }, [])

    if(dbChecked && !dbConnected && view !== 'settings') {
        return <SettingsPage setupMode />
    }

    if(!dbChecked) {
        return (
            <div className="flex items-center justify-center h-screen bg-canvas">
                <div className="text-center">
                    <div className="w-10 h-10 rounded-2xl bg-accent mx-auto mb-3 flex items-center justify-center">
                        <span className="text-white text-lg font-bold">M</span>
                    </div>
                    <p className="text-text-muted text-sm">Starting MyTasks...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="flex h-screen bg-canvas overflow-hidden">
            {view !== 'settings' && <Sidebar />}

            <main className="flex-1 overflow-hidden relative flex flex-col">
                {view === 'today' && <TodayPage />}
                {view === 'learning' && <LearningPage />}
                {view === 'learning-field' && <LearningFieldPage />}
                {view === 'journal' && <JournalPage />}
                {view === 'goals' && <GoalsPage />}
                {/* {view === 'notes' && <NotesPage />} */}
                {view === 'projects' && <ProjectsPage />}
                {view === 'all-tasks' && <AllTasksPage />}
                {view === 'project-detail' && <ProjectDetailPage />}
                {view === 'settings' && <SettingsPage />}

            </main>

            {drawerTaskId && <TaskDrawer />}
        </div>
    )
}

export default function App() {
    return (
        <ErrorBoundary>
            <AppInner />
        </ErrorBoundary>
    )
}