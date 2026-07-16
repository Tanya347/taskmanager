import React, { useState, useEffect, useCallback } from 'react';
import {
    ReactFlow,
    useNodesParams,
    useEdgesParams,
    addEdge,
    Connection,
    Edge,
    Node,
    NodeProps,
    Background,
    Panel,
    useReactFlow
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useAppStore } from '../../store';
import { Task } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { PriorityBadge } from '../common/PriorityBadge';
import { StickyNote, Search, Plus, Trash2, RotateCcw } from 'lucide-react';

// -- CUSTOM NODES -------------------------------------------------

function TaskNode({ data }: NodeProps) {
    return (
        <div
            className="card p-3 w-64 shadow-card group cursor-pointer"
            onClick={() => data.onSelect(data.id)}
        >
            <div className="flex items-center justify-between mb-2">
                <div className="flex gap-1">
                    <StatusBadge status={data.status} size="sm" />
                    <PriorityBadge priority={data.priority} showLabel={false} />
                </div>
            </div>
            <p className="text-sm font-medium text-text-base truncate">{data.name}</p>
        </div>
    );
}

function NoteNode({ data }: NodeProps) {
    return (
        <div className="bg-yellow-100 p-3 w-48 shadow-sm border border-yellow-200 rounded-sm rotate-1">
            <textarea
                className="w-full bg-transparent outline-none text-xs resize-none font-sans"
                value={data.content}
                onChange={(e) => data.onUpdate(data.id, e.target.value)}
                rows={4}
            />
        </div>
    );
}

const nodeTypes = {
    task: TaskNode,
    note: NoteNode,
};

// -- MAIN COMPONENT -------------------------------------------------

export const TaskFlowChart: React.FC = () => {
    const { tasks, setDrawerTask } = useAppStore();
    const [nodes, setNodes] = useState<Node[]>([]);
    const { screenToFlowPosition } = useReactFlow();

    useEffect(() => {
        const load = async () => {
            const data = await window.api.flowcharts.canvas.get('all-tasks');
            if (data) {
                setNodes(data.nodes);
            }
        };
        load();
    }, []);

    const save = useCallback(async (nodes: Node[], edges: Edge[]) => {
        await window.api.flowcharts.canvas.save('all-tasks', nodes, edges);
    }, []);

    const onNodesChange = useCallback((changes: any) => {
        setNodes((nds) => {
            const next = nds.slice(); // This is a simplified version of the applyNodeChanges helper
            // For now we'll just update state and save
            return next;
        });
    }, [save]);

    const onConnect = useCallback((params: Connection) => {
        setEdges((eds) => addEdge(params, eds));
    }, []);

    const onDrop = useCallback((event: React.DragEvent) => {
        event.preventDefault();
        const data = event.dataTransfer.getData('application/reactflow');
        if (!data) return;

        const task = JSON.parse(data);
        const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });

        const newNode: Node = {
            id: task.id,
            type: 'task',
            position,
            data: {
                id: task.id,
                name: task.name,
                status: task.status,
                priority: task.priority,
                onSelect: setDrawerTask
            }
        };

        setNodes(prev => [...prev, newNode]);
    }, [screenToFlowPosition, setDrawerTask]);

    const addNote = () => {
        const newNode: Node = {
            id: `note-${Date.now()}`,
            type: 'note',
            position: { x: 0, y: 0 },
            data: {
                id: `note-${Date.now()}`,
                content: '',
                onUpdate: (id: string, content: string) => {
                    // Update logic here
                }
            }
        };
        setNodes(prev => [...prev, newNode]);
    };

    return (
        <div className="h-full w-full bg-canvas relative overflow-hidden rounded-2xl border border-border-light">
            <ReactFlow
                nodes={nodes}
                edges={[]}
                onConnect={onConnect}
                nodeTypes={nodeTypes}
                onDrop={onDrop}
                onDragOver={(e) => e.preventDefault()}
            >
                <Background />
                <Panel position="top-right" className="flex gap-2">
                    <button
                        onClick={addNote}
                        className="btn-primary flex items-center gap-2"
                    >
                        <StickyNote size={14} />
                        Add Note
                    </button>
                    <button
                        onClick={() => setNodes([])}
                        className="px-3 py-1.5 rounded-lg border border-border-base text-xs text-text-secondary hover:bg-border-light"
                    >
                        Clear Canvas
                    </button>
                </Panel>

                {/* Task List Sidebar for Dragging */}
                <div className="absolute left-4 top-4 bottom-4 w-64 bg-surface border border-border-light rounded-xl shadow-card p-4 flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xs font-bold text-text-base uppercase tracking-wider">Tasks</h3>
                        <div className="relative flex-1 ml-2">
                            <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-text-muted" />
                            <input
                                className="input-base pl-7 text-xs"
                                placeholder="Search tasks..."
                            />
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto space-y-2">
                        {tasks.map(task => (
                            <div
                                key={task.id}
                                draggable
                                onDragStart={(e) => {
                                    e.dataTransfer.setData('application/reactflow', JSON.stringify(task));
                                }}
                                className="p-2 rounded-lg bg-border-light hover:bg-accent-light cursor-grab active:cursor-grabbing transition-colors flex items-center justify-between group"
                            >
                                <span className="text-xs font-medium truncate">{task.name}</span>
                                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Plus size={12} className="text-accent" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </ReactFlow>
        </div>
    );
};
