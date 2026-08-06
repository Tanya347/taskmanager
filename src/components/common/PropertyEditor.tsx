import { useState, useEffect } from 'react'
import { Plus, Settings, Trash2, ChevronDown } from 'lucide-react'
import * as Popover from '@radix-ui/react-popover'
import type { PropertyDefinition, PropertyValue, EntityType, FieldType } from '../../types'

interface Props {
    entityType: EntityType
    entityId: string
    compact?: boolean
}

export function PropertyEditor({entityType, entityId, compact} : Props) {
    const [defs, setDefs] = useState<PropertyDefinition[]>([])
    const [vals, setVals] = useState<PropertyValue[]>([])
    const [showNew, setShowNew] = useState(false)
    const [newProp, setNewProp] = useState({ name: '', field_type: 'text' as FieldType, options: ''})

    const load = async() => {
        const [d, v] = await Promise.all([
            window.api.properties.getDefinitions(entityType),
            window.api.properties.getValues(entityId)
        ])
        setDefs(d)
        setVals(v)
    }

    useEffect(() => { load() }, [entityType, entityId])

    const getValue = (defId: string) =>
        vals.find(v => v.definition_id === defId)?.value ?? ''

    const setValue = async(defId: string, value: string) => {
        await window.api.properties.setValue(defId, entityId, value)
        setVals(prev => {
            const existing = prev.find(v => v.definition_id === defId)
            if(existing) return prev.map(v => v.definition_id === defId ? { ...v, value } : v)
                return [...prev, { id: '', definition_id: defId, entity_id: entityId, value, created_at: '', updated_at: ''}]
        })
    }

    const createDef = async() => {
        if(!newProp.name.trim()) return
        const options = newProp.options
            ? newProp.options.split(',').map(o => o.trim()).filter(Boolean)
            : []
        const def = await window.api.properties.createDefinition({
            entity_type: entityType,
            name: newProp.name.trim(),
            field_type: newProp.field_type,
            options
        })
        setDefs(prev => [...prev, def])
        setNewProp({name: '', field_type: 'text', options: ''})
        setShowNew(false)
    }

    const deleteDef = async(id: string) => {
        await window.api.properties.deleteDefinition(id)
        setDefs(prev => prev.filter(d => d.id !== id))
        setVals(prev => prev.filter(v => v.definition_id !== id))
    }

    if(defs.length === 0 && !showNew) {
        return (
            <button
                className='text-xs text-text-muted hover:text-accent flex items-center gap-1 transition-colors'
                onClick={() => setShowNew(true)}
            >
                <Plus className='w-3 h-3' /> Add Custom property
            </button>
        )
    }

    return (
        <div className="space-y-2">
            {defs.map(def => (
                <div className="flex items-start gap-2 group" key={def.id}>
                    <label className="text-xs text-text-muted w-28 flex-shrink-0 pt-1.5 flex items-center justify-between">
                        <span className='truncate'>{def.name}</span>
                        <button
                            className='opacity-0 group-hover:opacity-100 ml-1 p-0.5 rounded hover:bg-cancelled-bg text-text-muted hover:text-cancelled-fg transition-all'
                            onClick={() => deleteDef(def.id)}
                        >
                            <Trash2 className='w-2.5 h-2.5' />
                        </button>
                    </label>
                    <PropertyField def={def} value={getValue(def.id)} onChange={(v) => setValue(def.id, v)} />
                </div>
            ))}

            {showNew ? (
                <div className="bg-canvas rounded-lg p-2 space-y-2 border border-border-light">
                    <div className="grid grid-cols-2 gap-2">
                        <input 
                            autoFocus
                            className='input-base text-xs'
                            placeholder='Property name'
                            value={newProp.name}
                            onChange={e => setNewProp(p => ({ ...p, name: e.target.value}))}
                            onKeyDown={e => e.key === 'Enter' && createDef()}
                        />
                        <select
                            className='input-base text-xs'
                            value={newProp.field_type}
                            onChange={e => setNewProp(p => ({ ...p, field_type: e.target.value as FieldType}))}
                        >
                            <option value="text">Text</option>
                            <option value="number">Number</option>
                            <option value="date">Date</option>
                            <option value="single_select">Single Select</option>
                            <option value="multi_select">Multi Select</option>
                        </select>
                    </div>
                    {(newProp.field_type === 'single_select' || newProp.field_type === 'multi_select') && (
                        <input 
                            className='input-base text-xs'
                            placeholder='Options: Option A, Option B, Option C'
                            value={newProp.options}
                            onChange={e => setNewProp(p => ({ ...p, options: e.target.value }))}
                        />
                    )}
                    <div className="flex gap-1.5 justify-end">
                        <button className='text-xs text-text-muted hover:text-text-base' onClick={() => setShowNew(false)}>Cancel</button>
                        <div className="btn-primary text-xs px-3 py-1" onClick={createDef}>Add</div>
                    </div>
                </div>
            ) : (
                <button
                    className="text-xs text-text-muted hover:text-accent flex items-center gap-1 transition-colors"
                    onClick={() => setShowNew(true)}
                >
                    <Plus className="w-3 h-3" /> Add property
                </button>
            )}
        </div>
    )
}

function PropertyField({ def, value, onChange }: {
    def: PropertyDefinition
    value: string
    onChange: (v: string) => void
}) {

    if(def.field_type === 'text') {
        return (
            <input 
                className='input-base text-xs flex-1'
                value={value}
                onChange={e => onChange(e.target.value)}
                onBlur={e => onChange(e.target.value)}
                placeholder='-'
            />
        )
    }

    if(def.field_type === 'number') {
        return (
            <input 
                className='input-base text-xs flex-1'
                value={value}
                type="number"
                onChange={e => onChange(e.target.value)}
                placeholder='0'
            />
        )
    }

    if(def.field_type === 'date') {
        return (
            <input 
                className='input-base text-xs flex-1'
                value={value}
                type="date"
                onChange={e => onChange(e.target.value)}
            />
        )
    }

    if(def.field_type === 'single_select') {
        return (
            <select
                className='input-base text-xs flex-1'
                value={value}
                onChange={e => onChange(e.target.value)}
            >
                <option value="">-</option>
                {(def.options ?? []).map(o => <option key={o} value={o}>{o}</option>)}
            </select>
        )
    }

    if(def.field_type === 'multi_select') {
        const selected = value ? value.split(',').filter(Boolean) : []
        const toggle = (opt: string) => {
            const next = selected.includes(opt)
                ? selected.filter(s => s !== opt)
                : [...selected, opt]
            onChange(next.join(','))
        }
        return(
            <Popover.Root>
                <Popover.Trigger className='input-base text-xs flex-1 items.center justify-between'>
                    <span className='truncate'>{selected.length > 0 ? selected.join(', ') : '-'}</span>
                    <ChevronDown className='w-3 h-3 flex-shrink-0 text-text-muted' />
                </Popover.Trigger>
                <Popover.Portal>
                    <Popover.Content className='bg-surface border border-border-light rounded-xl shadow-card p-1 w-40 z-50 animate-slide-down'>
                        {(def.options ?? []).map(opt => (
                            <label key={opt} className='flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-canvas cursor-pointer'>
                                <input
                                    type='checkbox'
                                    className='accent-accent'
                                    checked={selected.includes(opt)}
                                    onChange={() => toggle(opt)}
                                />
                            </label>
                        ))}
                    </Popover.Content>
                </Popover.Portal>
            </Popover.Root>
        )
    }

    return null

}