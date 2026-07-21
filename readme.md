Huellas

Las frases que permanecieron conmigo después de leer.

Huellas es una web extremadamente minimalista que muestra, de forma contemplativa, los fragmentos que fui destacando en los libros que leí.

No es un lector de highlights.

No es Goodreads.

No es Readwise.

Es una colección personal de las ideas que dejaron una huella.

Cada visita muestra una frase diferente, sobre la portada del libro del que proviene. Sin distracciones, sin listas y sin búsquedas. Solo una idea por vez.

Filosofía

La experiencia debe sentirse más cercana a una instalación artística que a una aplicación.

La interfaz desaparece.

El contenido es el protagonista.

Experiencia

Al abrir la página aparece una frase elegida aleatoriamente.

Debajo, en un tamaño menor:

— Autor
Libro

El nombre del libro es un enlace a Goodreads.

Como fondo se utiliza la portada del libro, ocupando toda la pantalla, con blur, oscurecida y alrededor de un 30% de opacidad.

Cada cierta cantidad de segundos (5 por defecto) la frase cambia mediante un fade suave.

No existen botones de navegación.

Toda la pantalla funciona como superficie táctil:

tocar la mitad derecha → siguiente frase
tocar la mitad izquierda → frase anterior

Cuando una frase pertenece a un libro interesante, tocar el nombre del libro activa un modo contexto, donde solo se recorren frases de ese libro. Desde allí puede volver al modo aleatorio.

Interfaz

La interfaz debe ser prácticamente invisible.

Únicamente existen:

Compartir
Configuración

No hay barras.

No hay menús.

No hay elementos permanentes.

En el pie de página aparece discretamente:

Huellas
de mis lecturas

gaufgang.com
Compartir

Utilizar la API nativa del navegador (navigator.share()).

Cuando sea posible:

capturar la pantalla actual
compartir una imagen exactamente igual a la que se está viendo

En navegadores que no soporten compartir archivos, ofrecer una alternativa razonable.

Configuración

Opciones mínimas:

auto avance
manual
5 s
10 s
15 s
30 s
activar/desactivar animaciones
mostrar u ocultar portada de fondo

Guardar preferencias en Local Storage.

Arquitectura

Proyecto completamente estático.

Sin frameworks.

Sin backend.

index.html

styles.css

app.js

config.js

books/

covers/

assets/

Publicación mediante GitHub Pages.

Datos

Cada libro vive en un archivo independiente.

Ejemplo:

{
  "title": "The Beginning of Infinity",
  "author": "David Deutsch",
  "goodreads": "...",
  "isbn": "...",
  "cover": "covers/9780143121350.webp",
  "quotes": [
    "...",
    "...",
    "..."
  ]
}

La aplicación genera automáticamente el índice de todas las frases disponibles.

Segundo proyecto
Huellas Importer

La web nunca se edita manualmente.

Existe un proyecto independiente encargado de transformar notas en datos utilizables.

Flujo:

Notion

↓

Export Markdown

↓

Huellas Importer

↓

JSON + portada

↓

Commit

↓

GitHub Pages
Objetivos

Agregar un libro debería requerir únicamente:

Exportar la página desde Notion.
Arrastrarla al importador.

Nada más.

Funciones del importador
leer Markdown exportado desde Notion
detectar automáticamente las citas
obtener metadatos del libro
obtener ISBN
encontrar Goodreads
descargar la portada
convertir portada a WebP
generar el JSON del libro
guardar la portada
validar duplicados
actualizar el índice
dejar el repositorio listo para publicar
Futuro

El importador debe poder incorporar nuevas fuentes sin modificar la web.

Por ejemplo:

Ecos
Kindle
Readwise
Obsidian
Markdown
HTML
PDF (opcional)

Todos los importadores terminan produciendo exactamente el mismo formato.

La web nunca necesita saber de dónde provino la información.

Principios
simplicidad por encima de funcionalidades
contemplación por encima de productividad
un solo contenido a la vez
sin publicidad
sin algoritmos
sin cuentas de usuario
completamente estático
datos propios
experiencia elegante en móvil
diseño atemporal