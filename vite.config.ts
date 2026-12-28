import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    globals: true, // sprzątanie Testing Library po każdym teście
  },
  server: {
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
