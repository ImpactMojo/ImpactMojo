#!/usr/bin/env node
// Copies the Sargam icons the covers use into icons.mjs.
//   node scripts/blog-covers/pick-icons.mjs <Sargam Icons/Line folder>
import { readFileSync, writeFileSync } from 'node:fs';
const dir = process.argv[2], src = readFileSync(new URL('covers.mjs', import.meta.url), 'utf8');
const names = [...new Set([...src.matchAll(/'([A-Z][A-Za-z_0-9]+)'/g)].map(m => m[1]))].sort();
let out = '// Sargam Icons, MIT License, Copyright (c) Abhimanyu Rana. Written by pick-icons.mjs.\nexport const icons = {\n';
for (const n of names) {
  let s; try { s = readFileSync(`${dir}/si_${n}.svg`, 'utf8'); } catch { console.log('not an icon:', n); continue; }
  const body = s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>[\s\S]*$/, '').replace(/ (stroke|stroke-width|stroke-linecap|stroke-linejoin|stroke-miterlimit)="[^"]*"/g, '').replace(/fill="#000"/g, 'fill="currentColor"');
  out += `  '${n}': '${body.trim().replace(/\n\s*/g, '')}',\n`;
}
writeFileSync(new URL('icons.mjs', import.meta.url), out + '};\n');
