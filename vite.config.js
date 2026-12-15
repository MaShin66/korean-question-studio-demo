import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  base: process.env.BASE || (command === 'build' || isPreview ? '/korean-question-studio-demo/' : '/'),
}))
