import React, { useState, useEffect } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isWithinInterval, startOfWeek, endOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { LearningSubtopic } from '../../types';
import { LearningStatusBadge } from './LearningStatusBadge';

interface Props {
    topicId: string;
}

export const SubtopicCalendar: React.FC<Props> = ({ topicId }) => {
    const [subtopics, setSubtopics] = useState<LearningSubtopic[]>([]);
    const [currentMonth, setCurrentMonth] = useState(new Date());

    useEffect(() => {
        window.api.learning.subtopics.list(topicId).then(setSubtopics);
    }, [topicId]);

    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const days = eachDayOfInterval({
        start: startOfWeek(monthStart),
        end: endOfWeek(monthEnd)
    });

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-text-base">{format(currentMonth, 'MMMM yyyy')}</h3>
                <div className="flex gap-2">
                    <button
                        onClick={() => setCurrentMonth(new Date(new Date(currentMonth).setMonth(currentMonth.getMonth() - 1)))}
                        className="p-1 hover:bg-border-light rounded-md transition-colors"
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <button
                        onClick={() => setCurrentMonth(new Date(new Date(currentMonth).setMonth(currentMonth.getMonth() + 1)))}
                        className="p-1 hover:bg-border-light rounded-md transition-colors"
                    >
                        <ChevronRight size={16} />
                    </button>
                </div >
            </div >

            <div className="grid grid-cols-7 gap-px bg-border-base border border-border-base rounded-xl overflow-hidden">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                    <div key={day} className="bg-sidebar/50 p-2 text-center text-[10px] font-bold text-text-muted uppercase">
                        {day}
                    </div >
                ))}
                {days.map(day => (
                    <div key={day.toISOString()} className="bg-surface h-24 p-1 relative overflow-hidden">
                        <span className="text-[10px] text-text-muted">{format(day, 'd')}</span>
                        <div className="mt-1 space-y-1">
                            {subtopics.filter(sub =>
                                sub.start_date && sub.end_date &&
                                isWithinInterval(day, { start: new Date(sub.start_date), end: new Date(sub.end_date) })
                            ).map(sub => (
                                <div
                                    key={sub.id}
                                    className="text-[9px] px-1 py-0.5 rounded bg-accent-light text-accent truncate cursor-pointer hover:bg-accent hover:text-white transition-colors"
                                    onClick={() => {
                                        // Navigation to drawer
                                    }}
                                >
                                    {sub.name}
                                </div >
                            ))}
                        </div >
                    </div >
                ))}
            </div >
        </div >
    );
};
