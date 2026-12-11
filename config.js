// ========================================
// Huellas — Configuración
// ========================================

const DEFAULTS = {
  autoAdvance: 0,
  animations: true,
  showCover: true,
  theme: 'light',
};

const STORAGE_KEY = 'huellas:config';

class Config {
  constructor() {
    this.settings = { ...DEFAULTS };
    this.listeners = [];
    this._load();
  }

  _load() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        Object.assign(this.settings, DEFAULTS, parsed);
      }
    } catch {
      this.settings = { ...DEFAULTS };
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // localStorage may be full or unavailable
    }
    this._notify();
  }

  get(key) {
    return this.settings[key];
  }

  set(key, value) {
    this.settings[key] = value;
    this.save();
  }

  reset() {
    this.settings = { ...DEFAULTS };
    this.save();
  }

  onChange(fn) {
    this.listeners.push(fn);
  }

  _notify() {
    for (const fn of this.listeners) {
      fn(this.settings);
    }
  }
}

const config = new Config();
export default config;
