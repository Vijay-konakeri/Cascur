import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    open: true
  },
  css: {
    postcss: './postcss.config.js',
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          ui: ['lucide-react', 'react-markdown']
        }
      }
    }
  },
  // SEO-friendly configuration
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version),
  }
})
