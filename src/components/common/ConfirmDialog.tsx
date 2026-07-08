import * as Dialog from '@radix-ui/react-dialog'
import { AlertTriangle } from 'lucide-react'

interface Props {
    open: boolean
    onOpenChange: (open: boolean) => void
    title: string
    message: string
    confirmLabel?: string
    onConfirm: () => void
    danger?: boolean
}

export function ConfirmDialog({open, onOpenChange, title, message, confirmLabel = 'Confirm', onConfirm, danger = false}: Props) {
    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 bg-black/20 backdrop-blur-sm animate-fade-in z-50" />
                <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm bg-surface rounded-2xl shadow-modal p-6 z-50 animate-fade-in">
                    <div className="flex items-start gap-3 mb-4">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${danger? 'bg-cancelled-bg' : 'bg-canvas'}`}>
                            <AlertTriangle className={`w-4 h-4 ${danger ? 'text-cancelled-fg' : 'text-text-secondary'}`} />
                        </div>
                        <div>
                            <Dialog.Title className='font-semibold text-text-base text-sm'>{title}</Dialog.Title>
                            <Dialog.Description className='text-text-secondary text-sm mt-1'>{message}</Dialog.Description>
                        </div>
                    </div>
                    <div className="flex gap-2 justify-end">
                        <Dialog.Close className="btn-secondary">
                            {`Cancel`}
                        </Dialog.Close>
                    </div>
                    <button 
                        className={danger ? 'btn-danger' : 'btn-primary'}
                        onClick={() => { onConfirm(); onOpenChange(false)}}
                    >
                        {confirmLabel}
                    </button>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    )
}