// Runs in the game frame before the first original script.
(() => {
  const chapterOne = new Set(['village','forest','ruins','annex','seal',
    'field_meadow','field_river','field_deep','field_cave','field_falls',
    'field_dungeon_hall','field_dungeon_key','field_dungeon_tool','field_dungeon_vault']);
  window.templePreviewPortraitAllowed = () => typeof area === 'undefined' || chapterOne.has(area);
  const prefix = 'temple-portrait-preview:';
  const memory = new Map();
  let storage;
  try {storage = window.localStorage;} catch {}
  const keys = () => storage ? Array.from({length: storage.length}, (_, i) => storage.key(i))
    .filter(key => key?.startsWith(prefix)).map(key => key.slice(prefix.length)) : [...memory.keys()];
  const scopedStorage = {
    get length() {return keys().length;},
    key(i) {return keys()[i] ?? null;},
    getItem(k) {return storage ? storage.getItem(prefix + k) : memory.get(String(k)) ?? null;},
    setItem(k, v) {if (storage) storage.setItem(prefix + k, v); else memory.set(String(k), String(v));},
    removeItem(k) {if (storage) storage.removeItem(prefix + k); else memory.delete(String(k));},
    clear() {for (const k of keys()) this.removeItem(k);}
  };
  Object.defineProperty(window, 'localStorage', {value: scopedStorage});
})();
