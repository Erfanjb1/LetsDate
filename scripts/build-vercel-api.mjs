import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outfile = path.join(rootDir, 'api', 'index.js');

fs.mkdirSync(path.dirname(outfile), { recursive: true });

await build({
  absWorkingDir: rootDir,
  entryPoints: ['src/server/vercel.ts'],
  outfile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  // Keep npm packages external so Vercel's dependency tracer bundles them
  // (including the native better-sqlite3 binary) correctly.
  packages: 'external',
  sourcemap: false,
  legalComments: 'none',
  banner: {
    js: '// Generated file: bundled from src/server/vercel.ts by scripts/build-vercel-api.mjs',
  },
});

console.log(`[vercel] Bundled serverless entry -> ${path.relative(rootDir, outfile)}`);
