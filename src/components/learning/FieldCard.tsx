import React from 'react';
import { GraduationCap, ChevronRight } from 'lucide-react';
import { LearningField } from '../../types';

interface Props {
    field: LearningField;
    onClick: (id: string) => void;
}

export const FieldCard: React.FC<Props> = ({ field, onClick }) => {
    const progress = field.subtopic_count
        ? (field.completed_subtopic_count || 0) / field.subtopic_count * 100
        : 0;

    return (
        <div
            className="card p-4 cursor-pointer hover:border-accent transition-all group"
            onClick={() => onClick(field.id)}
        >
            <div className="flex items-start justify-between mb-4">
                <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-soft"
                    style={{ backgroundColor: field.color || '#7868EE' }}
                >
                    <GraduationCap size={20} />
                </div >
                <ChevronRight size={16} className="text-text-muted group-hover:text-accent transition-colors" />
            </div >

            <div className="space-y-1 mb-4">
                <h3 className="text-sm font-bold text-text-base truncate">{field.name}</h3>
                <p className="text-xs text-text-secondary line-clamp-2 min-h-[2.5rem]">
                    {field.description || 'No description provided.'}
                </p>
            </div >

            <div className="flex items-center gap-3 mb-4">
                <div className="flex items-center gap-1 text-[10px] font-medium text-text-muted">
                    <span className="bg-border-light px-1.5 py-0.5 rounded-md">
                        {field.topic_count || 0} Topics
                    </span >
                </div >
                {field.in_progress_count ? (
                    <div className="flex items-center gap-1 text-[10px] font-medium text-inprogress-fg bg-inprogress-bg px-1.5 py-0.5 rounded-md">
                        {field.in_progress_count} Studying
                    </div >
                ) : null}
            </div >

            <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-text-muted">
                    <span>Progress</span>
                    <span>{Math.round(progress)}%</span>
                </div >
                <div className="h-1 bg-border-light rounded-full overflow-hidden">
                    <div
                        className="h-full bg-accent transition-all duration-500"
                        style={{ width: `${progress}%` }}
                    />
                </div >
            </div >
        </div >
    );
};
