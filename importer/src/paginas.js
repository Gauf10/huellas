// Genera una página por cita (<autor>/<código>.html) a partir de index.html,
// con su título, texto y portada para la vista previa al compartir. Más un 404.html
// para los links de citas que ya no están.
import path from 'node:path';
import { promises as fs } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { rutaCita } from '../../links.mjs';

const SITIO = 'https://gaufgang.com/huellas/';
const MARCA = '<meta name="generator" content="huellas-citas">';
const FIJAS = new Set(['assets', 'books', 'covers', 'importer', 'inbox', 'node_modules']);
const esc = (t) => String(t || '').replace(/\s+/g, ' ').trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const corta = (t, n) => (t.length <= n ? t : t.slice(0, n).replace(/\s+\S*$/, '') + '…');

function pagina(base, book, cita, ruta) {
  const titulo = esc(`${book.author}, ${book.title}`);
  const desc = esc(`“${corta(cita, 220)}”`);
  const metas = [
    MARCA,
    `<link rel="canonical" href="${SITIO}${ruta}">`,
    '<meta property="og:type" content="article">',
    '<meta property="og:site_name" content="Huellas">',
    `<meta property="og:url" content="${SITIO}${ruta}">`,
    `<meta property="og:title" content="${titulo}">`,
    `<meta property="og:description" content="${desc}">`,
    ...(book.cover ? [`<meta property="og:image" content="${SITIO}${esc(book.cover)}">`] : []),
    '<meta name="twitter:card" content="summary">',
  ].map((m) => `  ${m}\n`).join('');
  return base
    .replace(/<title>.*?<\/title>/, () => `<title>${titulo} · Huellas</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${desc}">`)
    .replace('</head>', () => `${metas}</head>`);
}

export async function generarPaginas(dir) {
  const base = await fs.readFile(path.join(dir, 'index.html'), 'utf-8');
  const indice = JSON.parse(await fs.readFile(path.join(dir, 'books', 'index.json'), 'utf-8'));
  const paginas = new Map();
  for (const { file } of indice) {
    const book = JSON.parse(await fs.readFile(path.join(dir, 'books', file), 'utf-8'));
    for (const cita of book.quotes) {
      const ruta = rutaCita(book.author, cita);
      if (FIJAS.has(ruta.split('/')[0])) throw new Error(`El autor choca con una carpeta del sitio: ${ruta}`);
      if (paginas.has(ruta)) { console.warn(`  ⚠ Dos citas comparten el link ${ruta}`); continue; }
      paginas.set(ruta, pagina(base, book, cita, ruta));
    }
  }

  // Sacar las páginas de citas que ya no están (solo las que generó este script)
  for (const d of await fs.readdir(dir, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name.startsWith('.') || FIJAS.has(d.name)) continue;
    const carpeta = path.join(dir, d.name);
    for (const f of await fs.readdir(carpeta)) {
      if (!f.endsWith('.html') || paginas.has(`${d.name}/${f.slice(0, -5)}`)) continue;
      if ((await fs.readFile(path.join(carpeta, f), 'utf-8')).includes(MARCA)) await fs.unlink(path.join(carpeta, f));
    }
    if (!(await fs.readdir(carpeta)).length) await fs.rmdir(carpeta);
  }

  for (const [ruta, html] of paginas) {
    const destino = path.join(dir, `${ruta}.html`);
    await fs.mkdir(path.dirname(destino), { recursive: true });
    await fs.writeFile(destino, html, 'utf-8');
  }
  await fs.writeFile(path.join(dir, '404.html'), base.replace('</head>', '  <meta name="robots" content="noindex">\n</head>'), 'utf-8');
  return paginas.size;
}

// Uso directo: node src/paginas.js <ruta-a-huellas>
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`✓ ${await generarPaginas(path.resolve(process.argv[2] || '..'))} páginas de citas`);
}
