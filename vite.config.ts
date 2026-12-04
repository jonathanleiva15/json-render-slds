import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  server: { port: 5341 },
  // el CSS de SLDS usa `:nth-child(1 of .clase)`, que lightningcss no sabe minificar: sin minificar
  build: { cssMinify: false },
})
