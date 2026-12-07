(() => {
  const $ = selector => document.querySelector(selector);
  const labels = { movie: {uk:'Фільм',en:'Movie'}, series: {uk:'Серіал',en:'TV series'}, anime: {uk:'Аніме',en:'Anime'} };
  const plural = (value, forms) => { const n=value%100;const d=value%10;return forms[n>=11&&n<=14?2:d===1?0:d>=2&&d<=4?1:2]; };
  const displayTitle = title => window.CinemaI18n?.titleName(title) || title.ukTitle;
  let ratings = {};
  async function load() {
    $('#top-error').hidden = true;
    $('#top-status').textContent = 'Завантажуємо рейтинг…';
    try {
      const response = await fetch('/api/title-ratings', { cache: 'no-store' });
      if (!response.ok) throw new Error('Не вдалося отримати оцінки.');
      const data = await response.json(); ratings = data.ratings || {};
      render();
    } catch {
      $('#top-status').textContent = '';
      $('#top-error').hidden = false;
    }
  }
  function render() {
    const type = $('#top-type').value;
    const ranked = window.CinemaCatalog.map(title => ({ title, rating: ratings[title.id] }))
      .filter(({ title, rating }) => (!type || type === 'all' || title.type === type) && rating?.released && Number.isFinite(rating.averageScore) && rating.ratingCount > 0)
      .sort((a, b) => b.rating.averageScore - a.rating.averageScore || b.rating.ratingCount - a.rating.ratingCount || a.title.ukTitle.localeCompare(b.title.ukTitle, 'uk'))
      .slice(0, 250);
    $('#top-list').replaceChildren(...ranked.map(({ title, rating }, index) => {
      const row = document.createElement('article'); row.className = 'top-row';
      const rank = document.createElement('strong'); rank.className = 'top-rank'; rank.textContent = String(index + 1).padStart(2, '0');
      const art = document.createElement('div'); art.className = `top-poster palette-${title.palette}`; art.setAttribute('aria-hidden', 'true');
      if (typeof title.posterUrl === 'string' && /^\/api\/title-covers\/[a-f0-9-]{36}\.webp$/i.test(title.posterUrl)) {
        art.style.backgroundImage = `linear-gradient(0deg,#09090cf2 0%,#09090c12 72%),url("${title.posterUrl}")`;
        art.classList.add('has-cover-image');
      }
      const posterTitle = document.createElement('span'); posterTitle.textContent = displayTitle(title); art.append(posterTitle);
      const link = document.createElement('a'); link.className = 'top-title-link'; link.href = `title.html?item=${encodeURIComponent(title.id)}`;
      const name = document.createElement('strong'); name.textContent = displayTitle(title);
      const meta = document.createElement('span'); meta.textContent = `${labels[title.type][window.CinemaI18n?.language==='en'?'en':'uk']} · ${title.year} · ${window.CinemaI18n?.translate(title.genre)||title.genre}`;
      link.append(name, meta);
      const ratingBox = document.createElement('div'); ratingBox.className = 'top-rating';
      const score = document.createElement('strong'); score.textContent = `${rating.averageScore.toFixed(1)} ★`;
      const count = document.createElement('span'); count.textContent = window.CinemaI18n?.language==='en'?`${rating.ratingCount} ${rating.ratingCount===1?'rating':'ratings'}`:`${rating.ratingCount} ${plural(rating.ratingCount,['оцінка','оцінки','оцінок'])}`;
      ratingBox.append(score, count);
      const watch = document.createElement('button'); watch.type = 'button'; watch.className = 'watchlist-toggle top-watchlist-button'; watch.dataset.watchlistTitle = title.id; watch.dataset.watchlistName = displayTitle(title); watch.dataset.addLabel = '＋'; watch.dataset.removeLabel = '−'; watch.textContent = '＋'; watch.setAttribute('aria-label', window.CinemaI18n?.language==='en'?`Add “${displayTitle(title)}” to Watchlist`:`Додати «${displayTitle(title)}» до списку перегляду`);
      row.append(rank, art, link, ratingBox, watch); return row;
    }));
    window.CinemaWatchlist?.paintAll();
    $('#top-status').textContent = ranked.length ? (window.CinemaI18n?.language==='en'?`Showing ${ranked.length} titles · the ranking updates as new ratings come in`:`Показано ${ranked.length} ${plural(ranked.length,['тайтл','тайтли','тайтлів'])} · рейтинг оновлюється разом із новими оцінками`) : '';
    $('#top-empty').hidden = ranked.length > 0;
  }
  $('#top-type').addEventListener('change', render);
  $('#top-retry').addEventListener('click', load);
  document.addEventListener('cinemarate:language',render);
  load();
})();
