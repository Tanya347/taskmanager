import type { LearningStatus, Status } from "../../types"

const config: Record<LearningStatus, {label: string; className: string}> = {
    not_started: {label: 'Not Started', className: 'bg-backlog-bg text-backlog-fg border-backlog-border'},
    prioritized: {label: 'Prioritized', className: 'bg-accent-light text-accent border-accent/30'},
    in_progress: {label: 'In Progress', className: 'bg-inprogress-bg text-inprogress-fg border-inprogress-border'},
    on_hold: {label: 'On Hold', className: 'bg-testing-bg text-testing-fg border-testing-border'},
    completed: {label: 'Completed', className: 'bg-completed-bg text-completed-fg border-completed-border'},
}

export function LearningStatusBadge({status, size='md'}: { status: LearningStatus; size?: 'sm' | 'md'}) {
    const { label, className } = config[status] ?? config.not_started
    return (
        <span className={`tag border ${className} ${size === 'sm' ? 'text-xs px-1.5 py-px' : ''}`}>
            {label}
        </span>
    )
}