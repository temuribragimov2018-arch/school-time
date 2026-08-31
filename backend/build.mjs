import * as esbuild from 'esbuild';
import { readdirSync, statSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';

function allTsFiles(dir, list = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) allTsFiles(p, list);
    else if (p.endsWith('.ts')) list.push(p);
  }
  return list;
}

const entryPoints = allTsFiles('src');
if (entryPoints.length === 0) {
  console.error('No TypeScript files found in src/');
  process.exit(1);
}

await esbuild.build({
  entryPoints,
  outdir: 'dist',
  outbase: 'src',
  platform: 'node',
  target: 'node20',
  format: 'esm',
  sourcemap: false,
  bundle: false,
  packages: 'external',
});

console.log('Backend built:', entryPoints.length, 'files → dist/');
