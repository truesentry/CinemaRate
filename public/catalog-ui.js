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
  const displayTitle = item => window.CinemaI18n?.titleName(item) || item.ukTitle;
  const types = { all: {uk:'Усе',en:'All'}, movie: {uk:'Фільми',en:'Movies'}, series: {uk:'Серіали',en:'TV shows'}, anime: {uk:'Аніме',en:'Anime'} };
  const sortNames = { newest: {uk:'Спочатку новіші',en:'Newest first'}, oldest: {uk:'Спочатку старіші',en:'Oldest first'}, 'name-asc': {uk:'Назва: А → Я',en:'Title: A → Z'}, 'name-desc': {uk:'Назва: Я → А',en:'Title: Z → A'} };
  const localeKey=()=>window.CinemaI18n?.language==='en'?'en':'uk';
  const typeLabel=type=>types[type]?.[localeKey()]||type;
  const sortLabel=sort=>sortNames[sort]?.[localeKey()]||sort;
  function renderGenres() {
    const select = $('#catalog-genre');
    const label = genre => window.CinemaI18n?.translate(genre) || genre;
    const options = [...new Set(data.map(item => item.genre))]
      .sort((a,b) => label(a).localeCompare(label(b),localeKey()))
      .map(genre => new Option(label(genre),genre));
    select.replaceChildren(select.options[0], ...options);
  }
  renderGenres();
  function card(item) {
    const article = document.createElement('article'); article.className = 'movie-card'; article.dataset.id = item.id;
    const link = document.createElement('a'); link.href = `title.html?item=${encodeURIComponent(item.id)}`; link.setAttribute('aria-label', window.CinemaI18n?.language==='en'?`Open ${displayTitle(item)}`:`Відкрити ${displayTitle(item)}`);
    const art = document.createElement('div'); art.className = `poster catalog-art palette-${item.palette}`;
    if (typeof item.posterUrl === 'string' && /^\/api\/title-covers\/[a-f0-9-]{36}\.webp$/i.test(item.posterUrl)) { art.style.backgroundImage=`linear-gradient(0deg,#09090cf2 0%,#09090c12 72%),url("${item.posterUrl}")`;art.classList.add('has-cover-image'); }
    const orbit = document.createElement('span'); orbit.className = 'art-orbit'; orbit.setAttribute('aria-hidden', 'true');
    const title = document.createElement('strong'); title.textContent = displayTitle(item);
    const rating = document.createElement('span'); rating.className = 'card-score';
    const summary = window.CinemaTitleRatings?.[item.id];
    art.append(orbit, title);
    if (summary?.averageScore != null) { rating.textContent = `${summary.averageScore.toFixed(1)} ★`; art.append(rating); }
    const name = document.createElement('h3'); name.textContent = displayTitle(item);
    const meta = document.createElement('p'); meta.textContent = item.year;
    const genre = document.createElement('span'); genre.className = 'type'; genre.textContent = window.CinemaI18n?.translate(item.genre)||item.genre; meta.append(genre);
    link.append(art, name, meta);
    const watchlist=document.createElement('button');watchlist.type='button';watchlist.className='watchlist-toggle watchlist-card-button';watchlist.dataset.watchlistTitle=item.id;watchlist.dataset.watchlistName=displayTitle(item);watchlist.dataset.addLabel='＋';watchlist.dataset.removeLabel='−';watchlist.setAttribute('aria-label',window.CinemaI18n?.language==='en'?`Add “${displayTitle(item)}” to Watchlist`:`Додати «${displayTitle(item)}» до списку перегляду`);watchlist.textContent='＋';
    article.append(link,watchlist); return article;
  }
  function render(syncSearch = true) {
    const items = engine.select(data, state, localeKey()); grid.replaceChildren(...items.map(card));
    window.CinemaWatchlist?.paintAll();
    $('#catalog-status').textContent = window.CinemaI18n?.language==='en'?`Found ${items.length} of ${data.length}`:`Знайдено ${items.length} із ${data.length}`;
    $('#catalog-empty').hidden = items.length > 0;
    $('#catalog-genre').value = state.genre; $('#catalog-sort').value = state.sort;
    if (syncSearch) $('#site-search').value = state.q;
    document.querySelectorAll('[data-catalog-type]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.catalogType === state.type)));
    const chips = $('#catalog-active'); chips.replaceChildren();
    const values = { q: state.q && `${localeKey()==='en'?'Search':'Пошук'}: ${state.q}`, type: state.type !== 'all' && typeLabel(state.type), genre: state.genre && (window.CinemaI18n?.translate(state.genre)||state.genre), sort: state.sort !== 'newest' && sortLabel(state.sort) };
    Object.entries(values).filter(([, value]) => value).forEach(([key, label]) => {
      const button = document.createElement('button'); button.type = 'button'; button.className = 'catalog-chip'; button.textContent = `${label} ×`;
      button.setAttribute('aria-label', localeKey()==='en'?`Remove: ${label}`:`Прибрати: ${label}`); button.dataset.filter = key;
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
  document.addEventListener('cinemarate:language',()=>{ renderGenres(); render(false); });
  window.addEventListener('popstate', () => { clearTimeout(timer); state = engine.fromURL(location.href, data); render(); });
  window.CinemaDiscovery = { search(q, type = state.type) { apply({ q, type }); } };
  apply({}, 'replace');
  fetch('/api/title-ratings', { cache: 'no-store' }).then(response => response.ok ? response.json() : null).then(result => {
    if (!result?.ratings) return;
    window.CinemaTitleRatings = result.ratings;
    render(false);
  }).catch(() => {});
})();
