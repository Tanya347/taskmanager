import React from 'react';
import { Feature } from '../../types';
import { FeatureCard } from './FeatureCard';

interface Props {
    features: Feature[];
    onSelect: (id: string) => void;
    onEdit: (e: React.MouseEvent, id: string) => void;
    onDelete: (e: React.MouseEvent, id: string) => void;
}

export const FeatureGallery: React.FC<Props> = ({ features, onSelect, onEdit, onDelete }) => {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {features.map(feature => (
                <FeatureCard
                    key={feature.id}
                    feature={feature}
                    onClick={onSelect}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            ))}
        </div>
    );
};
