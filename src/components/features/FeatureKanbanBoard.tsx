import React, { useState } from 'react';
import { Feature } from '../../types';
import { FeatureCard } from './FeatureCard';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent
} from '@dnd-kit/core';
import {
    SortableContext,
    verticalListSortingStrategy,
    useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const STATUS_GROUPS = [
    { id: 'backlog', label: 'Backlog' },
    { id: 'in_progress', label: 'In Progress' },
    { id: 'completed', label: 'Completed' },
    { id: 'cancelled', label: 'Cancelled' },
];

interface SortableFeature {
    feature: Feature;
    group: string;
}

function SortableFeatureCard({ feature, onSelect, onEdit, onDelete }: any) {
    const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: feature.id });
    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Transform.toString(transform), transition }}
            {...attributes}
            {...listeners}
            className="mb-3 cursor-grab active:cursor-grabbing"
        >
            <FeatureCard feature={feature} onClick={onSelect} onEdit={onEdit} onDelete={onDelete} />
        </div>
    );
}

export const FeatureKanbanBoard: React.FC<{
    features: Feature[];
    onSelect: (id: string) => void;
    onEdit: (e: React.MouseEvent, id: string) => void;
    onDelete: (e: React.MouseEvent, id: string) => void;
}> = ({ features, onSelect, onEdit, onDelete }) => {
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor)
    );

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        if (!over) return;

        const taskId = active.id as string;
        const targetId = over.id as string;

        if (STATUS_GROUPS.some(g => g.id === targetId)) {
            await window.api.features.update(taskId, { status: targetId as any });
            // This should trigger a refresh in the parent page
            window.dispatchEvent(new Event('features-updated'));
        }
    };

    return (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <div className="flex gap-6 overflow-x-auto pb-6 h-full">
                {STATUS_GROUPS.map(group => (
                    <div key={group.id} className="flex-shrink-0 w-80 flex flex-col">
                        <div className="flex items-center justify-between mb-3 px-2">
                            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                                {group.label} ({features.filter(f => f.status === group.id).length})
                            </span>
                        </div>
                        <div
                            className="flex-1 bg-border-light/50 p-3 rounded-2xl min-h-[500px]"
                            id={group.id}
                        >
                            <SortableContext items={features.filter(f => f.status === group.id).map(f => f.id)} strategy={verticalListSortingStrategy}>
                                {features.filter(f => f.status === group.id).map(feature => (
                                    <SortableFeatureCard
                                        key={feature.id}
                                        feature={feature}
                                        onSelect={onSelect}
                                        onEdit={onEdit}
                                        onDelete={onDelete}
                                    />
                                ))}
                            </SortableContext>
                        </div>
                    </div>
                ))}
            </div>
        </DndContext>
    );
};
