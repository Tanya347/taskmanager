import { useState, useEffect } from 'react'
import { Link2, Plus, Trash2, ExternalLink } from 'lucide-react'
import type { Link as LinkType, EntityType } from '../../types'

interface Props {
    entityType: EntityType,
    entityId: string
}

export function LinksPanel({ entityType, entityId }: Props) {
    const [links, setLinks] = useState<LinkType[]>([])
    const [adding, setAdding] = useState(false)
    const [form, setForm] = useState({ url: '', title: ''})

    const load = async() => {
        const data = await window.api.links.list(entityType, entityId)
        setLinks(data)
    }

    useEffect(() => { load() }, [entityType, entityId])

    const addLink = async() => {
        if(!form.url.trim()) return
        const link = await window.api.links.create({
            entity_type: entityType,
            entity_id: entityId,
            url: form.url.trim(),
            title: form.title.trim() || undefined
        })
        setLinks(prev => [link, ...prev])
        setForm({url: '', title: ''})
        setAdding(false)
    }

    const deleteLink = async (id: string) => {
        await window.api.links.delete(id)
        setLinks(prev => prev.filter(l => l.id !== id))
    }

    const getDomain = (url: string) => {
        try { return new URL(url).hostname.replace('www.','')}
        catch { return url }
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between mb-2">
                <span className='text-xs font-medium text-text-secondary flex items-center gap-1.5'>
                    <Link2 className='w-3 h-3'/> Links {links.length > 0 && `(${links.length})`}
                </span>
                <button
                    className='text-xs text-text-muted hover:text-accent flex items-center gap-1 transition-colors'
                    onClick={() => setAdding(true)}
                >
                    <Plus className='w-3 h-3' /> Add Link
                </button>
            </div>

            {adding && (
                <div className="bg-canvas rounded-lg p-2 mb-2 space-y-1.5 border border-border-light">
                    <input
                        autoFocus
                        className='input-base text-xs'
                        placeholder='URL (https://...)'
                        value={form.url}
                        onChange={e => setForm(f => ({ ...f, url: e.target.value }))}
                        onKeyDown={e => { if (e.key === 'Enter') addLink(); if (e.key === 'Escape') setAdding(false)}}
                    />
                    <input
                        className='input-base text-xs'
                        placeholder={`Title (optional, e.g. "${form.url ? getDomain(form.url) : "My Link"}")`}
                        value={form.title}
                        onChange={e => setForm(f => ({...f, title: e.target.value}))}
                        onKeyDown={e => {if (e.key === 'Enter') addLink(); if(e.key === 'Escape') setAdding(false)}}
                    />
                    <div className="flex gap-1.5 justify-end">
                        <button className='text-xs text-text-muted hover:text-text-base' onClick={() => setAdding(false)}>Cancel</button>
                        <button className='text-xs btn-primary px-3 py-1' onClick={addLink}>Add</button>
                    </div>
                </div>
            )}

            <div className="space-y-1">
                {links.map(link => (
                    <div key={link.id} className="flex items-center gap-2 p-2 bg-canvas rounded-lg group hover:bg-border-light transition-colors">
                        <div className="w-5 h-5 rounded bg-inprogress-bg flex items-center justify-center flex-shrink-0">
                            <Link2 className='w-3 h-3 text-inprogress-fg'/>
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-text-base truncate">{link.title || getDomain(link.url)}</p>
                            <p className='text-xs text-text-muted truncate'>{link.url}</p>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                                className='p-1 rounded hover:bg-surface text-text-muted hover:text-accent transition-colors'
                                onClick={() => window.api.links.openExternal(link.url)}
                            >
                                <ExternalLink className='w-3 h-3' />
                            </button>
                            <button
                                className='p-1 rounded hover:bg-cancelled-bg text-text-muted hover:text-cancelled-fg transition-colors'
                                onClick={()=>deleteLink(link.id)}
                            >
                                <Trash2 className='w-3 h-3' />
                            </button>
                        </div>
                    </div>
                ))}
                {links.length === 0 && !adding && (
                    <p className='text-xs text-text-muted text-center py-2'>No links added</p>
                )}
            </div>
        </div>
    )
}
