(function (root) {
  const defaults = { q: '', type: 'all', genre: '', sort: 'newest' };
  const sorts = ['newest', 'oldest', 'name-asc', 'name-desc'];
  const collator = new Intl.Collator('uk', { sensitivity: 'base', numeric: true });
  function text(value) { return String(value ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').replace(/[’ʼ‘]/g, "'").toLocaleLowerCase('uk'); }
  function normalize(input, items) {
    const genres = new Set(items.map(item => item.genre));
    return {
      q: String(input.q || '').normalize('NFKC').trim().replace(/\s+/g, ' ').slice(0, 200),
      type: ['all', 'movie', 'series', 'anime'].includes(input.type) ? input.type : 'all',
      genre: genres.has(input.genre) ? input.genre : '',
      sort: sorts.includes(input.sort) ? input.sort : 'newest'
    };
  }
  function select(items, input) {
    const state = normalize(input, items); const q = text(state.q);
    const compareName = (a, b) => collator.compare(a.ukTitle, b.ukTitle) || a.id.localeCompare(b.id);
    return items.filter(item => (state.type === 'all' || item.type === state.type) && (!state.genre || item.genre === state.genre) &&
      (!q || [item.title, item.ukTitle, item.description].some(value => text(value).includes(q))))
      .sort((a, b) => state.sort === 'oldest' ? a.year - b.year || compareName(a, b) : state.sort === 'name-asc' ? compareName(a, b) : state.sort === 'name-desc' ? -collator.compare(a.ukTitle, b.ukTitle) || a.id.localeCompare(b.id) : b.year - a.year || compareName(a, b));
  }
  function fromURL(url, items) { return normalize(Object.fromEntries(new URL(url).searchParams), items); }
  function toURL(url, state) {
    const result = new URL(url);
    Object.keys(defaults).forEach(key => { if (state[key] === defaults[key]) result.searchParams.delete(key); else result.searchParams.set(key, state[key]); });
    return result;
  }
  const api = { defaults, text, normalize, select, fromURL, toURL };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.CatalogSearch = api;
})(globalThis);
