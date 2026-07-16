import React, { useState } from 'react';
import { ChevronDown, ChevronRight, GripVertical } from 'lucide-react';
import { LearningTopic } from '../../types';
import { LearningStatusBadge } from './LearningStatusBadge';

interface Props {
    topic: LearningTopic;
    isSelected: boolean;
    onClick: (id: string) => void;
}

export const TopicAccordian: React.FC<Props> = ({ topic, isSelected, onClick }) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className={`rounded-lg transition-colors ${isSelected ? 'bg-accent-light text-accent' : 'hover:bg-border-light text-text-secondary'}`}>
            <div
                className="flex items-center justify-between p-2 cursor-pointer"
                onClick={() => {
                    onClick(topic.id);
                    setIsOpen(!isOpen);
                }}
            >
                <div className="flex items-center gap-2 min-w-0">
                    {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    <span className="text-xs font-medium truncate">{topic.name}</span>
                </div >
                <div className="flex items-center gap-2">
                    <span className="text-[10px] text-text-muted">{topic.subtopic_count || 0}</span>
                    <LearningStatusBadge status={topic.status} size="sm" />
                </div >
            </div >

            {isOpen && (
                <div className="px-4 pb-2 pt-0 space-y-1">
                    <p className="text-[10px] text-text-muted italic">
                        {topic.description || 'No description.'}
                    </p>
                </div >
            )}
        </div >
    );
};
