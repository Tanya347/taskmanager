import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store';
import { Save, Database, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export const SettingsPage: React.FC<{ setupMode?: boolean }> = ({ setupMode }) => {
    const { config: storeConfig, setDbConnected, setDbChecked } = useAppStore(); // Note: config isn't in store, it's from API
    const [config, setConfig] = useState({
        host: '',
        port: '',
        user: '',
        password: '',
        database: ''
    });
    const [status, setStatus] = useState<{type: 'success' | 'error' | null, message: string}>({type: null, message: ''});
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        window.api.config.get().then(({ config, connected }) => {
            if (config) {
                setConfig({
                    host: config.host,
                    port: String(config.port),
                    user: config.user,
                    password: config.password,
                    database: config.database
                });
            }
        });
    }, []);

    const handleTest = async () => {
        setLoading(true);
        setStatus({type: null, message: ''});
        try {
            const result = await window.api.config.test(config as any);
            if (result.success) {
                setStatus({type: 'success', message: 'Connection successful!'});
            } else {
                setStatus({type: 'error', message: result.error || 'Connection failed'});
            }
        } catch (e: any) {
            setStatus({type: 'error', message: e.message || 'An unexpected error occurred'});
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setLoading(true);
        setStatus({type: null, message: ''});
        try {
            const result = await window.api.config.save(config as any);
            if (result.success) {
                setStatus({type: 'success', message: 'Configuration saved and connected!'});
                await setDbConnected(true);
                await setDbChecked(true);
            } else {
                setStatus({type: 'error', message: result.error || 'Failed to save configuration'});
            }
        } catch (e: any) {
            setStatus({type: 'error', message: e.message || 'An unexpected error occurred'});
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-8 max-w-2xl mx-auto">
            <header className="mb-8">
                <h1 className="text-2xl font-bold text-text-base">Database Settings</h1>
                <p className="text-text-secondary text-sm">Configure your MySQL connection to store your tasks and projects.</p>
            </header>

            <div className="card p-6 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="text-xs font-semibold text-text-secondary uppercase">Host</label>
                        <input
                            className="input-base"
                            value={config.host}
                            onChange={e => setConfig({...config, host: e.target.value})}
                            placeholder="localhost"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-semibold text-text-secondary uppercase">Port</label>
                        <input
                            className="input-base"
                            value={config.port}
                            onChange={e => setConfig({...config, port: e.target.value})}
                            placeholder="3306"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-semibold text-text-secondary uppercase">User</label>
                        <input
                            className="input-base"
                            value={config.user}
                            onChange={e => setConfig({...config, user: e.target.value})}
                            placeholder="root"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-semibold text-text-secondary uppercase">Password</label>
                        <input
                            className="input-base"
                            type="password"
                            value={config.password}
                            onChange={e => setConfig({...config, password: e.target.value})}
                            placeholder="••••••••"
                        />
                    </div>
                    <div className="col-span-2 space-y-2">
                        <label className="text-xs font-semibold text-text-secondary uppercase">Database Name</label>
                        <input
                            className="input-base"
                            value={config.database}
                            onChange={e => setConfig({...config, database: e.target.value})}
                            placeholder="mytasks_db"
                        />
                    </div>
                </div>

                <div className="flex gap-3 pt-4">
                    <button
                        onClick={handleTest}
                        disabled={loading}
                        className="flex-1 px-4 py-2 rounded-lg text-sm font-medium border border-border-base hover:bg-border-light transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                        <Database className="w-4 h-4" />
                        Test Connection
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={loading}
                        className="flex-1 btn-primary flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                        <Save className="w-4 h-4" />
                        Save & Connect
                    </button>
                </div>

                {status.type && (
                    <div className={`p-3 rounded-lg text-sm flex items-center gap-3 ${
                        status.type === 'success' ? 'bg-completed-bg text-completed-fg' : 'bg-cancelled-bg text-cancelled-fg'
                    }`}>
                        {status.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                        {status.message}
                    </div>
                )}
            </div>
        </div>
    );
};
