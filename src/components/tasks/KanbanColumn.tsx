import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import type { Task, Status} from '../../types'
import { KanbanCard } from './KanbanCard'

const columnConfig: Record<Status, {label: string; className: string, headerClass: string}> = {
    backlog: {label: 'Backlog', className: 'bg-backlog-bg/40', headerClass: 'bg-backlog-bg text-backlog-fg border-backlog-border'},
    prioritized: {label: 'Prioritized', className: 'bg-accent-light/40', headerClass: 'bg-accent-light text-accent border-accent/30'},
    in_progress: {label: 'In Progress', className: 'bg-inprogress-bg/40', headerClass: 'bg-inprogress-bg text-inprogress-fg border-inprogress-border'},
    on_hold: {label: 'On Hold', className: 'bg-onhold-bg/40', headerClass: 'bg-testing-bg text-testing-fg border-testing-border'},
    completed: {label: 'Completed', className: 'bg-completed-bg/40', headerClass: 'bg-completed-bg text-completed-fg border-completed-border'},
    cancelled: {label: 'Cancelled', className: 'bg-cancelled-bg/40', headerClass: 'bg-cancelled-bg text-cancelled-fg border-cancelled-border'}
}

interface Props {
    status: Status
    tasks: Task[]
    onAddTask: (status: Status) => void
    getProjectName?: (featureId? :string) => string | undefined
}

export function KanbanColumn({status, tasks, onAddTask, getProjectName}: Props) {
    const { setNodeRef, isOver } = useDroppable({id: status, data: {status}})
    const config = columnConfig[status]

    return (
        <div ref={setNodeRef} className={`flex flex-col rounded-2xl ${config.className} min-w-[240px] max-w-[280px] w-64 flex-shrink-0 transition-all ${isOver ? 'ring-2 ring-accent' : ''}`}>
            {/* Column Header */}
            <div className={`flex items-center justify-between px-3 py-2.5 rounded-t-2xl border-b ${config.headerClass}`}>
                <div className="flex items-center gap-2">
                    <span className={`font-medium text-sm ${config.className.split(' ')[0]}`}>{config.label}</span>
                    <span className={`text-xs px-1.5 py-px rounded-full bg-white/60 ${config.headerClass.split(' ')[0]}`}>{tasks.length}</span>
                </div>
                <button
                    className={`p-0.5 rounded hover:bg-white/40 transition-colors ${config.className.split(' ')[0]}`}
                    onClick={() => onAddTask(status)}
                >
                    <Plus className="w-3.5 h-3.5" />
                </button>
            </div>

            {/* Task Cards */}
            <div
                className="flex-1 p-2 space-y-2 min-h-[120px] overflow-y-auto"
            >
                <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                    {tasks.map(task => (
                        <KanbanCard
                            key={task.id}
                            task={task}
                            projectName={getProjectName ? getProjectName(task.feature_id) : undefined}
                        />
                    ))}
                </SortableContext>
                {tasks.length === 0 && (
                    <div 
                        className="flex items-center justify-center h-16 text-xs text-text-muted rounded-xl border-2 border-dashed border-white/40 cursor-pointer hover:border-accent/30 transition-colors"
                        onClick={() => onAddTask(status)}
                    >
                        Drop here or <span className="text-accent ml-1">add task</span>
                    </div>
                )}
            </div>
        </div>
    )
}

