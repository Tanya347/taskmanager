import React, { useState, useEffect } from 'react';
import { GraduationCap, Plus } from 'lucide-react';
import { useAppStore } from '../store';
import { FieldCard } from '../components/learning/FieldCard';
import { FieldModal } from '../components/learning/FieldModal';

export const LearningPage: React.FC = () => {
    const {
        recentFields,
        addRecentField,
        navigate
    } = useAppStore();
    const [fields, setFields] = useState<any[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        const load = async () => {
            const data = await window.api.learning.fields.list();
            setFields(data);
        };
        load();
    }, []);

    const handleSelect = (field: any) => {
        addRecentField(field.id, field.name);
        navigate('learning-field', field.id);
    };

    return (
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <header className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-learn-bg flex items-center justify-center text-learn-fg">
                        <GraduationCap size={24} />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-text-base">Learning</h1>
                        <p className="text-text-secondary text-sm mt-1">Curate your knowledge and track your study progress.</p>
                    </div>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="btn-primary flex items-center gap-2"
                >
                    <Plus size={16} />
                    New Field
                </button>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {fields.map(field => (
                    <FieldCard
                        key={field.id}
                        field={field}
                        onClick={() => handleSelect(field)}
                    />
                ))}
                {fields.length === 0 && (
                    <div className="col-span-full py-20 text-center space-y-3">
                        <div className="w-12 h-12 rounded-full bg-border-light flex items-center justify-center mx-auto text-text-muted">
                            <GraduationCap size={24} />
                        </div>
                        <p className="text-text-secondary text-sm">No learning fields yet. Start by creating your first one!</p>
                    </div>
                )}
            </div>

            <FieldModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
        </div>
    );
};
