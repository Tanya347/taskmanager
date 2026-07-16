import React from 'react';
import { Feature } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { PriorityBadge } from '../common/PriorityBadge';
import { Edit2, Trash2 } from 'lucide-react';

interface Props {
    feature: Feature;
    onClick: (id: string) => void;
    onEdit: (e: React.MouseEvent, id: string) => void;
    onDelete: (e: React.MouseEvent, id: string) => void;
}

export const FeatureCard: React.FC<Props> = ({ feature, onClick, onEdit, onDelete }) => {
    const progress = feature.task_count ? (feature.completed_task_count || 0) / feature.task_count * 100 : 0;

    return (
        <div
            className="card p-4 cursor-pointer hover:border-accent transition-all group relative"
            onClick={() => onClick(feature.id)}
        >
            <div className="flex items-start justify-between mb-3">
                <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: feature.color || '#E2DDD5' }}
                />
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                        onClick={(e) => onEdit(e, feature.id)}
                        className="p-1 hover:bg-border-light rounded text-text-secondary hover:text-text-base transition-colors"
                    >
                        <Edit2 size={14} />
                    </button>
                    <button
                        onClick={(e) => onDelete(e, feature.id)}
                        className="p-1 hover:bg-border-light rounded text-text-secondary hover:text-cancelled-fg transition-colors"
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
            </div>

            <h3 className="font-medium text-text-base mb-3 truncate">{feature.name}</h3>

            <div className="flex flex-wrap gap-2 mb-4">
                <StatusBadge status={feature.status} size="sm" />
                <PriorityBadge priority={feature.priority} showLabel={false} />
            </div>

            <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-text-muted">
                    <span>Progress</span>
                    <span>{feature.completed_task_count || 0}/{feature.task_count || 0}</span>
                </div>
                <div className="w-full h-1.5 bg-border-light rounded-full overflow-hidden">
                    <div
                        className="h-full bg-accent transition-all duration-500"
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </div>

            <div className="mt-4 pt-3 border-t border-border-light flex items-center justify-between text-[10px] text-text-muted uppercase font-semibold tracking-wider">
                <span className="truncate">{feature.category}</span>
                {feature.due_date && <span>{feature.due_date}</span>}
            </div>
        </div>
    );
};
