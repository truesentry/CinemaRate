(() => {
  const $ = selector => document.querySelector(selector);
  const labels = { movie: 'Фільм', series: 'Серіал', anime: 'Аніме' };
  const plural = (value, forms) => { const n=value%100;const d=value%10;return forms[n>=11&&n<=14?2:d===1?0:d>=2&&d<=4?1:2]; };
  async function render(force = false) {
    $('#watchlist-error').hidden = true;
    $('#watchlist-status').textContent = 'Завантажуємо Watchlist…';
    try {
      const items = await window.CinemaWatchlist.load(force);
      $('#watchlist-items').replaceChildren(...items.map(entry => {
        const title = entry.title;
        const row = document.createElement('article'); row.className = 'watchlist-row';
        const art = document.createElement('div'); art.className = `watchlist-poster palette-${title.palette}`;
        const posterTitle = document.createElement('span'); posterTitle.textContent = title.title; art.append(posterTitle);
        const link = document.createElement('a'); link.className = 'watchlist-title-link'; link.href = `title.html?item=${encodeURIComponent(title.id)}`;
        const name = document.createElement('strong'); name.textContent = title.ukTitle;
        const meta = document.createElement('span'); meta.textContent = `${labels[title.type]} · ${title.year} · ${title.genre}`;
        link.append(name, meta);
        const added = document.createElement('time'); added.className = 'watchlist-added'; added.dateTime = entry.addedAt; added.textContent = `Додано ${new Intl.DateTimeFormat('uk-UA',{day:'numeric',month:'short',year:'numeric'}).format(new Date(entry.addedAt))}`;
        const button = document.createElement('button'); button.type = 'button'; button.className = 'watchlist-toggle watchlist-remove-button is-saved'; button.dataset.watchlistTitle = title.id; button.dataset.watchlistName = title.ukTitle; button.dataset.addLabel = '＋'; button.dataset.removeLabel = 'Прибрати'; button.setAttribute('aria-pressed','true'); button.textContent = 'Прибрати';
        row.append(art, link, added, button); return row;
      }));
      const empty = items.length === 0;
      $('#watchlist-empty').hidden = !empty;
      $('#watchlist-status').textContent = empty ? '' : `У Watchlist: ${items.length} ${plural(items.length,['тайтл','тайтли','тайтлів'])}`;
    } catch (error) {
      $('#watchlist-status').textContent = '';
      $('#watchlist-error-copy').textContent = error.message || 'Перевір з’єднання та спробуй ще раз.';
      $('#watchlist-error').hidden = false;
    }
  }
  document.addEventListener('cinemarate:watchlist', event => { if (!event.detail.saved) render(true); });
  $('#watchlist-retry').addEventListener('click', () => render(true));
  render();
})();
