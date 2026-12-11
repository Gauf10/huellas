import { promises as fs } from 'node:fs';
import { BaseImporter } from './base-importer.js';

/**
 * Lee el JSON que exporta ECOS (Biblioteca → "Exportar para Huellas").
 * Formato: { source: 'ecos', books: [{ title, author, goodreads, isbn, cover, quotes[] }] }
 * Devuelve varios libros: el export es la selección completa (lo que no está, se quita).
 */
export class EcosImporter extends BaseImporter {
  canHandle(filePath) {
    return filePath.toLowerCase().endsWith('.json');
  }

  async import(filePath) {
    const data = JSON.parse(await fs.readFile(filePath, 'utf-8'));
    if (data.source !== 'ecos' || !Array.isArray(data.books)) throw new Error('No es un export de ECOS');
    return data.books
      .filter(b => b.title && (b.quotes || []).length)
      .map(b => ({
        title: b.title.trim(),
        author: (b.author || 'Autor desconocido').trim(),
        goodreads: b.goodreads || '',
        isbn: b.isbn || '',
        coverUrl: b.cover || '',
        quotes: b.quotes,
        source: 'ecos',
      }));
  }
}
