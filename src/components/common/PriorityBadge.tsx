import type {Priority} from '../../types'

const config: Record<Priority, { label: string, dot: string; className: string}> = {
    low: { label: 'Low', dot: 'bg-prio-low-fg', className: 'text-prio-low-fg'},
    medium: { label: 'Medium', dot: 'bg-prio-med-fg', className: 'text-prio-med-fg'},
    high: {label: 'High', dot: 'bg-prio-high-fg', className: 'text-prio-high-fg'},
    urgent: { label: 'Urgent', dot: 'bg-prio-urgent-fg', className: 'text-prio-urgent-fg'}
}

interface Props {
    priority: Priority
    showLabel?: boolean
}

export function PriorityBadge({ priority, showLabel = true}: Props) {
    const {label, dot, className} = config[priority] ?? config.medium
    return (
        <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${className}`}>
             <span className={`w-1.5 h-1.5 rounded-full ${dot}`}/>
             { showLabel && label}
        </span>
    )
}