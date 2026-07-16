import { createPortal } from 'react-dom'
import { type Editor } from '@tiptap/react'
import { Strikethrough, CheckSquare, Highlighter, Baseline } from 'lucide-react'
import { useRef, useState, useEffect } from 'react'

// -- COLOR PALETTES ---------------------------

const TEXT_COLORS = [
    {color: '', label: 'Default', style: 'white', border: '#D1D5DB', cross: true},
    {color: '#DC2626', label: 'Red', style: '#DC2626', border: '#DC2626'},
    {color: '#D97706', label: 'Orange', style: '#D97706', border: '#D97706'},
    {color: '#16A34A', label: 'Green', style: '#16A34A', border: '#16A34A'},
    {color: '#2563EB', label: 'Blue', style: '#2563EB', border: '#2563EB'},
    {color: '#7C3AED', label: 'Purple', style: '#7C3AED', border: '#7C3AED'},
    {color: '#DB2777', label: 'Pink', style: '#DB2777', border: '#DB2777'},
]

const HIGHLIGHT_COLORS = [
    { color: '', label: 'None', style: 'white', border: '#D1D5DB', cross: true},
    { color: '#FEF08A', label: 'Yellow', style: '#FEF08A', border: '#EAB308', cross: true},
    { color: '#BBF7D0', label: 'Green', style: '#BBF7D0', border: '#22C55E', cross: true},
    { color: '#BFDBFE', label: 'Blue', style: '#BFDBFE', border: '#3B82F6', cross: true},
    { color: '#FECACA', label: 'Red', style: '#FECACA', border: '#EF4444', cross: true},
    { color: '#E9D5FF', label: 'Purple', style: '#E9D5FF', border: '#A855F7', cross: true},
    { color: '#FED7AA', label: 'Orange', style: '#FED7AA', border: '#F97316', cross: true},
]

// -- PORTAL COLOR PICKER

type Swatch = { color: string; label: string; style: string; border: string; cross?: boolean }

function ColorPicker({
    open,
    onClose,
    anchorRef,
    colors,
    onSelect,
}: {
    open: boolean
    onClose: () => void
    anchorRef: React.RefObject<HTMLButtonElement | null>
    colors: Swatch[]
    onSelect: (color: string) => void
}) {
    const popRef = useRef<HTMLDivElement>(null)
    const [pos, setPos] = useState({top: 0, left: 0})

    useEffect(() => {
        if(!open) return

        if(anchorRef.current) {
            const r = anchorRef.current.getBoundingClientRect()
            setPos({top: r.bottom + 4, left: r.left + r.width / 2})
        }

        const handler = (e: MouseEvent) => {
            if (
                popRef.current && !popRef.current.contains(e.target as Node) &&
                anchorRef.current && !anchorRef.current.contains(e.target as Node)
            ) {
                onClose()
            }
        }

        const id = setTimeout(() => document.addEventListener('mousedown', handler), 0)
        return () => {
            clearTimeout(id)
            document.removeEventListener('mousedown', handler)
        }
    }, [open, onClose, anchorRef])

    if (!open) return null

    return createPortal(
        <div
            ref={popRef}
            className="fixed z-[9999] bg-surface border border-border-light rounded-xl shadow-card p-1.5 flex gap-1.5 items-center"
            style={{top: pos.top, left: pos.left, transform: 'translateX(-50%)'}}
        >
            {colors.map(c => (
                <button
                    key={c.color || 'none'}
                    title={c.label}
                    className="relative w-5 h-5 rounded-full border border-border-base overflow-hidden hover:scale-110 transition-transform"
                    onMouseDown={e => {
                        e.preventDefault()
                        onSelect(c.color)
                        onClose()
                    }}
                    style={{ backgroundColor: c.style }}
                >
                    {c.cross && (
                        <span className='absolute inset-0 flex items-center justify-center text-[10px] text-text-muted font-bold leading-none'>×</span>
                    )}
                </button>
            ))}
        </div>,
        document.body
    )
}

// -- MAIN COMPONENT -----------------------------------

interface Props {
    editor: Editor
    btnClass?: string
    activeClass?: string
}

const DEFAULT_BTN   = 'p-1 rounded transition-colors text-text-muted hover:bg-canvas hover:text-text-base'
const DEFAULT_ACTIVE = 'bg-accent-light text-accent'

export function RichToolbarButtons({editor, btnClass = DEFAULT_BTN, activeClass = DEFAULT_ACTIVE}: Props) {
    const [colorOpen, setColorOpen] = useState(false)
    const [hlOpen, setHlOpen] = useState(false)
    const colorBtnRef = useRef<HTMLButtonElement>(null)
    const hlBtnRef = useRef<HTMLButtonElement>(null)

    const savedSel = useRef<{from: number; to: number} | null>(null)

    const cls = (active:boolean) => `${btnClass} ${active ? activeClass : ''}`

    const saveAndOpen = (openFn: () => void) => {
        const {from, to} = editor.state.selection
        savedSel.current = {from, to}
        openFn()
    }

    const applyWithRestoredSel = (fn: (chain: ReturnType<typeof editor.chain>) => void) => {
        const chain = editor.chain().focus()
        if(savedSel.current) {
            chain.setTextSelection(savedSel.current)
        }
        fn(chain)
    }

    return (
        <>
            <div className="w-px h-4 bg-border-base mx-0.5 flex-shrink-0" />

            {/* Strikethrough */}
            <button
                type="button"
                title="Strikethrough"
                onMouseDown={e => {e.preventDefault(); editor.chain().focus().toggleStrike().run() }}
                className={cls(editor.isActive('strike'))}
            >
                <Strikethrough className='w-3.5 h-3.5' />
            </button>

            {/* Todo list */}
            <button
                type="button"
                title="Todo list"
                onMouseDown={e => {e.preventDefault(); editor.chain().focus().toggleTaskList().run() }}
                className={cls(editor.isActive('taskList'))}
            >
                <CheckSquare className='w-3.5 h-3.5' />
            </button>

            <div className="w-px h-4 bg-border-base mx-0.5 flex-shrink-0" />

            {/* Text color */}
            <button
                ref={colorBtnRef}
                type="button"
                title="Text color"
                onMouseDown={e => {
                    e.preventDefault()
                    saveAndOpen(() => { setColorOpen(o => !o); setHlOpen(false)})
                }}
                className={cls(colorOpen || editor.isActive('textStyle', { color: 'red' }))} // Simplified check
            >
                <Baseline className='w-3.5 h-3.5' />
            </button>

            <ColorPicker
                open={colorOpen}
                onClose={() => setColorOpen(false)}
                anchorRef={colorBtnRef}
                colors={TEXT_COLORS}
                onSelect={color => {
                    applyWithRestoredSel(chain => {
                        if(color === '') chain.unsetTextStyle().run()
                        else chain.setColor(color).run()
                    })
                }}
            />

            {/* Highlight color */}
            <button
                ref={hlBtnRef}
                type="button"
                title="Highlight"
                onMouseDown={e => {
                    e.preventDefault()
                    saveAndOpen(() => { setHlOpen(o => !o); setColorOpen(false)})
                }}
                className={cls(hlOpen || editor.isActive('highlight'))}
            >
                <Highlighter className='w-3.5 h-3.5' />
            </button>

            <ColorPicker
                open={hlOpen}
                onClose={() => setHlOpen(false)}
                anchorRef={hlBtnRef}
                colors={HIGHLIGHT_COLORS}
                onSelect={color => {
                    applyWithRestoredSel(chain => {
                        if(color === '') chain.unsetHighlight().run()
                        else chain.setHighlight({color}).run()
                    })
                }}
            />
        </>
    )
}
