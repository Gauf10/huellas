# Huellas Importer

Convierte exportaciones de libros al formato de Huellas.

## Uso

```bash
npm start <ruta-a-huellas> <archivos-markdown...>
```

Ejemplo:

```bash
npm start ../huellas ~/Downloads/mi-libro.md
```

### Importadores disponibles

| Importer | Detecta |
|----------|---------|
| `NotionImporter` | `.md` exportado desde Notion |
| `MarkdownImporter` | `.md` genérico (con/sin frontmatter) |

### Agregar un importador

Crear una clase que extienda `BaseImporter` y registrar en `src/index.js`:

```js
import { MiImporter } from './importers/mi-importer.js';

const importers = [
  new NotionImporter(),
  new MarkdownImporter(),
  new MiImporter(),  // <-- nuevo
];
```

## Arquitectura

```
src/
├── index.js              # CLI entry point
├── pipeline.js           # Orquesta: validación → portada → JSON → índice
├── index-updater.js      # Mantiene books/index.json
├── importers/
│   ├── base-importer.js  # Clase base con extractor de citas
│   ├── notion-importer.js
│   └── markdown-importer.js
└── services/
    └── cover-service.js  # Descarga portada desde OpenLibrary/Google, convierte a WebP
```

## Flujo

1. Se detecta el importador según el archivo
2. Se extraen metadatos (título, autor, ISBN) y citas
3. Se descarga la portada y se convierte a WebP
4. Se genera el JSON del libro en `books/{slug}.json`
5. Se actualiza `books/index.json`
6. Todo queda listo para commitear y publicar

## Desde ECOS (recomendado)

1. En ECOS → Biblioteca, marcá con ★ las citas de cada libro.
2. Tocá **↓ Exportar para Huellas**: baja `huellas-AAAA-MM-DD.json`.
3. Desde esta carpeta (`importer`):

```
npm install
node src/index.js ../ "ruta/a/huellas-AAAA-MM-DD.json"
```

El export es la selección completa: actualiza los libros, baja las portadas (WebP) y quita los libros de ECOS que ya no tengan citas marcadas.
