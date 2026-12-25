#!/usr/bin/env node

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ImporterPipeline } from './pipeline.js';
import { NotionImporter } from './importers/notion-importer.js';
import { MarkdownImporter } from './importers/markdown-importer.js';
import { EcosImporter } from './importers/ecos-importer.js';
import { promises as fsp } from 'node:fs';
import { IndexUpdater } from './index-updater.js';
import { generarPaginas } from './paginas.js';
import { CoverService } from './services/cover-service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const args = process.argv.slice(2);

  const config = {
    huellasDir: path.resolve(args[0] || '../huellas'),
    importers: [
      new NotionImporter(),
      new MarkdownImporter(),
      new EcosImporter(),
    ],
  };

  const pipeline = new ImporterPipeline({
    coverService: new CoverService(path.join(config.huellasDir, 'covers')),
    indexUpdater: new IndexUpdater(path.join(config.huellasDir, 'books')),
    booksDir: path.join(config.huellasDir, 'books'),
  });

  const files = args.slice(1);
  if (files.length === 0) {
    console.error('Uso: node src/index.js <ruta-a-huellas> <archivo.md | huellas-AAAA-MM-DD.json ...>');
    process.exit(1);
  }

  for (const filePath of files) {
    const importer = config.importers.find(i => i.canHandle(filePath));
    if (!importer) {
      console.warn(`⚠ No hay importador para: ${filePath}`);
      continue;
    }

    try {
      const imported = await importer.import(filePath);
      const books = Array.isArray(imported) ? imported : [imported];
      const files = new Set();
      for (const book of books) {
        const result = await pipeline.process(book, { sourcePath: filePath });
        files.add(result.filename);
        console.log(`✓ ${result.title} — ${result.quotes} citas`);
      }
      // Export de ECOS = selección completa: quitar libros de ECOS que ya no están marcados
      if (importer instanceof EcosImporter) {
        const booksDir = path.join(config.huellasDir, 'books');
        for (const f of await fsp.readdir(booksDir)) {
          if (f === 'index.json' || !f.endsWith('.json') || files.has(f)) continue;
          const j = JSON.parse(await fsp.readFile(path.join(booksDir, f), 'utf-8'));
          if (j.source === 'ecos') { await fsp.unlink(path.join(booksDir, f)); await pipeline.indexUpdater.remove(f); console.log(`− ${j.title} (ya no está marcado en ECOS)`); }
        }
      }
    } catch (err) {
      console.error(`✗ Error procesando ${filePath}:`, err.message);
    }
  }

  console.log(`✓ ${await generarPaginas(config.huellasDir)} páginas de citas`);
}

main().catch(console.error);
