/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ['./src/**/*.{ts,tsx}', './index.html'],
    theme: {
        extend: {
            colors: {
                canvas: '#F8F5EF', // page background
                surface: '#FFFFFF', // cards, drawers
                sidebar: '#EDE9E1', // left nav
                'border-base': '#E2DDD5',
                'border-light': '#EDE9E1',
                'text-base': '#2D2D2D',
                'text-secondary': '#6B6965',
                'text-muted': '#A09C98',
                // Status colours
                'backlog-bg': '#EBEBEB', 'backlog-fg': '#686868', 'backlog-border': '#D4D4D4',
                'inprogress-bg': '#D8EAFA', 'inprogress-fg': '#2461A6',  'inprogress-border': '#93BFDE',
                'completed-bg': '#D8F5E4', 'completed-fg': '#1D7A47', 'completed-border': '#7EC89A',
                'cancelled-bg': '#FAD8D8', 'cancelled-fg': '#A82525', 'cancelled-border':'#DE9393',
                'onhold-bg': '#FFFBEB', 'onhold-fg': '#B45309', 'onhold-border': '#FDE68A',
                'praised-bg': '#EDEOFF', 'praised-fg': '#6B21A8', 'praised-border': '#C4B5FD',
                'testing-bg': '#FEF3C7', 'testing-fg': '#92400E', 'testing-border': '#FCD34D',
                // Category
                'work-bg': '#D8EAFA', 'work-fg': '#2461A6',
                'side-bg': '#E4F5D8', 'side-fg': '#3A7A1D',
                'learn-bg': '#FAF0D8', 'learn-fg': '#A87025',
                'other-bg': '#EDD8FA', 'other-fg': '#7025A8',

                // Priority
                'prio-low-bg': '#D8EAFA', 'prio-low-fg': '#2461A6',
                'prio-med-bg': '#FAF0D8', 'prio-med-fg': '#A87025',
                'prio-high-bg': '#FAE4D8', 'prio-high-fg': '#A85E25',
                'prio-urgent-bg': '#FAD8D8', 'prio-urgent-fg': '#A82525',
                // Accent (primary interactive colour a soft indigo)
                accent: '#7868EE',
                'accent-light': '#EEE9FF',
            },
            fontFamily: { sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'] },
            boxShadow: {
                soft: '0 2px 8px rgba(0,0,0,0.06)',
                card: '0 4px 16px rgba(0,0,0,0.08)',
                modal: '0 8px 40px rgba(0,0,0,0.12)',
                drawer: '-4px 0 24px rgba(0,0,0,0.10)'
            },
            animation: {
                'slide-in-right': 'slideInRight 0.22s ease-out',
                'fade-in': 'fadeIn 0.15s ease-out',
                'slide-down': 'slideDown 0.18s ease-out'
            },
            keyframes: {
                slideInRight: { from:{transform:'translateX(100%)'}, to:{transform: 'translateX(0)'}},
                fadeIn: { from: {opacity: '0'}, to:{opacity:'1'}},
                slideDown: { from:{transform:'transformY(-8px)', opacity:'0'}, to:{transform:'translateY(0)', opacity:'1'}}
            }
        }
    }
}
