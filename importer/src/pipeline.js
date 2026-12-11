import path from 'node:path';
import { promises as fs } from 'node:fs';

export class ImporterPipeline {
  constructor({ coverService, indexUpdater, booksDir }) {
    this.coverService = coverService;
    this.indexUpdater = indexUpdater;
    this.booksDir = booksDir;
  }

  async process(book, { sourcePath } = {}) {
    // 1. Validar datos mínimos
    if (!book.title || !book.author || !book.quotes?.length) {
      throw new Error('Faltan datos obligatorios: title, author, quotes');
    }

    // 2. Normalizar slugs
    const bookId = this._toId(book.title);
    const filename = `${bookId}.json`;

    // 3. Detectar duplicados
    const outputPath = path.join(this.booksDir, filename);
    const isDuplicate = await this._isDuplicate(outputPath, book);

    // 4. Descargar y convertir portada (primero la URL que trae ECOS, después por ISBN)
    if (book.coverUrl) {
      try {
        const r = await this.coverService.downloadUrl(book.coverUrl, book.isbn || bookId);
        book.cover = `covers/${r.filename}`;
      } catch (err) {
        console.warn(`  ⚠ Portada de ECOS no disponible para ${book.title}: ${err.message}`);
      }
    }
    if (!book.cover && book.isbn) {
      try {
        const coverResult = await this.coverService.download(book.isbn);
        book.cover = `covers/${coverResult.filename}`;
      } catch (err) {
        console.warn(`  ⚠ Portada no disponible para ${book.title}: ${err.message}`);
        book.cover = '';
      }
    }

    // 5. Generar JSON
    const json = this._buildJson(book, filename);

    // 6. Guardar
    await fs.writeFile(outputPath, JSON.stringify(json, null, 2) + '\n', 'utf-8');

    // 7. Actualizar índice
    if (!isDuplicate) {
      await this.indexUpdater.add({ file: filename, title: book.title, author: book.author });
    }

    return {
      title: book.title,
      quotes: book.quotes.length,
      filename,
      duplicate: isDuplicate,
    };
  }

  _buildJson(book, filename) {
    return {
      title: book.title,
      author: book.author,
      goodreads: book.goodreads || '',
      isbn: book.isbn || '',
      cover: book.cover || '',
      quotes: [...new Set(book.quotes.map(q => q.trim()).filter(Boolean))],
      ...(book.source ? { source: book.source } : {}),
    };
  }

  async _isDuplicate(outputPath, book) {
    try {
      await fs.access(outputPath);
      return true; // mismo archivo (mismo título): se actualiza, no se duplica en el índice
    } catch {
      return false;
    }
  }

  _toId(title) {
    return title.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '')
      .substring(0, 60);
  }
}
