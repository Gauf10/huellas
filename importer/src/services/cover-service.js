import { promises as fs } from 'node:fs';
import path from 'node:path';
import fetch from 'node-fetch';

export class CoverService {
  constructor(coversDir) {
    this.coversDir = coversDir;
  }

  /** Baja una portada desde una URL (p. ej. Goodreads) y la guarda como WebP. */
  async downloadUrl(url, key) {
    const filename = `${key}.webp`;
    const outputPath = path.join(this.coversDir, filename);
    for (const f of [filename, `${key}.jpg`]) { try { await fs.access(path.join(this.coversDir, f)); return { filename: f, cached: true }; } catch { /* */ } }
    await fs.mkdir(this.coversDir, { recursive: true });
    const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok || !res.headers.get('content-type')?.startsWith('image/')) throw new Error(`HTTP ${res.status}`);
    return { filename: await this._saveAsWebp(Buffer.from(await res.arrayBuffer()), outputPath), cached: false };
  }

  async download(isbn) {
    let filename = `${isbn}.webp`;
    const outputPath = path.join(this.coversDir, filename);
    await fs.mkdir(this.coversDir, { recursive: true });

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
          filename = await this._saveAsWebp(buffer, outputPath);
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
      return path.basename(outputPath);
    } catch {
      // sharp no disponible, guardar como JPG
      await fs.writeFile(outputPath.replace('.webp', '.jpg'), buffer);
      return path.basename(outputPath.replace('.webp', '.jpg'));
    }
  }
}
