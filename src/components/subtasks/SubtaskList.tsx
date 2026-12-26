import { useState, useEffect } from 'react'
import { Plus, Trash2, Check } from 'lucide-react'
import type { Subtask } from '../../types'
import { useStore } from '../../store'

interface Props {
  taskId: string
}

export function SubtaskList({ taskId }: Props) {
  const { patchTaskLocal, tasks } = useStore()

  const [subtasks, setSubtasks] = useState<Subtask[]>([])
  const [newName, setNewName] = useState('')
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  const load = async () => {
    const data = await window.api.subtasks.list(taskId)
    setSubtasks(data)
  }

  useEffect(() => {
    load()
  }, [taskId])

  // Sync counts with the store task
  const syncCounts = (updatedSubtasks: Subtask[]) => {
    const total = updatedSubtasks.length
    const done = updatedSubtasks.filter(
      s => s.status === 'completed'
    ).length

    patchTaskLocal(taskId, {
      subtask_count: total,
      completed_subtask_count: done,
    })
  }

  const toggle = async (id: string) => {
    const result = await window.api.subtasks.toggle(id)

    setSubtasks(prev => {
      const updated = prev.map(s =>
        s.id === id
          ? { ...s, status: result.status as Subtask['status'] }
          : s
      )

      syncCounts(updated)
      return updated
    })
  }

  const addSubtask = async () => {
    if (!newName.trim()) return

    const subtask = await window.api.subtasks.create({
      task_id: taskId,
      name: newName.trim(),
    })

    setSubtasks(prev => {
      const updated = [...prev, subtask]
      syncCounts(updated)
      return updated
    })

    setNewName('')
    setAdding(false)
  }

  const deleteSubtask = async (id: string) => {
    await window.api.subtasks.delete(id)

    setSubtasks(prev => {
      const updated = prev.filter(s => s.id !== id)
      syncCounts(updated)
      return updated
    })
  }

  const startEdit = (s: Subtask) => {
    setEditingId(s.id)
    setEditValue(s.name)
  }

  const commitEdit = async (id: string) => {
    const trimmed = editValue.trim()

    if (trimmed && trimmed !== subtasks.find(s => s.id === id)?.name) {
      await window.api.subtasks.update(id, {
        name: trimmed,
      })

      setSubtasks(prev =>
        prev.map(s =>
          s.id === id
            ? { ...s, name: trimmed }
            : s
        )
      )
    }

    setEditingId(null)
    setEditValue('')
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditValue('')
  }

  const completed = subtasks.filter(
    s => s.status === 'completed'
  ).length

  const total = subtasks.length

  return (
    <div>
        {/* Progress */}
        {total > 0 && (
            <div className="flex items-center gap-2 mb-2">
                <div className="flex-1 h-1 bg-border-base rounded-full overflow-hidden">
                    <div className="h-full bg-completed-fg rounded-full transition-all"
                        style={{width: `${(completed / total) * 100}%`}}
                    />
                </div>
            </div>
        )}

        {/* Subtask items */}
        <div className="space-y-1">
            {subtasks.map(s => (
                <div key={s.id} className="flex items-center gap-2 group py-0.5">
                    {/* Checkbox */}
                    <button
                        className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 border transition-all ${
                            s.status === 'completed'
                                ? 'bg-completed-fg border-completed-fg text-white'
                                : 'border-border-base hover:border-accent'
                        }`}
                        onClick={() => toggle(s.id)}
                    >
                        {s.status === 'completed' && <Check className='w-2.5 h-2.5' />}
                    </button>

                    {/* Name -click to edit */}
                    {editingId === s.id ? (
                        <input 
                            autoFocus
                            className='text-sm flex-1 bg-transparent outline-none text-text-base border-b border-accent pb-0.5'
                            value={editValue}
                            onChange={e => setEditValue(e.target.value)}
                            onKeyDown={e => {
                                if(e.key === 'Enter') commitEdit(s.id)
                                if(e.key === 'Escape') cancelEdit()
                            }}
                            onBlur={() => commitEdit(s.id)}
                        />
                    ) : (
                        <span
                            className={`text-sm flex-1 cursor-text rounded px-0.5 hover:bg-canvas transition-colors ${
                                s.status === 'completed' ? 'line-through text-text-muted' : 'text-text-base'
                            }`}
                            onClick={() => startEdit(s)}
                            title='Click to edit'
                        >
                            {s.name}
                        </span>
                    )}

                    {/* Delete */}
                    {editingId !== s.id && (
                        <button
                            className='opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-cancelled-bg text-text-muted hover:text-cancelled-fg transition-all'
                            onClick={() => deleteSubtask(s.id)}
                        >
                            <Trash2 className='w-3 h-3' />
                        </button>
                    )}
                </div>
            ))}
        </div>

        {/* Add subtask */}
        {adding ? (
        <div className="flex items-center gap-2 mt-1">
            <div className="w-4 h-4 rounded border border-border-base flex-shrink-0" />
            <input
            autoFocus
            className="text-sm flex-1 bg-transparent outline-none text-text-base placeholder:text-text-muted border-b border-accent"
            placeholder="Subtask name…"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => {
                if (e.key === 'Enter') addSubtask()
                if (e.key === 'Escape') {
                setAdding(false)
                setNewName('')
                }
            }}
            onBlur={() => {
                if (!newName.trim()) setAdding(false)
            }}
            />
        </div>
        ) : (
        <button
            className="flex items-center gap-1.5 mt-2 text-xs text-text-muted hover:text-accent transition-colors"
            onClick={() => setAdding(true)}
        >
            <Plus className="w-3 h-3" />
            Add subtask
        </button>
        )}
        </div>
    )
}