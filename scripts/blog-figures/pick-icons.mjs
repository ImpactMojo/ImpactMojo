#!/usr/bin/env node
// Copies the icons figures.mjs names out of a Tabler Icons package into icons.mjs.
//   node scripts/blog-figures/pick-icons.mjs /path/to/@tabler/icons/icons/outline
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const dir = process.argv[2], here = new URL('./', import.meta.url);
const src = readFileSync(new URL('figures.mjs', here), 'utf8');
const names = [...new Set([...src.matchAll(/'([a-z][a-z0-9-]*)'/g)].map(m => m[1]))].filter(n => existsSync(`${dir}/${n}.svg`)).sort();
const body = names.map(n => `  '${n}': '${[...readFileSync(`${dir}/${n}.svg`, 'utf8').matchAll(/<path d="[^"]+" \/>/g)].map(m => m[0]).join('')}',`).join('\n');
writeFileSync(new URL('icons.mjs', here), `// Tabler Icons, MIT License, Copyright (c) 2020-2026 Paweł Kuna. Written by pick-icons.mjs.\nexport const icons = {\n${body}\n};\n`);
console.log(names.length, 'icons');
