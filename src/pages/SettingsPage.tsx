import { useState, useEffect } from 'react'
import { ArrowLeft, Database, Check, AlertCircle, Loader } from 'lucide-react'
import type { DBConfig } from '../types'
import { useStore } from '../store'

interface Props {
  setupMode?: boolean
}

export function SettingsPage({ setupMode }: Props) {
  const { navigate, setDBConnected, dbConnected } = useStore()

  const [config, setConfig] = useState<DBConfig>({
    host: '127.0.0.1',
    port: 3306,
    user: '',
    password: '',
    database: ''
  })

  const [status, setStatus] = useState<
    'idle' | 'testing' | 'saving' | 'ok' | 'error'
  >('idle')

  const [error, setError] = useState('')

  useEffect(() => {
    window.api.config.get().then(r => {
      if (r.config) setConfig(r.config)
    })
  }, [])

  const test = async () => {
    setStatus('testing')
    setError('')

    const result = await window.api.config.test(config)

    setStatus(result.success ? 'ok' : 'error')

    if (!result.success) {
      setError(result.error ?? 'Connection failed')
    }
  }

  const save = async () => {
    setStatus('saving')
    setError('')

    const result = await window.api.config.save(config)

    if (result.success) {
      setStatus('ok')
      setDBConnected(true)

      if (!setupMode) {
        navigate('projects')
      }
    } else {
      setStatus('error')
      setError(result.error ?? 'Failed to connect')
    }
  }

  const f = (field: keyof DBConfig) => ({
    value: String(config[field]),

    onChange: (
      e: React.ChangeEvent<HTMLInputElement>
    ) =>
      setConfig(c => ({
        ...c,
        [field]:
          field === 'port'
            ? Number(e.target.value)
            : e.target.value
      }))
  })

  return (
    <div className="flex-1 flex flex-col h-full bg-canvas overflow-auto">
        <div className="max-w-md mx-auto w-full py-12 px-6">

        {/* Back button */}
        {!setupMode && dbConnected && (
            <button
            className="flex items-center gap-1.5 text-sm text-text-muted hover:text-text-base mb-6 transition-colors"
            onClick={() => navigate('projects')}
            >
            <ArrowLeft className="w-4 h-4" />
            Back
            </button>
        )}

        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-2xl bg-inprogress-bg flex items-center justify-center">
            <Database className="w-5 h-5 text-inprogress-fg" />
            </div>

            <div>
            <h1 className="font-semibold text-text-base text-lg">
                {setupMode ? 'Connect your database' : 'Database Settings'}
            </h1>

            <p className="text-text-muted text-sm">
                {setupMode
                ? 'Set up your local MySQL connection to get started'
                : 'MySQL connection configuration'}
            </p>
            </div>
        </div>

        {/* Form */}
        <div className="card p-5 space-y-4">

            <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
                <label className="block text-xs font-medium text-text-secondary mb-1">
                Host
                </label>

                <input
                className="input-base"
                placeholder="127.0.0.1"
                {...f('host')}
                />
            </div>

            <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                Port
                </label>

                <input
                className="input-base"
                type="number"
                placeholder="3306"
                {...f('port')}
                />
            </div>
            </div>

            <div>
            <label className="block text-xs font-medium text-text-secondary mb-1">
                Database Name
            </label>

            <input
                className="input-base"
                placeholder="task_manager"
                {...f('database')}
            />
            </div>

            <div className="grid grid-cols-2 gap-3">
            <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                Username
                </label>

                <input
                className="input-base"
                placeholder="root"
                {...f('user')}
                />
            </div>

            <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">
                Password
                </label>

                <input
                className="input-base"
                type="password"
                placeholder="••••••"
                {...f('password')}
                />
            </div>
            </div>

            {/* Status indicator */}
            {status !== 'idle' && (
            <div
                className={`flex items-center gap-2 p-3 rounded-lg text-sm ${
                status === 'ok'
                    ? 'bg-completed-bg text-completed-fg'
                    : status === 'error'
                    ? 'bg-cancelled-bg text-cancelled-fg'
                    : 'bg-canvas text-text-secondary'
                }`}
            >
                {(status === 'testing' || status === 'saving') && (
                <Loader className="w-4 h-4 animate-spin" />
                )}

                {status === 'ok' && (
                <Check className="w-4 h-4" />
                )}

                {status === 'error' && (
                <AlertCircle className="w-4 h-4" />
                )}

                <span>
                {status === 'testing' && 'Testing connection...'}
                {status === 'saving' &&
                    'Connecting and initializing schema...'}
                {status === 'ok' && 'Connection successful!'}
                {status === 'error' &&
                    (error || 'Connection failed')}
                </span>
            </div>
            )}

            <div className="flex gap-2 pt-1">
            <button
                className="btn-secondary flex-1"
                onClick={test}
                disabled={status === 'testing' || status === 'saving'}
            >
                Test Connection
            </button>

            <button
                className="btn-primary flex-1"
                onClick={save}
                disabled={status === 'testing' || status === 'saving'}
            >
                {setupMode ? 'Connect & Start' : 'Save'}
            </button>
            </div>
        </div>

        {/* Instructions */}
        <div className="mt-6 p-4 bg-learn-bg rounded-xl border border-learn-fg/20 text-xs text-learn-fg space-y-1.5">
            <p className="font-medium">Setup instructions</p>

            <p>1. Make sure MySQL is running on your machine</p>

            <p>
            2. Create a database:{' '}
            <code className="bg-white/60 px-1 rounded">
                CREATE DATABASE task_manager;
            </code>
            </p>

            <p>3. Enter your credentials above and click Connect</p>

            <p>4. Tables will be created automatically</p>
        </div>

        </div>
    </div>
    )
}

