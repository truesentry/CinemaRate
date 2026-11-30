(function () {
  const slot = document.querySelector('[data-header-search]');
  if (!slot) return;
  slot.innerHTML = `<form id="header-search" class="header-search" role="search" aria-label="Пошук у CinemaRate">
    <div class="header-search-input"><label class="sr-only" for="site-search">Пошук тайтлів</label><input id="site-search" type="search" maxlength="200" autocomplete="off" placeholder="Пошук у CinemaRate" /><div id="header-suggestions" class="search-suggestions" hidden></div></div>
    <button type="submit" aria-label="Шукати"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg></button></form>`;
  document.querySelector('#header-search').addEventListener('submit', event => {
    event.preventDefault(); window.closeSearchSuggestions?.();
    const q = document.querySelector('#site-search').value;
    if (window.CinemaDiscovery) { window.CinemaDiscovery.search(q); document.querySelector('#popular').scrollIntoView({ block: 'start' }); }
    else { const url = new URL('index.html', location.href); if (q.trim()) url.searchParams.set('q', q.trim()); url.hash = 'popular'; location.assign(url.href); }
  });
})();
