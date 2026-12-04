import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  server: { port: 5341 },
  // the SLDS CSS uses `:nth-child(1 of .class)`, which lightningcss can't minify: build without CSS minification
  build: { cssMinify: false },
})
