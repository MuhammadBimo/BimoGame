import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // worker arena memuat scene secara dinamis: perlu format ES
  worker: { format: 'es' },
  build: {
    rolldownOptions: {
      output: {
        // Pisahkan library supaya bisa di-cache terpisah dari kode aplikasi.
        codeSplitting: {
          groups: [
            { name: 'supabase', test: /@supabase/ },
            // three.js hanya dibutuhkan arena; jangan ikut paket awal
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
            // aturan catur hanya dibutuhkan halaman Chess
            { name: 'chess', test: /node_modules[\\/]chess\.js[\\/]/ },
            { name: 'vendor', test: /node_modules[\\/](?!three[\\/]|chess\.js[\\/])/ },
          ],
        },
      },
    },
  },
})
