import { BaseImporter } from './base-importer.js';

export class NotionImporter extends BaseImporter {
  canHandle(filePath) {
    return filePath.endsWith('.md') && filePath.includes('Notion');
  }

  async import(filePath) {
    const { promises: fs } = await import('node:fs');
    const content = await fs.readFile(filePath, 'utf-8');
    const lines = content.split('\n');

    const metadata = this._extractMetadata(lines);
    const quotes = this._extractQuotes(lines);

    return {
      title: metadata.title || path.basename(filePath, '.md'),
      author: metadata.author || 'Autor desconocido',
      isbn: metadata.isbn || '',
      goodreads: metadata.goodreads || '',
      quotes,
    };
  }

  _extractMetadata(lines) {
    const meta = {};
    for (const line of lines) {
      if (/^#\s+(.+)/.test(line)) {
        meta.title ||= line.replace(/^#\s+/, '').trim();
      }
      if (/autor|author|por\s/i.test(line) && !meta.author) {
        const m = line.match(/:\s*(.+)/);
        if (m) meta.author = m[1].trim();
      }
      if (/isbn/i.test(line)) {
        const m = line.match(/[-\d]{10,17}/);
        if (m) meta.isbn = m[0].replace(/-/g, '');
      }
    }
    return meta;
  }

  _extractQuotes(lines) {
    return this._extractCitas(lines.join('\n'));
  }
}
