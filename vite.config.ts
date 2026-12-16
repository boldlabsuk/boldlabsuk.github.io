import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Give the static route generator the hashed filenames for the PhD advert.
  build: { manifest: true },
  plugins: [react()],
})
