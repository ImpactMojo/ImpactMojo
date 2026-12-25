// Writes each figure's address, size, alt text and caption from figures.mjs into its blog post.
// node scripts/blog-figures/place.mjs           write
// node scripts/blog-figures/place.mjs --check   fail if a post differs, or still shows an old illustration-N.png
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
const { figures } = await import('./figures.mjs');
const check = process.argv.includes('--check'), bad = [], used = new Set();
const esc = s => s.replace(/&(?!\w+;)/g, '&amp;').replace(/"/g, '&quot;');
// Lossy WebP: the size sits in the VP8 (or VP8X) header.
const size = f => { const b = readFileSync(f), k = b.toString('latin1', 12, 16); return k === 'VP8X' ? [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1] : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; };
for (const p of readdirSync('blog').filter(f => f.endsWith('.html')).sort()) {
  const old = readFileSync('blog/' + p, 'utf8');
  const now = old.replace(/([ \t]*)<figure([^>]*)>((?:(?!<\/figure>)[\s\S])*?assets\/images\/blog\/([\w-]+)\/(?:illustration|figure)-(\d)\.(?:png|webp)(?:(?!<\/figure>)[\s\S])*)<\/figure>/g, (all, pad, attrs, inner, slug, n) => {
    const key = `${slug}/figure-${n}`, f = figures[key], file = `assets/images/blog/${key}.webp`;
    if (!f) { bad.push(`${p}: no drawing for ${key}`); return all; }
    if (!existsSync(file)) { bad.push(`${file} is missing: run render.mjs ${slug}`); return all; }
    used.add(key);
    const [w, h] = size(file), id = (inner.match(/<figcaption( id="[^"]+")?/) || [])[1] || '';
    return `${pad}<figure${attrs}>\n${pad}    <img loading="lazy" src="../${file}" width="${w}" height="${h}" alt="${esc(f.alt)}">\n${pad}    <figcaption${id}>${esc(f.cap)}</figcaption>\n${pad}</figure>`;
  });
  if (/illustration-\d\.png/.test(now)) bad.push(`${p}: still shows an old illustration`);
  if (now !== old) check ? bad.push(`${p}: differs from figures.mjs`) : writeFileSync('blog/' + p, now);
}
for (const k of Object.keys(figures)) if (!used.has(k)) bad.push(`${k} is drawn and no post shows it`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`PASS: ${used.size} figures in the blog posts match their drawings`);
