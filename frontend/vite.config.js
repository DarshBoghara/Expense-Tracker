import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Split big libraries into their own cached files for faster loads
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          charts: ['recharts'],
          vendor: ['axios', 'socket.io-client', 'moment', '@react-oauth/google'],
        },
      },
    },
    chunkSizeWarningLimit: 700,
  },
})
