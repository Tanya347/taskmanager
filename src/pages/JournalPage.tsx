import React, { useState, useEffect } from 'react';
import { Calendar, Search, Plus, X } from 'lucide-react';
import { format } from 'date-fns';

interface JournalEntry {
    id: string;
    date: string;
    title?: string;
    color?: string;
    content: string;
    tags?: string[];
}

export const JournalPage: React.FC = () => {
    const [dates, setDates] = useState<string[]>([]);
    const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
    const [entries, setEntries] = useState<JournalEntry[]>([]);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        loadDates();
        loadEntries(selectedDate);
    }, [selectedDate]);

    const loadDates = async () => {
        const data = await window.api.journal.listDates();
        setDates(data);
    };

    const loadEntries = async (date: string) => {
        const data = await window.api.journal.listByDate(date);
        setEntries(data);
    };

    const handleCreateEntry = async () => {
        const newEntry = {
            date: selectedDate,
            title: 'Untitled Entry',
            content: '',
            tags: []
        };
        const created = await window.api.journal.create(newEntry);
        setEntries(prev => [created, ...prev]);
    };

    const handleSearch = async () => {
        const results = await window.api.journal.search(searchQuery);
        setEntries(results);
    };

    return (
        <div className="flex-1 overflow-hidden flex">
            <div className="w-64 border-r border-border-base bg-sidebar/50 overflow-y-auto p-4 space-y-4">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xs font-bold text-text-base uppercase tracking-wider">Calendar</h3>
                    <button
                        onClick={() => setIsSearchOpen(true)}
                        className="p-1 hover:bg-border-light rounded transition-colors"
                    >
                        <Search size={14} className="text-text-secondary" />
                    </button>
                </div>
                <div className="space-y-1">
                    {dates.map(date => (
                        <button
                            key={date}
                            onClick={() => setSelectedDate(date)}
                            className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors ${selectedDate === date ? 'bg-accent-light text-accent font-medium' : 'text-text-secondary hover:bg-border-light'}`}
                        >
                            {format(new Date(date), 'MMM d, yyyy')}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <header className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-text-base">{format(new Date(selectedDate), 'MMMM d, yyyy')}</h1>
                    </div>
                    <button
                        onClick={handleCreateEntry}
                        className="btn-primary flex items-center gap-2"
                    >
                        <Plus size={16} />
                        New Entry
                    </button>
                </header>

                <div className="space-y-4">
                    {entries.map(entry => (
                        <div key={entry.id} className="card p-4 space-y-3">
                            <div className="flex items-center justify-between">
                                <input
                                    className="text-lg font-bold text-text-base outline-none bg-transparent w-full"
                                    value={entry.title}
                                    onChange={async (e) => {
                                        await window.api.journal.update(entry.id, { title: e.target.value });
                                    }}
                                />
                                <div className="flex items-center gap-2">
                                    <div className="flex gap-1">
                                        {entry.tags?.map(tag => (
                                            <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-full bg-border-light text-text-secondary">{tag}</span>
                                        ))}
                                    </div>
                                    <button className="p-1 hover:text-cancelled-fg transition-colors">
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                            <div className="text-sm text-text-base leading-relaxed">
                                {entry.content}
                            </div>
                        </div>
                    ))}
                    {entries.length === 0 && (
                        <div className="py-20 text-center text-text-muted text-sm">
                            No entries for this date.
                        </div>
                    )}
                </div>
            </div>

            {isSearchOpen && (
                <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-surface w-full max-w-xl rounded-2xl shadow-modal p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-bold text-text-base">Search Journal</h2>
                            <button onClick={() => setIsSearchOpen(false)}><X size={20} /></button>
                        </div>
                        <div className="flex gap-2">
                            <input
                                className="input-base flex-1"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                                placeholder="Search entries..."
                            />
                            <button onClick={handleSearch} className="btn-primary px-4">Search</button>
                        </div>
                        <div className="max-h-96 overflow-y-auto space-y-2">
                            {entries.map(entry => (
                                <div key={entry.id} className="p-3 rounded-lg hover:bg-border-light cursor-pointer transition-colors" onClick={() => { setSelectedDate(entry.date); setIsSearchOpen(false); }}>
                                    <p className="text-sm font-medium truncate">{entry.title}</p>
                                    <p className="text-[10px] text-text-muted">{entry.date}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
