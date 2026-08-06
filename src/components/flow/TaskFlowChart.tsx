import '@xyflow/react/dist/style.css'

import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type Node,
  type Edge,
  type Connection,
  type NodeProps,
  Position,
  Handle,
  MarkerType,
  BackgroundVariant,
} from '@xyflow/react'

import { useCallback, useEffect, useRef, useState } from 'react'
import { X, StickyNote, Trash2, Search } from 'lucide-react'
import type { Task } from '../../types'
import { StatusBadge } from '../common/StatusBadge'
import { PriorityBadge } from '../common/PriorityBadge'
import { useStore } from '../../store'

// ─────────────────────────────────────────────
// Node data types
// ─────────────────────────────────────────────

type TaskNodeData = {
  taskId: string
  name: string
  status: Task['status']
  priority: Task['priority']
  type: string
}

type NoteNodeData = {
  text: string
}

// ─────────────────────────────────────────────
// Task Node
// ─────────────────────────────────────────────

function TaskNode({ id, data, selected }: NodeProps) {
  const { deleteElements } = useReactFlow()
  const d = data as TaskNodeData
  const { openDrawer } = useStore()

  return (
    <div
      className={`bg-surface rounded-xl shadow-card border transition-all w-48 ${
        selected
          ? 'border-accent ring-2 ring-accent/25'
          : 'border-border-light hover:border-border-base'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-3 !h-3 !bg-accent !border-2 !border-surface"
      />

      {/* Header */}
      <div className="flex items-center justify-between px-3 pt-2.5 pb-1">
        <span className="text-xs font-medium text-text-muted truncate">
          {d.type}
        </span>

        <button
          className="text-text-muted hover:text-cancelled-fg transition-colors ml-1 flex-shrink-0"
          onClick={(e) => {
            e.stopPropagation()
            deleteElements({ nodes: [{ id }] })
          }}
          title="Remove from canvas"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      {/* Name */}
      <div
        className="px-3 pb-1 cursor-pointer"
        onClick={() => openDrawer(d.taskId)}
      >
        <p className="text-sm font-medium text-text-base leading-snug line-clamp-2">
          {d.name}
        </p>
      </div>

      {/* Status + Priority */}
      <div className="flex items-center gap-1.5 px-3 pb-2.5">
        <StatusBadge status={d.status} size="sm" />
        <PriorityBadge priority={d.priority} showLabel={false} />
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!w-3 !h-3 !bg-accent !border-2 !border-surface"
      />

      <Handle
        type="source"
        id="bottom"
        position={Position.Bottom}
        className="!w-3 !h-3 !bg-accent !border-2 !border-surface"
      />

      <Handle
        type="target"
        id="top"
        position={Position.Top}
        className="!w-3 !h-3 !bg-accent !border-2 !border-surface"
      />
    </div>
  )
}

// ─────────────────────────────────────────────
// Note Node
// ─────────────────────────────────────────────

function NoteNode({ id, data, selected }: NodeProps) {
  const { updateNodeData, deleteElements } = useReactFlow()
  const d = data as NoteNodeData

  const [text, setText] = useState(d.text)

  return (
    <div
      className={`bg-learn-bg rounded-xl border transition-all w-44 ${
        selected
          ? 'border-learn-fg/60 ring-2 ring-learn-fg/20'
          : 'border-learn-fg/30'
      }`}
      style={{
        boxShadow: '2px 4px 12px rgba(0,0,0,0.08)',
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2.5 !h-2.5 !bg-learn-fg !border-surface"
      />

      <Handle
        type="source"
        position={Position.Right}
        className="!w-2.5 !h-2.5 !bg-learn-fg !border-surface"
      />

      {/* Header */}
      <div className="flex items-center justify-between px-2.5 pt-2 pb-1">
        <div className="flex items-center gap-1 text-learn-fg">
          <StickyNote className="w-3 h-3" />
          <span className="text-xs font-medium">Note</span>
        </div>

        <button
          className="text-learn-fg/60 hover:text-cancelled-fg transition-colors"
          onClick={() => deleteElements({ nodes: [{ id }] })}
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      {/* Editable text */}
      <textarea
        className="w-full px-2.5 pb-2.5 bg-transparent text-xs text-learn-fg resize-none outline-none placeholder:text-learn-fg/40 leading-relaxed"
        placeholder="Type a note..."
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => updateNodeData(id, { text })}
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  )
}

// ─────────────────────────────────────────────
// Node type registry
// ─────────────────────────────────────────────

const nodeTypes = {
  taskNode: TaskNode,
  noteNode: NoteNode,
}

const defaultEdgeOptions = {
  type: 'smoothstep',
  animated: true,
  markerEnd: {
    type: MarkerType.ArrowClosed,
    color: '#7B68EE',
  },
  style: {
    stroke: '#7B68EE',
    strokeWidth: 2,
  },
}

// ─────────────────────────────────────────────
// Inner canvas (needs ReactFlowProvider context)
// ─────────────────────────────────────────────

interface InnerProps {
  tasks: Task[]
  canvasKey: string
}

function FlowCanvas({ tasks, canvasKey }: InnerProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const { screenToFlowPosition } = useReactFlow()

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const loaded = useRef(false)

  const [search, setSearch] = useState('')

  // Load saved flowchart for this canvas
  useEffect(() => {
    loaded.current = false

    window.api.flowcharts.canvas.get(canvasKey).then(data => {
      if (data) {
        setNodes((data.nodes as Node[]) ?? [])
        setEdges((data.edges as Edge[]) ?? [])
      } else {
        setNodes([])
        setEdges([])
      }

      loaded.current = true
    })
  }, [canvasKey])

  // Auto-save debounced (skip before first load)
  const triggerSave = useCallback((ns: Node[], es: Edge[]) => {
    if (!loaded.current) return

    if (saveTimer.current) {
      clearTimeout(saveTimer.current)
    }

    saveTimer.current = setTimeout(() => {
      const cleanNodes = ns.map(n => ({
        ...n,
        data: Object.fromEntries(
          Object.entries(n.data as Record<string, unknown>).filter(
            ([k]) => k !== 'onChange'
          )
        ),
      }))

      window.api.flowcharts.canvas.save(canvasKey, cleanNodes, es)
    }, 800)
  }, [canvasKey])

  const handleNodesChange = useCallback(
    (changes: Parameters<typeof onNodesChange>[0]) => {
      onNodesChange(changes)

      setNodes(nds => {
        triggerSave(nds, edges)
        return nds
      })
    },
    [onNodesChange, edges, triggerSave]
  )

  const handleEdgesChange = useCallback(
    (changes: Parameters<typeof onEdgesChange>[0]) => {
      onEdgesChange(changes)

      setEdges(eds => {
        triggerSave(nodes, eds)
        return eds
      })
    },
    [onEdgesChange, nodes, triggerSave]
  )

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges(eds => {
        const updated = addEdge(
          {
            ...connection,
            ...defaultEdgeOptions,
          },
          eds
        )

        triggerSave(nodes, updated)

        return updated
      })
    },
    [nodes, setEdges, triggerSave]
  )

  // Drag from sidebar onto canvas
  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()

    const raw = e.dataTransfer.getData('application/mytasks-task')
    if (!raw) return

    const task: Task = JSON.parse(raw)

    const position = screenToFlowPosition({
      x: e.clientX,
      y: e.clientY,
    })

    const newNode: Node = {
      id: `task-${task.id}`,
      type: 'taskNode',
      position,
      data: {
        taskId: task.id,
        name: task.name,
        status: task.status,
        priority: task.priority,
        type: task.type,
      },
    }

    setNodes(nds => {
      const updated = [...nds, newNode]

      triggerSave(updated, edges)

      return updated
    })
  }, [
    screenToFlowPosition,
    edges,
    triggerSave,
  ])

  const addNote = useCallback(() => {
    const id = `note-${Date.now()}`
    const newNode: Node = {
      id,
      type: 'noteNode',
      position: {x: 120 + Math.random() * 200, y:120 + Math.random() * 200},
      data: {text: ''}
    }
    setNodes(nds => {
      const updated = [...nds, newNode]
      triggerSave(updated, edges)
      return updated
    })
  }, [setNodes, edges, triggerSave])

  const clearCanvas = useCallback(() => {
    setNodes([])
    setEdges([])
    window.api.flowcharts.canvas.save(canvasKey, [], [])
  }, [setNodes, setEdges, canvasKey])

  const canvasTaskIds = new Set(
    nodes.filter(n => n.type === 'taskNode').map(n => (n.data as TaskNodeData).taskId)
  )

  const filteredTasks = search.trim() ? tasks.filter(t => t.name.toLocaleLowerCase().includes(search.toLowerCase())) : tasks

  return(
    <div className="flex h-full overflow-hidden">
      <div className="flex-1 relative" onDrop={onDrop} onDragOver={onDragOver}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          defaultEdgeOptions={defaultEdgeOptions}
          onNodesChange={handleNodesChange}
          onEdgesChange={handleEdgesChange}
          onConnect={onConnect}
          fitView
          fitViewOptions={{ padding: 0.2, maxZoom: 1}}
          deleteKeyCode="Delete"
          className='bg-canvas'
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#E2DDD5" />
          <Controls className="[&_button]:bg-surface [&_button]:border-border-light [&_button]:text-text-secondary" />
          <MiniMap 
            nodeColor={n => n.type === 'noteNode' ? '#FAF0D8' : 'D8EAFA'}
            maskColor="rgba(248,245, 239, 0.6)"
            className='!bg-surface !border !border-border-light !rounded-xl'
          />
        </ReactFlow>

        {/* Empty state */}
        {nodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <p className="text-text-muted text-sm font-medium">
                Drag tasks from the panel
              </p>
              <p className="text-text-muted text-xs mt-1">
                Connect them to map your workflow
              </p>
            </div>
          </div>
        )}

      </div>


      {/* Right sidebar */}
      <div className="w-56 flex-shrink-0 border-l border-border-light bg-surface flex flex-col">

        <div className="px-3 py-2.5 border-b border-border-light">
          <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide">
            Tasks
          </p>
          <p className="text-xs text-text-muted mt-0.5">
            Drag to canvas
          </p>
        </div>

        {/* Search */}
        <div className="px-2 py-1.5 border-b border-border-light">
          <div className="flex items-center gap-1.5 px-2 py-1 bg-canvas rounded-lg border border-border-light">
            <Search className="w-3 h-3 text-text-muted flex-shrink-0" />
            <input
              className="text-xs bg-transparent outline-none flex-1 text-text-base placeholder:text-text-muted"
              placeholder="Filter tasks…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          {filteredTasks.length === 0 && (
            <p className="text-xs text-text-muted text-center py-4">
              No tasks found
            </p>
          )}

          {filteredTasks.map(task => {
            const onCanvas = canvasTaskIds.has(task.id)

            return (
              <div
                key={task.id}
                draggable={!onCanvas}
                onDragStart={e => {
                  e.dataTransfer.setData(
                    'application/mytasks-task',
                    JSON.stringify(task)
                  )
                  e.dataTransfer.effectAllowed = 'move'
                }}
                className={`p-2 rounded-lg border text-xs transition-all select-none ${
                  onCanvas
                    ? 'border-border-light bg-canvas opacity-40 cursor-default'
                    : 'border-border-base bg-surface cursor-grab hover:border-accent hover:shadow-soft active:cursor-grabbing'
                }`}
              >
                <p
                  className={`font-medium truncate mb-1 ${
                    onCanvas ? 'text-text-muted' : 'text-text-base'
                  }`}
                >
                  {task.name}
                </p>

                <div className="flex items-center gap-1.5">
                  <StatusBadge status={task.status} size="sm" />
                  <PriorityBadge
                    priority={task.priority}
                    showLabel={false}
                  />
                </div>

                {onCanvas && (
                  <p className="text-text-muted mt-1 text-xs italic">
                    On canvas
                  </p>
                )}
              </div>
            )
          })}
        </div>

        {/* Actions */}
        <div className="p-2 border-t border-border-light space-y-1.5">
          <button
            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-border-base text-xs text-text-secondary hover:bg-canvas hover:border-accent hover:text-accent transition-all"
            onClick={addNote}
          >
            <StickyNote className="w-3.5 h-3.5" />
            Add Note
          </button>

          {nodes.length > 0 && (
            <button
              className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-cancelled-border text-xs text-cancelled-fg hover:bg-cancelled-bg transition-all"
              onClick={clearCanvas}
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Canvas
            </button>
          )}
        </div>

        {/* Hint */}
        <div className="px-3 py-2 border-t border-border-light">
          <p className="text-xs text-text-muted leading-relaxed">
            Drag handles to connect nodes.
            <kbd className="px-1 py-px bg-canvas rounded text-xs">
              Del
            </kbd>
            {' '}to remove selected.
          </p>
        </div>
      </div>
    </div>
  )
}
  


interface Props {
  tasks: Task[]
  canvasKey: string
}

export function TaskFlowChart({tasks, canvasKey}: Props) {
  return (
    <ReactFlowProvider>
      <FlowCanvas tasks={tasks} canvasKey={canvasKey}/>
    </ReactFlowProvider>
  )
}