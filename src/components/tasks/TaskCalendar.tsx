import React from 'react';
import { Task } from '../../types';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from 'date-fns';
import { StatusBadge } from '../common/StatusBadge';

interface Props {
    tasks: Task[];
    onTaskClick: (id: string) => void;
}

export const TaskCalendar: React.FC<Props> = ({ tasks, onTaskClick }) => {
    const today = new Date();
    const monthStart = startOfMonth(today);
    const monthEnd = endOfMonth(today);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

    return (
        <div className="card p-6">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-text-base">{format(today, 'MMMM yyyy')}</h3>
            </div>
            <div className="grid grid-cols-7 gap-px bg-border-light border border-border-light rounded-xl overflow-hidden">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                    <div key={day} className="bg-canvas p-2 text-center text-[10px] font-semibold text-text-muted uppercase tracking-wider">
                        {day}
                    </div>
                ))}
                {days.map(day => {
                    const dayTasks = tasks.filter(t => t.due_date && isSameDay(new Date(t.due_date), day));
                    return (
                        <div key={day.toString()} className={`min-h-[100px] bg-surface p-2 transition-colors ${isSameDay(day, today) ? 'bg-accent-light/30' : ''}`}>
                            <div className="text-right text-xs font-medium text-text-muted mb-2">{format(day, 'd')}</div>
                            <div className="space-y-1">
                                {dayTasks.map(task => (
                                    <div
                                        key={task.id}
                                        onClick={() => onTaskClick(task.id)}
                                        className="px-2 py-1 bg-border-light rounded text-[10px] font-medium truncate cursor-pointer hover:bg-accent-light hover:text-accent transition-colors border-l-2 border-accent"
                                    >
                                        {task.name}
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
