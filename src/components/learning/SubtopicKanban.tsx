import React, { useState, useEffect } from 'react';
import { LearningSubtopic, LearningStatus } from '../../types';
import { LearningStatusBadge } from './LearningStatusBadge';

const COLUMNS: { id: LearningStatus, label: string }[] = [
    { id: 'not_started', label: 'Not Started' },
    { id: 'in_progress', label: 'In Progress' },
    { id: 'on_hold', label: 'On Hold' },
    { id: 'completed', label: 'Completed' },
];

interface Props {
    topicId: string;
}

export const SubtopicKanban: React.FC<Props> = ({ topicId }) => {
    const [subtopics, setSubtopics] = useState<LearningSubtopic[]>([]);

    useEffect(() => {
        window.api.learning.subtopics.list(topicId).then(setSubtopics);
    }, [topicId]);

    return (
        <div className="flex gap-6 overflow-x-auto pb-6 h-full">
            {COLUMNS.map(col => (
                <div key={col.id} className="flex-shrink-0 w-72 flex flex-col">
                    <div className="flex items-center justify-between mb-3 px-2">
                        <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                            {col.label} ({subtopics.filter(t => t.status === col.id).length})
                        </span >
                    </div >
                    <div className="flex-1 bg-border-light/50 p-3 rounded-2xl min-h-[500px] space-y-3">
                        {subtopics.filter(t => t.status === col.id).map(sub => (
                            <div
                                key={sub.id}
                                className="card p-3 cursor-pointer hover:border-accent transition-colors group"
                                onClick={() => {
                                    // Navigation to subtopic drawer is handled by store
                                    window.api.learning.subtopics.get(sub.id).then(s => {
                                        // We'll implement the store action for this later
                                    })
                                }}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs font-medium truncate">{sub.name}</span >
                                    <LearningStatusBadge status={sub.status} size="sm" />
                                </div >
                                <div className="flex items-center justify-between text-[10px] text-text-muted">
                                    <span>{sub.start_date || 'No date'}</span >
                                    <span>{sub.end_date || 'No date'}</span >
                                </div >
                            </div >
                        ))}
                    </div >
                </div >
            ))}
        </div >
    );
};
