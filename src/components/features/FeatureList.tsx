import React from 'react';
import { Feature } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { PriorityBadge } from '../common/PriorityBadge';
import { Edit2, Trash2 } from 'lucide-react';

interface Props {
    features: Feature[];
    onSelect: (id: string) => void;
    onEdit: (e: React.MouseEvent, id: string) => void;
    onDelete: (e: React.MouseEvent, id: string) => void;
}

export const FeatureList: React.FC<Props> = ({ features, onSelect, onEdit, onDelete }) => {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
                <thead>
                    <tr className="text-text-muted font-semibold uppercase tracking-wider text-[10px]">
                        <th className="px-4 py-2">Project</th>
                        <th className="px-4 py-2">Status</th>
                        <th className="px-4 py-2">Priority</th>
                        <th className="px-4 py-2">Category</th>
                        <th className="px-4 py-2">Progress</th>
                        <th className="px-4 py-2">Due Date</th>
                        <th className="px-4 py-2"></th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border-light">
                    {features.map(feature => {
                        const progress = feature.task_count ? (feature.completed_task_count || 0) / feature.task_count * 100 : 0;
                        return (
                            <tr
                                key={feature.id}
                                className="hover:bg-border-light group cursor-pointer transition-colors"
                                onClick={() => onSelect(feature.id)}
                            >
                                <td className="px-4 py-3 font-medium text-text-base truncate max-w-xs">{feature.name}</td>
                                <td className="px-4 py-3"><StatusBadge status={feature.status} size="sm" /></td>
                                <td className="px-4 py-3"><PriorityBadge priority={feature.priority} showLabel={false} /></td>
                                <td className="px-4 py-3 text-text-secondary">{feature.category}</td>
                                <td className="px-4 py-3 w-32">
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1 h-1.5 bg-border-light rounded-full overflow-hidden">
                                            <div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }} />
                                        </div>
                                        <span className="text-[10px] text-text-muted">{feature.completed_task_count || 0}/{feature.task_count || 0}</span>
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-text-secondary">{feature.due_date || '-'}</td>
                                <td className="px-4 py-3 text-right">
                                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            onClick={(e) => { e.stopPropagation(); onEdit(e, feature.id); }}
                                            className="p-1 hover:bg-canvas rounded text-text-secondary hover:text-text-base transition-colors"
                                        >
                                            <Edit2 size={14} />
                                        </button>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); onDelete(e, feature.id); }}
                                            className="p-1 hover:bg-canvas rounded text-text-secondary hover:text-cancelled-fg transition-colors"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};
