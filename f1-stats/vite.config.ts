import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Due plugin: React (JSX + hot reload) e Tailwind v4 (nessun file di config necessario,
// il tema si definisce direttamente in src/index.css).
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
