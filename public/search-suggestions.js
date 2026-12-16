(function () {
  const catalog = Array.isArray(window.CinemaCatalog) ? window.CinemaCatalog : [];
  const normalize = window.CatalogSearch?.text || (value => value.trim().toLocaleLowerCase());
  const labels = { movie: {uk:'Фільм',en:'Movie'}, series: {uk:'Серіал',en:'TV series'}, anime: {uk:'Аніме',en:'Anime'} };
  const displayTitle = item => window.CinemaI18n?.titleName(item) || item.ukTitle;
  function attach(inputId, hostId) {
    const input = document.getElementById(inputId); const host = document.getElementById(hostId);
    if (!input || !host) return () => {};
    const list = document.createElement('div'); list.id = `${hostId}-list`; list.setAttribute('role', 'listbox');
    const status = document.createElement('p'); status.className = 'suggestion-status'; status.setAttribute('role', 'status');
    host.append(list, status);
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-controls', list.id); input.setAttribute('aria-expanded', 'false');
    let options = []; let active = -1;
    function close() { host.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; }
    function update() {
      const q = normalize(input.value); list.replaceChildren(); options = []; active = -1; input.removeAttribute('aria-activedescendant');
      if (!q) { close(); return; }
      const matches = catalog.filter(item => [item.title, item.ukTitle].some(name => normalize(name).includes(q))).sort((a, b) => {
        const prefix = item => [item.title, item.ukTitle].some(name => normalize(name).startsWith(q));
        return Number(prefix(b)) - Number(prefix(a)) || displayTitle(a).localeCompare(displayTitle(b), window.CinemaI18n?.locale || 'uk-UA');
      });
      matches.slice(0, 6).forEach((item, index) => {
        const link = document.createElement('a'); link.id = `${hostId}-option-${index}`; link.href = `title.html?item=${encodeURIComponent(item.id)}`;
        link.className = 'suggestion-option'; link.setAttribute('role', 'option'); link.setAttribute('aria-selected', 'false'); link.tabIndex = -1;
        const badge = document.createElement('span'); badge.className = `suggestion-badge palette-${item.palette}`; badge.textContent = displayTitle(item).slice(0, 1); badge.setAttribute('aria-hidden', 'true');
        const text = document.createElement('span'); text.className = 'suggestion-copy';
        const name = document.createElement('strong'); name.textContent = displayTitle(item);
        const meta = document.createElement('small'); meta.textContent = `${item.title === displayTitle(item) ? '' : item.title + ' · '}${item.year} · ${labels[item.type][window.CinemaI18n?.language==='en'?'en':'uk']}`;
        text.append(name, meta); link.append(badge, text); list.append(link); options.push(link);
      });
      const english=window.CinemaI18n?.language==='en';
      list.setAttribute('aria-label',english?'Matching titles':'Знайдені тайтли');
      status.textContent = matches.length ? (english?`${Math.min(matches.length,6)} of ${matches.length} suggestions. Use ↑ ↓ to choose, Enter to open.`:`Підказки: ${Math.min(matches.length, 6)}${matches.length > 6 ? ` із ${matches.length}` : ''}. ↑ ↓ — обрати, Enter — відкрити.`) : (english?'No titles match that name.':'Тайтлів із такою назвою не знайдено.');
      host.hidden = false; input.setAttribute('aria-expanded', 'true');
    }
    input.addEventListener('input', update); input.addEventListener('focus', update);
    input.addEventListener('keydown', event => {
      if (event.isComposing) return;
      if (event.key === 'Escape') { close(); return; }
      if (event.key === 'Tab') { close(); return; }
      if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
        if (host.hidden) update(); if (!options.length) return; event.preventDefault();
        active = (active + (event.key === 'ArrowDown' ? 1 : active < 0 ? 0 : -1) + options.length) % options.length;
        options.forEach((option, index) => option.setAttribute('aria-selected', String(index === active)));
        input.setAttribute('aria-activedescendant', options[active].id); options[active].scrollIntoView({ block: 'nearest' });
      } else if (event.key === 'Enter') {
        if (!host.hidden && active >= 0) { event.preventDefault(); event.stopImmediatePropagation(); location.assign(options[active].href); }
        close();
      }
    });
    document.addEventListener('pointerdown', event => { if (event.target !== input && !host.contains(event.target)) close(); });
    input.addEventListener('blur', event => { if (!host.contains(event.relatedTarget)) close(); });
    document.addEventListener('cinemarate:language',()=>{if(!host.hidden)update();});
    return close;
  }
  const closeHeader = attach('site-search', 'header-suggestions');
  const closeCatalog = attach('catalog-query', 'catalog-suggestions');
  window.closeSearchSuggestions = () => { closeHeader(); closeCatalog(); };
  window.addEventListener('popstate', window.closeSearchSuggestions);
})();
