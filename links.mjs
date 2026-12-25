// URL corta de cada cita: gaufgang.com/huellas/<autor>/<código>
// La usan la web (app.js) y el importador. El código sale del texto de la cita:
// no cambia al agregar, sacar u ordenar otras. Si se corrige el texto, cambia.
const plano = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function slug(texto, max = 60) {
  const s = plano(texto).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return s.length <= max ? s : s.slice(0, max + 1).replace(/-[^-]*$/, '').slice(0, max);
}

/** Primer autor, sin iniciales sueltas: "Ursula K. Le Guin" → ursula-le-guin */
export function slugAutor(autor) {
  const s = slug(String(autor || '').split(/[,;&/]| y | and /)[0]);
  return s.split('-').filter((p) => p.length > 1).join('-') || s || 'anonimo';
}

export function codigo(cita) {
  let h = 0x811c9dc5;
  for (const c of plano(cita).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0;
  return (h % 36 ** 5).toString(36).padStart(5, '0');
}

export const rutaCita = (autor, cita) => `${slugAutor(autor)}/${codigo(cita)}`;

/** Título sin subtítulo ni aclaraciones, para nombrar archivos */
export const slugTitulo = (titulo) => slug(String(titulo || '').replace(/\(.*?\)/g, '').replace(/^(.{12,}?):.*$/, '$1'), 40);

export const nombreImagen = (e) => ['huellas', slugAutor(e.author), slugTitulo(e.title), codigo(e.quote)].filter(Boolean).join('_') + '.jpg';
