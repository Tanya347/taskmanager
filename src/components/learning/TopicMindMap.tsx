import React from 'react';

export const TopicMindMap: React.FC<{ topicId: string }> = ({ topicId }) => {
    return (
        <div className="flex items-center justify-center h-full text-text-muted italic">
            Mind map for topic {topicId} is not yet implemented.
        </div>
    );
};
