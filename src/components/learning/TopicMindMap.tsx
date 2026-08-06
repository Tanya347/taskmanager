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

import * as Dialog from '@radix-ui/react-dialog'
import { useCallback, useEffect, useRef, useState } from 'react'
import { X, StickyNote } from 'lucide-react'
import type { LearningSubtopic, LearningTopic } from '../../types'
import { LearningStatusBadge } from './LearningStatusBadge'

// ---- Node types ----

type SubtopicNodeData = {
  subtopicId: string
  name: string
  status: LearningSubtopic['status']
}

type NoteNodeData = {
  text: string
}

function SubtopicNode({ id, data, selected }: NodeProps) {
  const { deleteElements } = useReactFlow()
  const d = data as SubtopicNodeData

  return (
    <div
      className={`bg-surface rounded-xl shadow-card border transition-all w-44 ${
        selected ? 'border-accent ring-2 ring-accent/25' : 'border-border-light'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-3 !h-3 !bg-accent !border-2 !border-surface"
      />

      <div className="flex items-start justify-between px-3 pt-2.5 pb-1">
        <span className="text-xs text-text-muted truncate flex-1">{d.name}</span>

        <button
          className="text-text-muted hover:text-cancelled-fg ml-1"
          onClick={() => deleteElements({ nodes: [{ id }] })}
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      <div className="px-3 pb-2.5">
        <LearningStatusBadge status={d.status} size="sm" />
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

function NoteNode({ id, data }: NodeProps) {
  const { updateNodeData, deleteElements } = useReactFlow()
  const d = data as NoteNodeData
  const [text, setText] = useState(d.text)

  return (
    <div className="bg-learn-bg rounded-xl border border-learn-fg/30 w-40">
      <Handle type="target" position={Position.Left} className='!w-2.5 !h-2.5 !bg-learn-fg' />
        <div className="flex items-center justify-between px-2.5 pt-2 pb-1">
          <StickyNote className='w-3 h-3 text-learn-fg' />
          <button onClick={() => deleteElements({nodes: [{id}]})} className='text-learn-fg/60 hover:text-cancelled-fg'><X className='w-3 h-3' /></button>
        </div>
        <textarea 
          className='w-full px-2.5 pb-2.5 bg-transparent text-xs text-learn-fg resize-none outline-none leading-relaxed' rows={3}
          placeholder='Note...' value={text}
          onChange={e => setText(e.target.value)}
          onBlur={() => updateNodeData(id, {text})}
          onClick={e => e.stopPropagation()}
        />
        <Handle type="source" position={Position.Right} className='!w-2.5 !h-2.5 !bg-learn-fg'/>
    </div>
  )
}

const nodeTypes = {
  subtopicNode: SubtopicNode,
  noteNode: NoteNode,
}

const edgeOptions = {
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

function MindMapCanvas({
  topic,
  subtopics,
}: {
  topic: LearningTopic
  subtopics: LearningSubtopic[]
}) {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const { screenToFlowPosition } = useReactFlow()

  const saveTimer =
    useRef<ReturnType<typeof setTimeout> | null>(null)

  const loaded = useRef(false)
  const triggerSave = useCallback((ns: Node[], es: Edge[]) => {
    if(!loaded.current) return
    if(saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => {
        const clean =ns.map(n => ({...n, data:Object.fromEntries(Object.entries(n.data as object).filter(([k]) => k !== 'onChange'))}))
        window.api.learning.flowcharts.save(topic.id, clean, es)
      }, 800)
  }, [topic.id])

useEffect(() => {
  window.api.learning.flowcharts.getByTopic(topic.id).then(data => {
    if(data && (data.nodes as Node[]).length > 0) {
      setNodes(data.nodes as Node[])
      setEdges(data.edges as Edge[])

} else {
  // Auto-layout subtopics in a circle
  const cx = 300, cy = 200, r = 160

  const initialNodes: Node[] = subtopics.map((s, i) => {
    const angle = (i / subtopics.length) * 2 * Math.PI - Math.PI / 2

    return {
      id: `sub-${s.id}`,
      type: 'subtopicNode',
      position: {
        x: cx + r * Math.cos(angle) - 88,
        y: cy + r * Math.sin(angle) - 40,
      },
      data: {
        subtopicId: s.id,
        name: s.name,
        status: s.status,
      },
    }
  })

    setNodes(initialNodes)
  }

  loaded.current = true
  })
}, [topic.id])

const onConnect = useCallback((c: Connection) => {
  setEdges(es => {
    const updated = addEdge({ ...c, ...edgeOptions }, es)
    triggerSave(nodes, updated)
    return updated
  })
}, [nodes, setEdges, triggerSave])

const addNote = () => {
  const n: Node = {
    id: `note-${Date.now()}`,
    type: 'noteNode',
    position: {
      x: 100 + Math.random() * 300,
      y: 50 + Math.random() * 200,
    },
    data: { text: '' },
  }

  setNodes(ns => {
    const updated = [...ns, n]
    triggerSave(updated, edges)
    return updated
  })
}

return (
  <div className="flex-1 relative">
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      defaultEdgeOptions={edgeOptions}
      onNodesChange={changes => {
        onNodesChange(changes);
        setNodes(ns => {
          triggerSave(ns, edges);
          return ns
        })
      }}
      onEdgesChange={changes => {
        onEdgesChange(changes);
        setEdges(es => {
          triggerSave(nodes, es);
          return es
        })
      }}
      onConnect={onConnect}
      fitView
      fitViewOptions={{ padding: 0.2, maxZoom: 1 }}
      deleteKeyCode="Delete"
      className="bg-canvas"
    >
      <Background
        variant={BackgroundVariant.Dots}
        gap={20}
        size={1}
        color="#E2DDD5"
      />

      <Controls />

      <MiniMap
        nodeColor={n =>
          n.type === 'noteNode'
            ? '#FAF0D8'
            : '#D8EAFA'
        }
        className="!bg-surface !border !border-border-light !rounded-xl"
      />
    </ReactFlow>

    <div className="absolute top-3 right-3 flex gap-2">
      <button
        className="btn-secondary text-xs flex items-center gap-1"
        onClick={addNote}
      >
        <StickyNote className="w-3 h-3" />
        Add Note
      </button>
    </div>
  </div>
)
}

// ─── Modal wrapper ─────────────────────────────────────────────

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  topic: LearningTopic | null
  subtopics: LearningSubtopic[]
}

export function TopicMindMap({
  open,
  onOpenChange,
  topic,
  subtopics,
}: Props) {
  if (!topic) return null

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50" />

        <Dialog.Content className="fixed inset-4 bg-surface rounded-2xl shadow-modal z-50 flex flex-col overflow-hidden animate-fade-in">
          <div className="flex items-center justify-between px-5 py-3 border-b border-border-light flex-shrink-0">
            <div>
              <Dialog.Title className="font-semibold text-text-base">
                {topic.name} — Mind Map
              </Dialog.Title>

              <p className="text-xs text-text-muted">
                Connect subtopics • Add notes • Drag to rearrange • Del to remove
              </p>
            </div>

            <Dialog.Close className="p-1.5 rounded-lg hover:bg-canvas text-text-muted">
              <X className="w-4 h-4" />
            </Dialog.Close>
          </div>

          <div className="flex-1 flex overflow-hidden">
            <ReactFlowProvider>
              <MindMapCanvas
                topic={topic}
                subtopics={subtopics}
              />
            </ReactFlowProvider>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}