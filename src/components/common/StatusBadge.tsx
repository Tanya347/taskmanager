import type { Status } from "../../types"

const config: Record<Status, {label: string; className: string}> = {
    backlog: {label: 'Backlog', className: 'bg-backlog-bg text-backlog-fg border-backlog-border'},
    prioritized: {label: 'Prioritized', className: 'bg-accent-light text-accent border-accent/30'},
    in_progress: {label: 'In Progress', className: 'bg-inprogress-bg text-inprogress-fg border-inprogress-border'},
    on_hold: {label: 'On Hold', className: 'bg-testing-bg text-testing-fg border-testing-border'},
    completed: {label: 'Completed', className: 'bg-completed-bg text-completed-fg border-completed-border'},
    cancelled: {label: 'Cancelled', className: 'bg-cancelled-bg text-cancelled-fg border-cancelled-border'}
}

interface Props {
    status: Status
    size?: 'sm' | 'md'
}

export function StatusBadge({status, size='md'}: Props) {
    const { label, className } = config[status] ?? config.backlog
    return (
        <span className={`tag border ${className} ${size === 'sm' ? 'text-xs px-1.5 py-px' : ''}`}>
            {label}
        </span>
    )
}