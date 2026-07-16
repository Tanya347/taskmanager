import { useState, useEffect } from "react";
import { Paperclip, Plus, Trash2, FileText, Image, ExternalLink } from 'lucide-react'
import type { Attachment, EntityType } from "../../types";

function formatSize(bytes?: number) {
    if(!bytes) return ''
    if(bytes < 1024) return `${bytes}B`
    if(bytes < 1024*1024) return `${(bytes / 1024).toFixed(0)}KB`
    return `${(bytes / 1024 / 1024).toFixed(1)}MB`
}

const imageTypes = ['jpg','jpeg','png','gif','webp','svg']

interface Props {
    entityType: EntityType
    entityId: string
}

export function AttachmentsPanel({ entityType, entityId }: Props) {
    const [attachments, setAttachments] = useState<Attachment[]>([])
    const [uploading, setUploading] = useState(false)

    const load = async () => {
        const data = await window.api.attachments.list(entityType, entityId)
        setAttachments(data)
    }

    useEffect(() => { load() }, [entityType, entityId])

    const handleAdd = async () => {
        setUploading(true)
        try {
            const result = await window.api.attachments.add(entityType, entityId)
            if(result) {
                setAttachments(prev => [...(Array.isArray(result) ? result : [result]), ...prev])
            }
        }
        finally {
            setUploading(false)
        }
    }

    const handleDelete = async (id: string) => {
        await window.api.attachments.delete(id)
        setAttachments(prev => prev.filter(a => a.id !== id))
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-text-secondary flex items-center gap-1.5">
                    <Paperclip className="w-3 h-3" /> Attachments {attachments.length > 0 && `(${attachments.length})`}
                </span>
                <button
                    className="text-xs text-text-muted hover:text-accent flex items-center gap-1 transition-colors"
                    onClick={handleAdd}
                    disabled={uploading}
                >
                    <Plus className="w-3 h-3" /> {uploading ? 'Adding...' : 'Add file'}
                </button>
            </div>

            {attachments.length === 0 ? (
                <div
                    className="border-2 border-dashed border-border-base rounded-lg p-4 text-center cursor-pointer hover:border-accent/40 transition-colors"
                    onClick={handleAdd}
                >
                    <p className="text-xs text-text-muted">Click to attach files</p>
                </div>
            ) : (
                <div className="space-y-1">
                    {attachments.map(a => {
                        const isImage = imageTypes.includes((a.file_type ?? '').toLowerCase())
                        return (
                            <div key={a.id} className="flex items-center gap-2 p-2 bg-canvas rounded-lg group hover:bg-border-light transition-colors">
                                <div className="w-7 h-7 rounded-lg bg-surface flex items-center justify-center flex-shrink-0">
                                    {isImage ? <Image className="w-3.5 h-3.5 text-inprogress-fg" /> : <FileText className="w-3.5 h-3.5 text-text-muted" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs font-medium text-text-base truncate">{a.file_name}</p>
                                    <p className="text-xs text-text-muted">{formatSize(a.file_size)}</p>
                                </div>
                                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-colors">
                                    <button
                                        className="p-1 rounded hover:bg-surface text-text-muted hover:text-text-base transition-colors"
                                        onClick={() => window.api.attachments.open(a.file_path)}
                                        title="Open"
                                    >
                                        <ExternalLink className="w-3 h-3"/>
                                    </button>
                                    <button
                                        className="p-1 rounded hover:bg-cancelled text-text-muted hover:text-cancelled-fg transition-colors"
                                        onClick={() => handleDelete(a.id)}
                                        title="Delete"
                                    >
                                        <Trash2 className="w-3 h-3"/>
                                    </button>
                                </div>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
