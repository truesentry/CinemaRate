(() => {
  const feature = document.querySelector('#hero-feature');
  if (!feature || !Array.isArray(window.CinemaCatalog)) return;
  const carousel = document.querySelector('.hero-layout');
  const labels = { movie: 'ФІЛЬМ', series: 'СЕРІАЛ', anime: 'АНІМЕ' };
  const featuredIds = ['dune-2', 'demon-slayer', 'interstellar', 'attack-on-titan', 'death-note'];
  const titles = featuredIds.map(id => CinemaCatalog.find(item => item.id === id)).filter(Boolean);
  if (!titles.length) return;
  const backdrops = {
    'dune-2': 'url("https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=2000&q=85")',
    'demon-slayer': 'url("https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=2000&q=85")',
    interstellar: 'url("https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=2000&q=85")',
    'attack-on-titan': 'url("https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=2000&q=85")',
    'death-note': 'url("https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=2000&q=85")'
  };
  const featureTitle = document.querySelector('#hero-title');
  const nextList = document.querySelector('#hero-next-list');
  const pagination = document.querySelector('#hero-pagination');
  const posterArt = document.querySelector('#hero-poster-art');
  const watchButton = document.querySelector('#hero-watchlist');
  let index = 0;
  let hovering = false;
  let focusing = false;
  let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduced-motion');
  const displayTitle = item => window.CinemaI18n?.titleName(item) || item.ukTitle;
  const typeLabel = type => window.CinemaI18n?.translate(labels[type] || 'ТАЙТЛ') || labels[type] || 'ТАЙТЛ';

  function titleLink(item) { return `title.html?item=${encodeURIComponent(item.id)}`; }
  function renderPagination() {
    pagination.replaceChildren(...titles.map((item, slideIndex) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'hero-pagination-dot';
      button.setAttribute('aria-label', (window.CinemaI18n?.language === 'en' ? 'Show ' : 'Показати ') + displayTitle(item));
      button.setAttribute('aria-pressed', String(slideIndex === index));
      button.addEventListener('click', () => show(slideIndex));
      return button;
    }));
  }
  function renderUpNext() {
    const count = Math.min(3, titles.length - 1);
    const upcoming = Array.from({ length: count }, (_, offset) => (index + offset + 1) % titles.length);
    nextList.replaceChildren(...upcoming.map(slideIndex => {
      const item = titles[slideIndex];
      const button = document.createElement('button'); button.type = 'button'; button.className = 'hero-next-card';
      button.addEventListener('click', () => show(slideIndex));
      const art = document.createElement('span'); art.className = `hero-next-art palette-${item.palette}`;
      if (typeof item.posterUrl === 'string' && /^\/api\/title-covers\/[a-f0-9-]{36}\.webp$/i.test(item.posterUrl)) art.style.backgroundImage=`linear-gradient(0deg,#09090cf2 0%,#09090c12 72%),url("${item.posterUrl}")`;
      const artName = document.createElement('strong'); artName.textContent = displayTitle(item); art.append(artName);
      const copy = document.createElement('span'); copy.className = 'hero-next-copy';
      const name = document.createElement('strong'); name.textContent = displayTitle(item);
      const meta = document.createElement('span'); meta.textContent = `${item.year} · ${typeLabel(item.type)}`;
      const action = document.createElement('span'); action.className = 'hero-next-action'; action.textContent = 'Переглянути →';
      copy.append(name, meta, action); button.append(art, copy); return button;
    }));
  }
  function show(nextIndex) {
    index = (nextIndex + titles.length) % titles.length;
    const item = titles[index];
    const url = titleLink(item);
    const posterUrl=typeof item.posterUrl==='string'&&/^\/api\/title-covers\/[a-f0-9-]{36}\.webp$/i.test(item.posterUrl)?item.posterUrl:null;
    const still = item.stillPhotos?.find(url => /^\/api\/title-stills\/[a-f0-9-]{36}\.webp$/i.test(url));
    feature.style.setProperty('--hero-image', still ? 'url("' + still + '")' : posterUrl ? `url("${posterUrl}")` : backdrops[item.id] || 'none');
    feature.classList.remove('is-changing');
    void feature.offsetWidth;
    if (!paused) feature.classList.add('is-changing');
    document.querySelector('#hero-kicker').textContent = `${window.CinemaI18n?.language==='en'?'CINEMARATE PICK':'ВИБІР CINEMARATE'} · ${typeLabel(item.type)}`;
    featureTitle.textContent = displayTitle(item);
    const meta = document.querySelector('#hero-meta');
    meta.replaceChildren(...[String(item.year), typeLabel(item.type), window.CinemaI18n?.translate(item.genre) || item.genre].map(value => {
      const tag = document.createElement('span'); tag.textContent = value; return tag;
    }));
    document.querySelector('#hero-description').textContent = window.CinemaI18n?.titleDescription(item) || item.description;
    document.querySelector('#hero-details').href = url;
    document.querySelector('#hero-poster').href = url;
    document.querySelector('#hero-poster').setAttribute('aria-label', (window.CinemaI18n?.language === 'en' ? 'Open ' : 'Відкрити ') + displayTitle(item));
    posterArt.className = `hero-poster-art palette-${item.palette}`;
    if(posterUrl)posterArt.style.backgroundImage=`linear-gradient(0deg,#09090cf2 0%,#09090c12 72%),url("${posterUrl}")`;else posterArt.style.removeProperty('background-image');
    document.querySelector('#hero-poster-title').textContent = displayTitle(item);
    watchButton.dataset.watchlistTitle = item.id;
    watchButton.dataset.watchlistName = displayTitle(item);
    watchButton.setAttribute('data-add-label', window.CinemaI18n?.language==='en'?'＋ Watchlist':'＋ До списку');
    watchButton.setAttribute('data-remove-label', window.CinemaI18n?.language==='en'?'✓ In Watchlist':'✓ У списку');
    document.querySelector('#hero-slide-count').textContent = `${String(index + 1).padStart(2, '0')} / ${String(titles.length).padStart(2, '0')}`;
    renderPagination(); renderUpNext();
    window.CinemaWatchlist?.paintAll();
  }
  document.querySelector('#hero-previous').addEventListener('click', () => show(index - 1));
  document.querySelector('#hero-next').addEventListener('click', () => show(index + 1));
  carousel.addEventListener('pointerenter', () => { hovering = true; });
  carousel.addEventListener('pointerleave', () => { hovering = false; });
  carousel.addEventListener('focusin', () => { focusing = true; });
  carousel.addEventListener('focusout', event => { if (!carousel.contains(event.relatedTarget)) focusing = false; });
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  motionPreference.addEventListener?.('change', event => { paused = event.matches || document.documentElement.classList.contains('reduced-motion'); });
  window.addEventListener('cinemarate:preferences', event => { paused = Boolean(event.detail?.reducedMotion || motionPreference.matches); });
  document.addEventListener('cinemarate:language',()=>{renderPagination();show(index);});
  show(0);
  window.setInterval(() => { if (!paused && !hovering && !focusing && !document.hidden) show(index + 1); }, 8500);
})();
