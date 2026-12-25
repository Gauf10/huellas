// ========================================
// Huellas — App principal
// ========================================

import config from './config.js';
import { codigo, nombreImagen, rutaCita, slugAutor } from './links.mjs';

// --- Estado ---
const state = {
  quotes: [],
  history: [],
  historyIndex: -1,
  contextMode: false,
  contextBookId: null,
  timer: null,
  isTransitioning: false,
  isLoading: true,
};

// --- DOM refs ---
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const el = {
  quote: $('#quote'),
  attribution: $('#attribution'),
  background: $('#background'),
  footer: $('#footer'),
  settingsBtn: $('#settings-btn'),
  settingsPanel: $('#settings-panel'),
  settingsClose: $('#settings-close'),
  overlay: $('#overlay'),
  shareBtn: $('#share-btn'),
  linkBtn: $('#link-btn'),
  jpgBtn: $('#jpg-btn'),
  autoAdvance: $('#auto-advance'),
  animations: $('#animations'),
  showCover: $('#show-cover'),
  theme: $('#theme'),
  themeBtn: $('#theme-btn'),
  app: $('#app'),
};

// --- Inicialización ---
async function init() {
  applyConfig(config.settings);
  config.onChange(applyConfig);

  await loadIndex();

  setupSettingsUI();
  setupSettingsEvents();
  setupNavigation();
  setupShare();
  setupKeyboard();

  state.isLoading = false;

  if (state.quotes.length > 0) {
    const entry = citaDelLink();
    if (entry) {
      state.history.push(entry);
      state.historyIndex = 0;
      showQuote(entry, true);
    } else {
      showRandom(true);
    }
    startAutoAdvance();
  }
}

// --- Carga de datos ---
async function loadIndex() {
  try {
    const res = await fetch('books/index.json');
    const idx = await res.json();

    const allQuotes = [];
    for (const entry of idx) {
      try {
        const r = await fetch(`books/${entry.file}`);
        const book = await r.json();
        for (let i = 0; i < book.quotes.length; i++) {
          allQuotes.push({
            ...book,
            bookId: entry.file.replace('.json', ''),
            quoteIndex: i,
            quote: book.quotes[i],
          });
        }
      } catch (err) {
        console.warn(`Error cargando ${entry.file}:`, err);
      }
    }

    state.quotes = allQuotes;
  } catch (err) {
    console.error('Error cargando índice:', err);
  }
}

// --- Búsqueda de cita ---
function getCurrentQuote() {
  if (state.historyIndex >= 0 && state.historyIndex < state.history.length) {
    return state.history[state.historyIndex];
  }
  return null;
}

// --- Mostrar cita ---
function showQuote(entry, animate = true) {
  if (!entry || state.isTransitioning) return;

  // La barra de direcciones siempre tiene el link de la cita que se ve
  try { history.replaceState(null, '', linkDe(entry)); } catch { /* límite del navegador */ }

  const hasAnim = config.get('animations') && animate;

  if (hasAnim) {
    state.isTransitioning = true;
    el.quote.classList.add('fade-exit-active');
    el.attribution.classList.add('fade-exit-active');
  }

  const doShow = () => {
    const bookTitle = entry.title || '';
    const author = entry.author || '';
    const goodreads = entry.goodreads || '';
    const cover = entry.cover || '';

    // Quote
    el.quote.textContent = entry.quote;
    el.quote.classList.toggle('is-long', entry.quote.length > 160 && entry.quote.length <= 300);
    el.quote.classList.toggle('is-xlong', entry.quote.length > 300);

    // Attribution
    const authorSpan = document.createElement('span');
    authorSpan.className = 'attribution__author';
    authorSpan.textContent = author;

    const bookLink = document.createElement('a');
    bookLink.className = 'attribution__book';
    bookLink.textContent = bookTitle;
    if (goodreads) {
      bookLink.href = goodreads;
      bookLink.target = '_blank';
      bookLink.rel = 'noopener';
    }
    if (entry.bookId) {
      bookLink.dataset.bookId = entry.bookId;
      bookLink.addEventListener('click', (e) => {
        if (state.contextMode && state.contextBookId === entry.bookId) {
          e.preventDefault();
          exitContext();
        } else {
          e.preventDefault();
          enterContext(entry.bookId);
        }
      });
    }

    const contextHint = document.createElement('span');
    contextHint.className = 'attribution__context';
    if (state.contextMode && state.contextBookId === entry.bookId) {
      contextHint.textContent = 'Modo contexto — toca para salir';
    } else {
      contextHint.textContent = 'Toca para explorar este libro';
    }
    contextHint.addEventListener('click', () => {
      if (state.contextMode && state.contextBookId === entry.bookId) {
        exitContext();
      } else {
        enterContext(entry.bookId);
      }
    });

    el.attribution.innerHTML = '';
    if (cover) {
      const img = document.createElement('img');
      img.className = 'attribution__cover';
      img.src = cover; img.alt = '';
      img.onerror = () => img.remove();
      el.attribution.appendChild(img);
    }
    el.attribution.appendChild(authorSpan);
    el.attribution.appendChild(bookLink);
    el.attribution.appendChild(contextHint);

    // Background
    setBackground(cover && config.get('showCover') ? cover : '');

    if (hasAnim) {
      el.quote.classList.remove('fade-exit-active');
      el.attribution.classList.remove('fade-exit-active');
      el.quote.classList.add('fade-enter', 'fade-enter-active');
      el.attribution.classList.add('fade-enter', 'fade-enter-active');

      setTimeout(() => {
        el.quote.classList.remove('fade-enter', 'fade-enter-active');
        el.attribution.classList.remove('fade-enter', 'fade-enter-active');
        state.isTransitioning = false;
      }, 600);
    } else {
      state.isTransitioning = false;
    }
  };

  if (hasAnim) {
    setTimeout(doShow, 400);
  } else {
    doShow();
  }
}

// --- Navegación ---
function showRandom(animate = true) {
  if (state.quotes.length === 0) return;

  if (state.contextMode && state.contextBookId) {
    const contextQuotes = state.quotes.filter(q => q.bookId === state.contextBookId);
    if (contextQuotes.length > 0) {
      const idx = Math.floor(Math.random() * contextQuotes.length);
      const entry = contextQuotes[idx];
      state.history.push(entry);
      state.historyIndex = state.history.length - 1;
      showQuote(entry, animate);
      return;
    }
  }

  const idx = Math.floor(Math.random() * state.quotes.length);
  const entry = state.quotes[idx];
  state.history.push(entry);
  state.historyIndex = state.history.length - 1;
  showQuote(entry, animate);
}

function showNext(animate = true) {
  if (state.isLoading) return;

  if (state.contextMode && state.contextBookId) {
    const contextQuotes = state.quotes.filter(q => q.bookId === state.contextBookId);
    if (contextQuotes.length === 0) return;
    const current = getCurrentQuote();
    let nextIdx = 0;
    if (current) {
      const ci = contextQuotes.indexOf(current);
      if (ci >= 0 && ci < contextQuotes.length - 1) {
        nextIdx = ci + 1;
      }
    }
    const entry = contextQuotes[nextIdx];
    state.history.push(entry);
    state.historyIndex = state.history.length - 1;
    showQuote(entry, animate);
    return;
  }

  if (state.historyIndex < state.history.length - 1) {
    state.historyIndex++;
    showQuote(state.history[state.historyIndex], animate);
  } else {
    showRandom(animate);
  }
}

function showPrev(animate = true) {
  if (state.isLoading || state.historyIndex <= 0) return;

  if (state.contextMode && state.contextBookId) {
    const contextQuotes = state.quotes.filter(q => q.bookId === state.contextBookId);
    if (contextQuotes.length === 0) return;
    const current = getCurrentQuote();
    let prevIdx = contextQuotes.length - 1;
    if (current) {
      const ci = contextQuotes.indexOf(current);
      if (ci > 0) {
        prevIdx = ci - 1;
      }
    }
    const entry = contextQuotes[prevIdx];
    state.history.push(entry);
    state.historyIndex = state.history.length - 1;
    showQuote(entry, animate);
    return;
  }

  state.historyIndex--;
  showQuote(state.history[state.historyIndex], animate);
}

// --- Modo contexto ---
function enterContext(bookId) {
  state.contextMode = true;
  state.contextBookId = bookId;
  const book = state.quotes.find(q => q.bookId === bookId);
  if (book) {
    const contextQuotes = state.quotes.filter(q => q.bookId === bookId);
    const entry = contextQuotes[0];
    state.history.push(entry);
    state.historyIndex = state.history.length - 1;
    showQuote(entry, true);
    showToast(`Explorando: ${book.title}`);
  }
}

function exitContext() {
  state.contextMode = false;
  state.contextBookId = null;
  showToast('Modo aleatorio');
  showRandom(true);
}

// --- Auto-avance ---
function startAutoAdvance() {
  stopAutoAdvance();
  const interval = config.get('autoAdvance');
  if (interval > 0) {
    state.timer = setInterval(() => showNext(true), interval * 1000);
  }
}

function stopAutoAdvance() {
  if (state.timer) {
    clearInterval(state.timer);
    state.timer = null;
  }
}

function restartAutoAdvance() {
  stopAutoAdvance();
  startAutoAdvance();
}

// --- Link de cada cita ---
const BASE = new URL('.', document.baseURI);
const linkDe = (entry) => new URL(rutaCita(entry.author, entry.quote), BASE).href;

/** La cita del link con el que se entró. Si ya no está, otra del mismo autor. */
function citaDelLink() {
  const [autor, cod] = location.pathname.slice(BASE.pathname.length).replace(/\.html$/, '').split('/');
  if (!autor || autor === 'index') return null;
  const suyas = state.quotes.filter((q) => slugAutor(q.author) === autor);
  const exacta = suyas.find((q) => codigo(q.quote) === cod);
  if (exacta) return exacta;
  if (cod) showToast(suyas.length ? 'Esa cita ya no está. Va otra del mismo autor' : 'Esa cita ya no está');
  return suyas[Math.floor(Math.random() * suyas.length)] || null;
}

async function copiar(texto, aviso) {
  try { await navigator.clipboard.writeText(texto); showToast(aviso); } catch { showToast('No se pudo copiar'); }
}

// --- Imagen de la cita ---
async function dibujarCita(entry) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  // Imagen vertical estilo Manifiesto (claro u oscuro)
  canvas.width = 1080; canvas.height = 1920;
  const W = canvas.width, H = canvas.height, P = 110;
  const dark = config.get('theme') === 'dark';
  const C = { bg: dark ? '#1A1A1A' : '#F5F2EC', fg: dark ? '#F5F2EC' : '#1A1A1A', sub: dark ? '#b9b3a8' : '#5f5a52', t: '#27D3CC' };
  await document.fonts?.ready;
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  let coverImg = null;
  if (entry.cover) {
    try {
      coverImg = new Image(); coverImg.crossOrigin = 'anonymous'; coverImg.src = entry.cover;
      await new Promise((res, rej) => { coverImg.onload = res; coverImg.onerror = rej; setTimeout(rej, 3000); });
    } catch { coverImg = null; }
  }
  if (dark && coverImg && config.get('showCover')) {
    ctx.save(); ctx.globalAlpha = 0.3; ctx.filter = 'blur(60px)';
    ctx.drawImage(coverImg, -W * 0.15, -H * 0.1, W * 1.3, H * 1.2); ctx.restore();
  }
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.t; ctx.font = '400 260px "Archivo Black"'; ctx.fillText('“', P - 14, 470);
  const len = entry.quote.length;
  let fs = len > 300 ? 50 : len > 160 ? 62 : 80;
  let lines, lh;
  ctx.fillStyle = C.fg;
  for (;; fs -= 4) { // si la cita es muy larga, se achica hasta que entre arriba de la ficha
    ctx.font = `400 ${fs}px "Archivo Black"`;
    lines = wrapText(ctx, entry.quote, W - P * 2);
    lh = fs * 1.14;
    if (560 + lines.length * lh < H - 380 || fs <= 26) break;
  }
  lines.forEach((ln, i) => ctx.fillText(ln, P, 560 + i * lh));
  const by = H - 330;
  if (coverImg) { ctx.drawImage(coverImg, P, by, 120, 180); }
  const tx = coverImg ? P + 150 : P;
  ctx.fillStyle = C.fg; ctx.font = '600 40px "Archivo"'; ctx.fillText(ajustar(ctx, entry.title, W - P - tx), tx, by + 70);
  ctx.fillStyle = C.sub; ctx.font = '400 34px "Archivo"'; ctx.fillText(ajustar(ctx, entry.author || '', W - P - tx), tx, by + 120);
  ctx.fillStyle = C.t; ctx.font = '400 30px "Archivo Black"'; ctx.fillText('gaufgang.com/huellas', P, H - 80);
  return canvas;
}

async function archivoCita(entry) {
  const canvas = await dibujarCita(entry);
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.93));
  if (!blob) throw new Error('No se pudo crear la imagen');
  return new File([blob], nombreImagen(entry), { type: 'image/jpeg' });
}

async function bajarJpg() {
  const entry = getCurrentQuote();
  if (!entry) return;
  try {
    const file = await archivoCita(entry);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    showToast('Imagen descargada');
  } catch {
    showToast('No se pudo bajar la imagen');
  }
}

// --- Compartir ---
async function handleShare() {
  const entry = getCurrentQuote();
  if (!entry) return;
  const text = `"${entry.quote}" — ${entry.author}, ${entry.title}\n${linkDe(entry)}`;
  try {
    const shareData = { title: 'Huellas', text, files: [await archivoCita(entry)] };
    if (navigator.share && navigator.canShare?.(shareData)) {
      await navigator.share(shareData);
      return;
    }
  } catch (err) {
    if (err?.name === 'AbortError') return;
  }
  fallbackShare(text);
}

function fallbackShare(text) {
  if (navigator.share) navigator.share({ title: 'Huellas', text }).catch(() => {});
  else copiar(text, 'Cita y link copiados');
}

/** Recorta con … lo que no entra en el ancho */
function ajustar(ctx, texto, ancho) {
  if (ctx.measureText(texto).width <= ancho) return texto;
  let t = texto;
  while (t && ctx.measureText(t + '…').width > ancho) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// --- Toast ---
let toastEl = null;
let toastTimer = null;

function showToast(msg) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'toast';
    document.body.appendChild(toastEl);
  }

  clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.classList.add('toast--visible');
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('toast--visible');
  }, 2000);
}

// --- Config ---
function applyConfig(settings) {
  const dark = settings.theme === 'dark';
  document.body.classList.toggle('theme-dark', dark);
  if (el.themeBtn) {
    el.themeBtn.setAttribute('aria-pressed', String(dark));
    el.themeBtn.setAttribute('aria-label', dark ? 'Cambiar a fondo claro' : 'Cambiar a fondo oscuro');
  }
  if (el.theme) el.theme.value = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1A1A1A' : '#F5F2EC');

  if (settings.animations) {
    document.body.classList.remove('no-animations');
  } else {
    document.body.classList.add('no-animations');
  }

  if (settings.showCover) {
    document.body.classList.remove('no-cover');
    const entry = getCurrentQuote();
    setBackground(entry && entry.cover ? entry.cover : '');
  } else {
    document.body.classList.add('no-cover');
    setBackground('');
  }

  restartAutoAdvance();
}

function setupSettingsUI() {
  if (el.theme) el.theme.value = config.get('theme') || 'light';
  el.autoAdvance.value = String(config.get('autoAdvance'));
  el.animations.checked = config.get('animations');
  el.showCover.checked = config.get('showCover');
}

function setupSettingsEvents() {
  el.theme?.addEventListener('change', () => config.set('theme', el.theme.value));
  el.themeBtn?.addEventListener('click', (e) => { e.stopPropagation(); config.set('theme', config.get('theme') === 'dark' ? 'light' : 'dark'); });
  el.settingsBtn.addEventListener('click', openSettings);
  el.settingsClose.addEventListener('click', closeSettings);
  el.overlay.addEventListener('click', closeSettings);

  el.autoAdvance.addEventListener('change', () => {
    config.set('autoAdvance', parseInt(el.autoAdvance.value, 10));
  });

  el.animations.addEventListener('change', () => {
    config.set('animations', el.animations.checked);
  });

  el.showCover.addEventListener('change', () => {
    config.set('showCover', el.showCover.checked);
  });
}

function openSettings() {
  el.settingsPanel.classList.add('settings-panel--open');
  el.overlay.classList.add('overlay--visible');
}

function closeSettings() {
  el.settingsPanel.classList.remove('settings-panel--open');
  el.overlay.classList.remove('overlay--visible');
}

// --- Navegación táctil ---
function setupNavigation() {
  const leftZone = document.createElement('div');
  leftZone.className = 'tap-zone tap-zone--left';
  leftZone.addEventListener('click', () => showPrev(true));

  const rightZone = document.createElement('div');
  rightZone.className = 'tap-zone tap-zone--right';
  rightZone.addEventListener('click', () => showNext(true));

  document.body.appendChild(leftZone);
  document.body.appendChild(rightZone);
}

// --- Teclado ---
function setupKeyboard() {
  document.addEventListener('keydown', (e) => {
    if (el.settingsPanel.classList.contains('settings-panel--open')) {
      if (e.key === 'Escape') closeSettings();
      return;
    }

    switch (e.key) {
      case 'ArrowRight':
      case ' ': showNext(true); e.preventDefault(); break;
      case 'ArrowLeft': showPrev(true); e.preventDefault(); break;
      case 's':
      case 'S': handleShare(); break;
      case 'Escape': if (state.contextMode) exitContext(); break;
    }
  });
}

// --- Compartir ---
function setupShare() {
  el.shareBtn.addEventListener('click', handleShare);
  el.jpgBtn.addEventListener('click', bajarJpg);
  el.linkBtn.addEventListener('click', () => {
    const entry = getCurrentQuote();
    if (entry) copiar(linkDe(entry), 'Link copiado');
  });
}

// --- Iniciar ---
document.addEventListener('DOMContentLoaded', init);


// Fondo con fundido cruzado: dos capas; la nueva aparece mientras la anterior se va.
// Se espera a que la imagen cargue para que nunca haya un corte en negro.
let _bgCurrent = '';
function setBackground(url) {
  if (url === _bgCurrent) return;
  _bgCurrent = url;
  const layers = [document.getElementById('background'), document.getElementById('background2')];
  const shown = layers.find(l => l.classList.contains('background--visible'));
  const next = layers.find(l => l !== shown) || layers[0];
  if (!url) { layers.forEach(l => l.classList.remove('background--visible')); return; }
  const img = new Image();
  img.onload = img.onerror = () => {
    if (_bgCurrent !== url) return;
    next.style.backgroundImage = `url(${url})`;
    next.classList.add('background--visible');
    if (shown) shown.classList.remove('background--visible');
  };
  img.src = url;
}
