import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {viteSingleFile} from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    viteSingleFile(),
    {
      name: 'emit-offline-template-to-public',
      apply: 'build',
      closeBundle(error?: Error): void {
        if (error) {
          return;
        }
        const outDir = path.resolve(import.meta.dirname, 'dist-offline');
        const builtHtml = path.resolve(outDir, 'index.html');
        const publicTarget = path.resolve(
          import.meta.dirname,
          'public/merry-christmas-offline-template.txt',
        );
        if (fs.existsSync(builtHtml)) {
          fs.mkdirSync(path.dirname(publicTarget), {recursive: true});
          fs.copyFileSync(builtHtml, publicTarget);
          fs.rmSync(outDir, {recursive: true, force: true});
        }
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, '.'),
    },
  },
  build: {
    outDir: 'dist-offline',
    emptyOutDir: true,
    copyPublicDir: false,
  },
});
