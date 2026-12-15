import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  build: {
    // React changes rarely: in its own file it stays cached across game updates. Pixi is left to
    // the default split, which keeps its WebGL, WebGPU and Canvas renderers in separate files that
    // load only when used.
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
        },
      },
    },
    chunkSizeWarningLimit: 700,
  },
});
