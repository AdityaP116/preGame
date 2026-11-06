import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (
            normalized.includes('/node_modules/three/') ||
            normalized.includes('/node_modules/@react-three/fiber/') ||
            normalized.includes('/node_modules/@react-three/drei/') ||
            normalized.includes('/node_modules/@react-three/postprocessing/') ||
            normalized.includes('/node_modules/postprocessing/') ||
            normalized.includes('/node_modules/three-stdlib/')
          ) {
            return 'three-vendor';
          }
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
  },
});
