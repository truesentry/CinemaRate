(function () {
  const $ = selector => document.querySelector(selector);
  const grid = $('#content-grid');
  const data = window.CinemaCatalog;
  const engine = window.CatalogSearch;
  const valid = Array.isArray(data) && data.every(item => ['id', 'title', 'ukTitle', 'genre', 'type', 'description'].every(key => typeof item[key] === 'string') && Number.isInteger(item.year));
  if (!valid || !engine) {
    $('#catalog-error').hidden = false; $('#catalog-controls').hidden = true;
    $('#catalog-status').textContent = ''; $('#clear-catalog').hidden = true;
    window.CinemaDiscovery = { search() {} }; return;
  }
  let state = engine.fromURL(location.href, data); let timer;
  const types = { all: 'Усе', movie: 'Фільми', series: 'Серіали', anime: 'Аніме' };
  const sortNames = { newest: 'Спочатку новіші', oldest: 'Спочатку старіші', 'name-asc': 'Назва: А → Я', 'name-desc': 'Назва: Я → А' };
  [...new Set(data.map(item => item.genre))].sort((a, b) => a.localeCompare(b, 'uk')).forEach(genre => { const option = document.createElement('option'); option.value = genre; option.textContent = genre; $('#catalog-genre').append(option); });
  function card(item) {
    const article = document.createElement('article'); article.className = 'movie-card'; article.dataset.id = item.id;
    const link = document.createElement('a'); link.href = `title.html?item=${encodeURIComponent(item.id)}`; link.setAttribute('aria-label', `Відкрити ${item.title}`);
    const art = document.createElement('div'); art.className = `poster catalog-art palette-${item.palette}`;
    if (typeof item.posterUrl === 'string' && /^\/api\/title-covers\/[a-f0-9-]{36}\.webp$/i.test(item.posterUrl)) { art.style.backgroundImage=`linear-gradient(0deg,#09090cf2 0%,#09090c12 72%),url("${item.posterUrl}")`;art.classList.add('has-cover-image'); }
    const orbit = document.createElement('span'); orbit.className = 'art-orbit'; orbit.setAttribute('aria-hidden', 'true');
    const title = document.createElement('strong'); title.textContent = item.title;
    const rating = document.createElement('span'); rating.className = 'card-score'; rating.textContent = '—';
    const summary = window.CinemaTitleRatings?.[item.id];
    if (summary?.averageScore != null) rating.textContent = `${summary.averageScore.toFixed(1)} ★`;
    art.append(orbit, title, rating);
    const name = document.createElement('h3'); name.textContent = item.ukTitle;
    const meta = document.createElement('p'); meta.textContent = item.year;
    const genre = document.createElement('span'); genre.className = 'type'; genre.textContent = item.genre; meta.append(genre);
    link.append(art, name, meta);
    const watchlist=document.createElement('button');watchlist.type='button';watchlist.className='watchlist-toggle watchlist-card-button';watchlist.dataset.watchlistTitle=item.id;watchlist.dataset.watchlistName=item.ukTitle;watchlist.dataset.addLabel='＋';watchlist.dataset.removeLabel='✓';watchlist.setAttribute('aria-label',`Додати «${item.ukTitle}» до Watchlist`);watchlist.textContent='＋';
    article.append(link,watchlist); return article;
  }
  function render(syncSearch = true) {
    const items = engine.select(data, state); grid.replaceChildren(...items.map(card));
    window.CinemaWatchlist?.paintAll();
    $('#catalog-status').textContent = `Знайдено ${items.length} із ${data.length}`;
    $('#catalog-empty').hidden = items.length > 0;
    $('#catalog-genre').value = state.genre; $('#catalog-sort').value = state.sort;
    if (syncSearch) $('#site-search').value = state.q;
    document.querySelectorAll('[data-catalog-type]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.catalogType === state.type)));
    const chips = $('#catalog-active'); chips.replaceChildren();
    const values = { q: state.q && `Пошук: ${state.q}`, type: state.type !== 'all' && types[state.type], genre: state.genre, sort: state.sort !== 'newest' && sortNames[state.sort] };
    Object.entries(values).filter(([, value]) => value).forEach(([key, label]) => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'catalog-chip'; button.textContent = `${label} ×`;
      button.setAttribute('aria-label', `Прибрати: ${label}`); button.dataset.filter = key;
      button.addEventListener('click', () => { immediate({ [key]: engine.defaults[key] }); }); chips.append(button);
    });
  }
  function apply(patch, mode = 'push', syncSearch = true) {
    clearTimeout(timer);
    state = engine.normalize({ ...state, ...patch }, data);
    const url = engine.toURL(location.href, state);
    if (url.href !== location.href) history[mode === 'replace' ? 'replaceState' : 'pushState'](null, '', url.href);
    render(syncSearch);
  }
  function immediate(patch) { apply({ q: $('#site-search').value, ...patch }); }
  $('#site-search').addEventListener('input', () => { clearTimeout(timer); const value = $('#site-search').value; timer = setTimeout(() => apply({ q: value }, 'replace', false), 200); });
  $('#catalog-genre').addEventListener('change', () => immediate({ genre: $('#catalog-genre').value }));
  $('#catalog-sort').addEventListener('change', () => immediate({ sort: $('#catalog-sort').value }));
  document.querySelectorAll('[data-catalog-type]').forEach(button => button.addEventListener('click', () => immediate({ type: button.dataset.catalogType })));
  document.querySelectorAll('[data-nav-type]').forEach(link => link.addEventListener('click', () => immediate({ type: link.dataset.navType })));
  document.querySelectorAll('[data-genre]').forEach(link => link.addEventListener('click', () => immediate(link.dataset.genre === 'anime' ? { type: 'anime' } : { genre: link.dataset.genre })));
  document.querySelectorAll('[data-clear-discovery]').forEach(button => button.addEventListener('click', () => { apply(engine.defaults); window.closeSearchSuggestions?.(); }));
  window.addEventListener('popstate', () => { clearTimeout(timer); state = engine.fromURL(location.href, data); render(); });
  window.CinemaDiscovery = { search(q, type = state.type) { apply({ q, type }); } };
  apply({}, 'replace');
  fetch('/api/title-ratings', { cache: 'no-store' }).then(response => response.ok ? response.json() : null).then(result => {
    if (!result?.ratings) return;
    window.CinemaTitleRatings = result.ratings;
    render(false);
  }).catch(() => {});
})();
