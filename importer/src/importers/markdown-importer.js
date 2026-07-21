import { BaseImporter } from './base-importer.js';

export class MarkdownImporter extends BaseImporter {
  canHandle(filePath) {
    return filePath.endsWith('.md') && !filePath.includes('Notion');
  }

  async import(filePath) {
    const { promises: fs } = await import('node:fs');
    const content = await fs.readFile(filePath, 'utf-8');

    const frontmatter = this._parseFrontmatter(content);
    const body = frontmatter.body;
    const meta = frontmatter.meta;

    const title = meta?.title || this._guessTitle(body) || path.basename(filePath, '.md');
    const author = meta?.author || 'Autor desconocido';
    const isbn = meta?.isbn || '';
    const goodreads = meta?.goodreads || '';
    const quotes = this._extractCitas(body);

    return { title, author, isbn, goodreads, quotes };
  }

  _parseFrontmatter(content) {
    const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!match) return { meta: null, body: content };

    const meta = {};
    for (const line of match[1].split('\n')) {
      const sep = line.indexOf(':');
      if (sep > 0) {
        const key = line.slice(0, sep).trim().toLowerCase();
        const val = line.slice(sep + 1).trim().replace(/^["']|["']$/g, '');
        meta[key] = val;
      }
    }
    return { meta, body: match[2] };
  }

  _guessTitle(body) {
    const m = body.match(/^#\s+(.+)/m);
    return m ? m[1].trim() : null;
  }
}
