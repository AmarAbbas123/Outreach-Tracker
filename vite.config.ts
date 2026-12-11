import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Let phones and other computers on the same Wi-Fi open the dev server.
  server: { host: '0.0.0.0' },
  plugins: [
    react(),
    tailwindcss(),
  ],
})

