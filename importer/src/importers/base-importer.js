export class BaseImporter {
  canHandle(filePath) {
    throw new Error('Subclase debe implementar canHandle');
  }

  async import(filePath) {
    throw new Error('Subclase debe implementar import');
  }

  _extractCitas(text) {
    const lines = text.split('\n');
    const citas = [];
    let buffer = [];

    for (const line of lines) {
      const trimmed = line.trim();

      // Detectar citas: líneas que empiezan con > o " o — o "
      if (trimmed.startsWith('> ')) {
        buffer.push(trimmed.replace(/^>\s*/, '').trim());
      } else if (/^["""""']/.test(trimmed) && /["""""']$/.test(trimmed)) {
        buffer.push(trimmed.replace(/^["""""']|["""""']$/g, '').trim());
      } else if (trimmed.startsWith('—') || trimmed.startsWith('- ')) {
        if (buffer.length > 0) {
          citas.push(buffer.join(' '));
          buffer = [];
        }
      } else if (buffer.length > 0 && trimmed.length > 0) {
        buffer.push(trimmed);
      } else {
        if (buffer.length > 0) {
          citas.push(buffer.join(' '));
          buffer = [];
        }
      }
    }

    if (buffer.length > 0) {
      citas.push(buffer.join(' '));
    }

    return citas.filter(q => q.length > 10);
  }
}
