import React, { useState, useEffect } from 'react';
import { Plus, Search, FileText } from 'lucide-react';
import { Note } from '../types';
import { NotesEditor } from '../components/common/NotesEditor';

export const NotesPage: React.FC = () => {
    const [notes, setNotes] = useState<Note[]>([]);
    const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        loadNotes();
    }, []);

    const loadNotes = async () => {
        const data = await window.api.notes.list(); // This isn't in the spec, let's check
        setNotes(data);
    };

    const handleCreateNote = async () => {
        const note = await window.api.notes.create({ title: 'Untitled Note' });
        setNotes(prev => [note, ...prev]);
        setSelectedNoteId(note.id);
    };

    const selectedNote = notes.find(n => n.id === selectedNoteId);

    return (
        <div className="flex-1 overflow-hidden flex h-full">
            <div className="w-72 border-r border-border-base bg-sidebar/50 flex flex-col">
                <div className="p-4 space-y-4">
                    <div className="flex items-center justify-between">
                        <h1 className="text-xl font-bold text-text-base">Notes</h1>
                        <button
                            onClick={handleCreateNote}
                            className="p-1 bg-accent text-white rounded-lg hover:opacity-90 transition-opacity"
                        >
                            <Plus size={16} />
                        </button>
                    </div>
                    <div className="relative">
                        <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-text-muted" />
                        <input
                            className="input-base pl-8 text-xs"
                            placeholder="Search notes..."
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                    {notes.filter(n => n.title?.toLowerCase().includes(searchQuery.toLowerCase())).map(note => (
                        <div
                            key={note.id}
                            onClick={() => setSelectedNoteId(note.id)}
                            className={`p-3 rounded-lg cursor-pointer transition-colors ${selectedNoteId === note.id ? 'bg-accent-light text-accent' : 'text-text-secondary hover:bg-border-light'}`}
                        >
                            <p className="text-xs font-medium truncate">{note.title || 'Untitled Note'}</p>
                            <p className="text-[10px] text-text-muted mt-1">{note.updated_at}</p>
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8 bg-canvas">
                {selectedNote ? (
                    <div className="max-w-4xl mx-auto space-y-6">
                        <input
                            className="text-3xl font-bold text-text-base bg-transparent outline-none w-full"
                            value={selectedNote.title}
                            onChange={async (e) => {
                                await window.api.notes.update(selectedNote.id, { title: e.target.value });
                            }}
                        />
                        <NotesEditor entityType="note" entityId={selectedNote.id} />
                    </div>
                ) : (
                    <div className="h-full flex items-center justify-center text-text-muted">
                        <div className="text-center space-y-3">
                            <FileText size={48} className="mx-auto opacity-20" />
                            <p className="text-sm">Select a note to start editing</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
