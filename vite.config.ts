import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base relativa: funciona no GitHub Pages (/simulador-fisica/) e no Render (raiz)
// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
})
