(() => {
  const $ = selector => document.querySelector(selector);
  const labels = { movie: {uk:'Фільм',en:'Movie'}, series: {uk:'Серіал',en:'TV series'}, anime: {uk:'Аніме',en:'Anime'} };
  const localeKey=()=>window.CinemaI18n?.language==='en'?'en':'uk';
  const plural = (value, forms) => { const n=value%100;const d=value%10;return forms[n>=11&&n<=14?2:d===1?0:d>=2&&d<=4?1:2]; };
  async function render(force = false) {
    $('#watchlist-error').hidden = true;
    $('#watchlist-status').textContent = localeKey()==='en'?'Loading your Watchlist…':'Завантажуємо список перегляду…';
    try {
      const items = await window.CinemaWatchlist.load(force);
      $('#watchlist-items').replaceChildren(...items.map(entry => {
        const title = entry.title;
        const row = document.createElement('article'); row.className = 'watchlist-row';
        const art = document.createElement('div'); art.className = `watchlist-poster palette-${title.palette}`; art.setAttribute('aria-hidden', 'true');
        if (typeof title.posterUrl === 'string' && /^\/api\/title-covers\/[a-f0-9-]{36}\.webp$/i.test(title.posterUrl)) {
          art.style.backgroundImage = `linear-gradient(0deg,#09090cf2 0%,#09090c12 72%),url("${title.posterUrl}")`;
          art.classList.add('has-cover-image');
        }
        const displayTitle = localeKey()==='en'?title.title:title.ukTitle;
        const posterTitle = document.createElement('span'); posterTitle.textContent = displayTitle; art.append(posterTitle);
        const link = document.createElement('a'); link.className = 'watchlist-title-link'; link.href = `title.html?item=${encodeURIComponent(title.id)}`;
        const name = document.createElement('strong'); name.textContent = displayTitle;
        const meta = document.createElement('span'); meta.textContent = `${labels[title.type][localeKey()]} · ${title.year} · ${window.CinemaI18n?.translate(title.genre)||title.genre}`;
        link.append(name, meta);
        const added = document.createElement('time'); added.className = 'watchlist-added'; added.dateTime = entry.addedAt; added.textContent = `${localeKey()==='en'?'Added':'Додано'} ${new Intl.DateTimeFormat(window.CinemaI18n?.locale||'uk-UA',{day:'numeric',month:'short',year:'numeric'}).format(new Date(entry.addedAt))}`;
        const button = document.createElement('button'); button.type = 'button'; button.className = 'watchlist-toggle watchlist-remove-button is-saved'; button.dataset.watchlistTitle = title.id; button.dataset.watchlistName = displayTitle; button.dataset.addLabel = '＋'; button.dataset.removeLabel = localeKey()==='en'?'Remove':'Прибрати'; button.setAttribute('aria-pressed','true'); button.textContent = button.dataset.removeLabel;
        row.append(art, link, added, button); return row;
      }));
      const empty = items.length === 0;
      $('#watchlist-empty').hidden = !empty;
      $('#watchlist-status').textContent = empty ? '' : localeKey()==='en'?`In your Watchlist: ${items.length} ${items.length===1?'title':'titles'}`:`У списку перегляду: ${items.length} ${plural(items.length,['тайтл','тайтли','тайтлів'])}`;
    } catch (error) {
      $('#watchlist-status').textContent = '';
      $('#watchlist-error-copy').textContent = error.message || 'Перевір з’єднання та спробуй ще раз.';
      $('#watchlist-error').hidden = false;
    }
  }
  document.addEventListener('cinemarate:watchlist', event => { if (!event.detail.saved) render(); });
  document.addEventListener('cinemarate:watchlist-restored', () => render());
  $('#watchlist-retry').addEventListener('click', () => render(true));
  document.addEventListener('cinemarate:language',()=>render());
  render();
})();
