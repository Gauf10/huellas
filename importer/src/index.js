#!/usr/bin/env node

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ImporterPipeline } from './pipeline.js';
import { NotionImporter } from './importers/notion-importer.js';
import { MarkdownImporter } from './importers/markdown-importer.js';
import { IndexUpdater } from './index-updater.js';
import { CoverService } from './services/cover-service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const args = process.argv.slice(2);

  const config = {
    huellasDir: path.resolve(args[0] || '../huellas'),
    importers: [
      new NotionImporter(),
      new MarkdownImporter(),
    ],
  };

  const pipeline = new ImporterPipeline({
    coverService: new CoverService(path.join(config.huellasDir, 'covers')),
    indexUpdater: new IndexUpdater(path.join(config.huellasDir, 'books')),
    booksDir: path.join(config.huellasDir, 'books'),
  });

  const files = args.slice(1);
  if (files.length === 0) {
    console.error('Uso: node src/index.js <ruta-a-huellas> <archivo-markdown...>');
    process.exit(1);
  }

  for (const filePath of files) {
    const importer = config.importers.find(i => i.canHandle(filePath));
    if (!importer) {
      console.warn(`⚠ No hay importador para: ${filePath}`);
      continue;
    }

    try {
      const book = await importer.import(filePath);
      const result = await pipeline.process(book, { sourcePath: filePath });
      console.log(`✓ ${result.title} — ${result.quotes} citas importadas`);
    } catch (err) {
      console.error(`✗ Error procesando ${filePath}:`, err.message);
    }
  }
}

main().catch(console.error);
