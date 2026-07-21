import { promises as fs } from 'node:fs';
import path from 'node:path';

export class IndexUpdater {
  constructor(booksDir) {
    this.indexPath = path.join(booksDir, 'index.json');
  }

  async add(entry) {
    let index = [];

    try {
      const content = await fs.readFile(this.indexPath, 'utf-8');
      index = JSON.parse(content);
    } catch {
      // índice no existe, se crea nuevo
    }

    // Evitar duplicados
    const exists = index.some(e => e.file === entry.file);
    if (exists) return false;

    index.push(entry);
    index.sort((a, b) => a.title.localeCompare(b.title));

    await fs.writeFile(this.indexPath, JSON.stringify(index, null, 2) + '\n', 'utf-8');
    return true;
  }

  async remove(file) {
    try {
      const content = await fs.readFile(this.indexPath, 'utf-8');
      const index = JSON.parse(content).filter(e => e.file !== file);
      await fs.writeFile(this.indexPath, JSON.stringify(index, null, 2) + '\n', 'utf-8');
    } catch {
      // índice no existe
    }
  }
}
