import { registerOrders } from './orders.mjs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwind(),
    {
      name: 'sela-orders',
      configureServer: registerOrders,
      configurePreviewServer: registerOrders,
    },
  ],
  server: {
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.data/**'] },
    host: '127.0.0.1',
    port: 5186,
    strictPort: true,
  },
})
