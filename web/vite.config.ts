import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

declare const process: { env: Record<string, string | undefined> };

function pwaPrecachePlugin(): Plugin {
  return {
    name: 'revisel3-pwa-precache',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const swPath = path.join(distDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;

      const files: string[] = ['./'];
      const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            walk(full);
          } else if (entry.isFile()) {
            const rel = path.relative(distDir, full).replace(/\\/g, '/');
            if (rel === 'sw.js') continue;
            files.push(`./${rel}`);
          }
        }
      };
      walk(distDir);

      const hash = crypto
        .createHash('sha256')
        .update(files.join('|') + Date.now().toString())
        .digest('hex')
        .slice(0, 10);

      let swCode = fs.readFileSync(swPath, 'utf-8');
      swCode = swCode
        .replace("'revisel3-mdo-__BUILD_HASH__'", `'revisel3-mdo-${hash}'`)
        .replace(
          /self\.__PRECACHE_MANIFEST__\s*\|\|\s*\[[\s\S]*?\]/,
          JSON.stringify(files, null, 2),
        );
      fs.writeFileSync(swPath, swCode, 'utf-8');
    },
  };
}

export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  plugins: [react(), tailwindcss(), pwaPrecachePlugin()],
});
