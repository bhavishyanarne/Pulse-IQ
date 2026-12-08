import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const projectDirectory = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'copy-project-assets',
      apply: 'build',
      closeBundle() {
        const buildDirectory = path.resolve(projectDirectory, 'dist');
        const sourceAssets = path.resolve(projectDirectory, 'src/assets');
        const outputAssets = path.resolve(buildDirectory, 'src/assets');

        if (fs.existsSync(buildDirectory) && fs.existsSync(sourceAssets)) {
          fs.cpSync(sourceAssets, outputAssets, { recursive: true, force: true });
        }
      },
    },
  ],
  resolve: {
    alias: {
      '@': projectDirectory,
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
