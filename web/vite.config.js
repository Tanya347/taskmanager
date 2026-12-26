import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The empty postcss config stops Vite picking up the desktop app's Tailwind setup one folder up
export default defineConfig({ plugins: [react()], css: { postcss: {} } })
