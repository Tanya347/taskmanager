import React from 'react';
import { Feature } from '../../types';
import { format, isWithinInterval, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from 'date-fns';

interface Props {
    features: Feature[];
    onSelect: (id: string) => void;
}

export const FeatureTimeline: React.FC<Props> = ({ features, onSelect }) => {
    const today = new Date();
    const monthStart = startOfMonth(today);
    const monthEnd = endOfMonth(today);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

    return (
        <div className="card p-6 overflow-x-auto">
            <div className="min-w-max">
                <div className="flex mb-4">
                    <div className="w-48 flex-shrink-0" />
                    <div className="flex gap-1">
                        {days.map(day => (
                            <div key={day.toString()} className="w-8 text-center text-[10px] text-text-muted font-medium">
                                {format(day, 'd')}
                            </div>
                        ))}
                    </div>
                </div>
                <div className="space-y-4">
                    {features.map(feature => {
                        const start = feature.start_date ? new Date(feature.start_date) : null;
                        const end = feature.due_date ? new Date(feature.due_date) : null;

                        return (
                            <div key={feature.id} className="flex items-center gap-4 h-8">
                                <div
                                    className="w-48 text-sm font-medium truncate cursor-pointer hover:text-accent transition-colors"
                                    onClick={() => onSelect(feature.id)}
                                >
                                    {feature.name}
                                </div>
                                <div className="flex-1 relative h-6 bg-border-light/30 rounded-full overflow-hidden">
                                    {start && end && (
                                        <div
                                            className="absolute h-full rounded-full transition-all hover:opacity-80 cursor-pointer"
                                            style={{
                                                backgroundColor: feature.color || '#E2DDD5',
                                                left: `${((start.getTime() - monthStart.getTime()) / (monthEnd.getTime() - monthStart.getTime())) * 100}%`,
                                                width: `${((end.getTime() - start.getTime()) / (monthEnd.getTime() - monthStart.getTime())) * 100}%`
                                            }}
                                            onClick={() => onSelect(feature.id)}
                                        />
                                    )}
                                </div>
                                <div className="w-24 text-right text-[10px] text-text-muted">
                                    {feature.due_date || 'No date'}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};
