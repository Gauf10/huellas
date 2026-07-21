import { promises as fs } from 'node:fs';
import path from 'node:path';
import fetch from 'node-fetch';

export class CoverService {
  constructor(coversDir) {
    this.coversDir = coversDir;
  }

  async download(isbn) {
    const filename = `${isbn}.webp`;
    const outputPath = path.join(this.coversDir, filename);

    // Verificar si ya existe
    try {
      await fs.access(outputPath);
      return { filename, cached: true };
    } catch {
      // No existe, descargar
    }

    // Intentar varias fuentes
    const sources = [
      `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`,
      `https://books.google.com/books/content?vid=ISBN${isbn}&printsec=frontcover&img=1`,
    ];

    let downloaded = false;
    for (const url of sources) {
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
        if (res.ok && res.headers.get('content-type')?.startsWith('image/')) {
          const buffer = Buffer.from(await res.arrayBuffer());
          await this._saveAsWebp(buffer, outputPath);
          downloaded = true;
          break;
        }
      } catch {
        continue;
      }
    }

    if (!downloaded) {
      throw new Error(`No se pudo descargar portada para ISBN ${isbn}`);
    }

    return { filename, cached: false };
  }

  async _saveAsWebp(buffer, outputPath) {
    try {
      const sharp = (await import('sharp')).default;
      await sharp(buffer)
        .resize(600, 900, { fit: 'cover', position: 'centre' })
        .webp({ quality: 85 })
        .toFile(outputPath);
    } catch {
      // sharp no disponible, guardar como JPG
      await fs.writeFile(outputPath.replace('.webp', '.jpg'), buffer);
    }
  }
}
