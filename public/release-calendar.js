(() => {
  const grid = document.querySelector('#release-grid');
  if (!grid || !Array.isArray(window.CinemaReleases) || !Array.isArray(window.CinemaCatalog)) return;

  const $ = selector => document.querySelector(selector);
  const titles = new Map(window.CinemaCatalog.map(item => [item.id, item]));
  const allowedTypes = new Set(['movie', 'series', 'anime']);
  const allowedMarkets = new Set(['UA', 'WORLDWIDE', 'JP', 'UNSPECIFIED']);
  const knownIds = new Set();
  let reminderIds = new Set();
  let reminderLoad;
  function getReminderState() {
    if (!reminderLoad) reminderLoad = fetch('/api/auth/me').then(response => response.json()).then(({ user }) => {
      if (!user) return false;
      return fetch('/api/notifications/subscriptions').then(response => response.ok ? response.json() : { eventIds: [] }).then(data => { reminderIds = new Set(data.eventIds || []); return true; });
    }).catch(() => false);
    return reminderLoad;
  }
  function reminderButton(event) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'release-reminder-button';
    button.textContent = 'Нагадати про реліз';
    button.setAttribute('aria-pressed', 'false');
    getReminderState().then(signedIn => {
      if (signedIn && reminderIds.has(event.id)) { button.textContent = 'Не нагадувати'; button.setAttribute('aria-pressed', 'true'); }
    });
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        const signedIn = await getReminderState();
        if (!signedIn) { location.href = '/?auth=login&next=calendar'; return; }
        const subscribed = reminderIds.has(event.id);
        const response = await fetch(`/api/notifications/subscriptions/${encodeURIComponent(event.id)}`, { method: subscribed ? 'DELETE' : 'PUT' });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Не вдалося змінити нагадування.');
        if (result.subscribed) reminderIds.add(event.id); else reminderIds.delete(event.id);
        button.textContent = result.subscribed ? 'Не нагадувати' : 'Нагадати про реліз';
        button.setAttribute('aria-pressed', String(result.subscribed));
      } catch (error) { button.title = error.message; button.textContent = 'Спробувати ще раз'; }
      finally { button.disabled = false; }
    });
    return button;
  }
  const validDate = value => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  };
  const validMonth = value => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value || '')) return false;
    return true;
  };
  const events = window.CinemaReleases.filter(event => {
    const title = titles.get(event.titleId);
    const exact = Boolean(event.date) && !event.month && validDate(event.date);
    const monthOnly = Boolean(event.month) && !event.date && validMonth(event.month);
    let sourceIsValid = false;
    try { sourceIsValid = ['http:', 'https:'].includes(new URL(event.sourceUrl).protocol); } catch {}
    const isValid = Boolean(event.id && !knownIds.has(event.id) && title && event.type === title.type && allowedTypes.has(event.type) &&
      (exact || monthOnly) && allowedMarkets.has(event.market) && event.eventLabel && event.platform && sourceIsValid);
    if (!isValid) { console.warn('Пропущено некоректну подію календаря релізів:', event.id); return false; }
    knownIds.add(event.id);
    return true;
  });

  let monthFormat = new Intl.DateTimeFormat(window.CinemaI18n?.locale||'uk-UA', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  let longDateFormat = new Intl.DateTimeFormat(window.CinemaI18n?.locale||'uk-UA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const todayParts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const todayPart = type => todayParts.find(part => part.type === type).value;
  const today = `${todayPart('year')}-${todayPart('month')}-${todayPart('day')}`;
  let year = Number(today.slice(0, 4));
  let month = Number(today.slice(5, 7));
  let selectedDate = today;
  let activeType = 'all';
  let viewMode = 'calendar';
  let titleQuery = '';
  let activeMarket = 'all';

  const typeNames = { movie: { uk:'Фільм', en:'Movie' }, series: { uk:'Серіал', en:'TV series' }, anime: { uk:'Аніме', en:'Anime' } };
  const eventLabels = { 'Прем’єра у кіно':{uk:'Прем’єра у кіно',en:'Theatrical release'}, 'Прем’єра серіалу':{uk:'Прем’єра серіалу',en:'Series premiere'}, 'Прем’єра японського телеефіру':{uk:'Прем’єра японського телеефіру',en:'Japanese TV premiere'}, 'Прем’єра аніме · день не оголошено':{uk:'Прем’єра аніме · день не оголошено',en:'Anime premiere · date TBA'} };
  const localeKey=()=>window.CinemaI18n?.language==='en'?'en':'uk';
  const displayTitle=title=>localeKey()==='en'?title.title:title.ukTitle;
  const dateFor = iso => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  };
  const monthKey = (y, m) => `${y}-${String(m).padStart(2, '0')}`;
  const filteredEvents = () => events.filter(event => {
    if (activeType !== 'all' && event.type !== activeType) return false;
    if (activeMarket !== 'all' && event.market !== activeMarket) return false;
    if (!titleQuery) return true;
    const title = titles.get(event.titleId);
    return `${title.ukTitle} ${title.title}`.toLocaleLowerCase(localeKey()==='en'?'en':'uk').includes(titleQuery);
  });
  const exactInMonth = key => filteredEvents().filter(event => event.date?.startsWith(key));
  const undatedInMonth = key => filteredEvents().filter(event => event.month === key);

  function eventCard(event, monthOnly = false) {
    const title = titles.get(event.titleId);
    const article = document.createElement('article');
    article.className = `release-event-card release-event-${event.type}`;
    const top = document.createElement('p');
    top.className = 'release-event-meta';
    const kind = document.createElement('span');
    kind.textContent = `${typeNames[event.type][localeKey()]} · ${(eventLabels[event.eventLabel]||{uk:event.eventLabel,en:event.eventLabel})[localeKey()]}`;
    top.append(kind);
    const link = document.createElement('a');
    link.className = 'release-event-title';
    link.href = `title.html?item=${encodeURIComponent(title.id)}`;
    link.textContent = displayTitle(title);
    const platform = document.createElement('p');
    platform.className = 'release-event-platform';
    platform.textContent = event.platform;
    const details = document.createElement('div');
    details.className = 'release-event-links';
    if (monthOnly) {
      const timing = document.createElement('span');
      const [eventYear, eventMonth] = event.month.split('-').map(Number);
      timing.textContent = `${monthFormat.format(new Date(Date.UTC(eventYear, eventMonth - 1, 1)))} · ${localeKey()==='en'?'date TBA':'день не оголошено'}`;
      details.append(timing);
    }
    const source = document.createElement('a');
    source.href = event.sourceUrl;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    source.textContent = localeKey()==='en'?'Source ↗':'Джерело ↗';
    details.append(source);
    article.append(top, link, platform, details);
    if (!monthOnly && event.date) article.append(reminderButton(event));
    return article;
  }

  function renderDetails() {
    $('#release-day-heading').textContent = longDateFormat.format(dateFor(selectedDate));
    const dayEvents = filteredEvents().filter(event => event.date === selectedDate).sort((a, b) => displayTitle(titles.get(a.titleId)).localeCompare(displayTitle(titles.get(b.titleId)), localeKey()));
    const dayHost = $('#release-day-events');
    dayHost.replaceChildren();
    if (dayEvents.length) dayHost.append(...dayEvents.map(event => eventCard(event)));
    else {
      const empty = document.createElement('p');
      empty.className = 'release-empty-day';
      empty.textContent = localeKey()==='en'?'No releases found for this date.':'На цю дату релізів не знайдено.';
      dayHost.append(empty);
    }

    const key = monthKey(year, month);
    const undated = undatedInMonth(key);
    const undatedHost = $('#release-month-only');
    undatedHost.replaceChildren(...undated.map(event => eventCard(event, true)));
    $('#release-month-only-section').hidden = undated.length === 0;
  }

  function renderCalendar() {
    const key = monthKey(year, month);
    const firstDay = new Date(Date.UTC(year, month - 1, 1));
    const leadingCells = (firstDay.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const cellCount = Math.ceil((leadingCells + daysInMonth) / 7) * 7;
    const monthEvents = exactInMonth(key);
    $('#release-month-label').textContent = monthFormat.format(new Date(Date.UTC(year, month - 1, 15)));
    $('#release-status').textContent = localeKey()==='en'?`${monthEvents.length} ${monthEvents.length===1?'release':'releases'} this month.`:`У цьому місяці ${monthEvents.length} ${monthEvents.length === 1 ? 'реліз' : monthEvents.length > 1 && monthEvents.length < 5 ? 'релізи' : 'релізів'}.`;
    const cells = [];
    const listHost=$('#release-list');
    listHost.replaceChildren();
    for(const event of [...monthEvents].sort((a,b)=>a.date.localeCompare(b.date)||displayTitle(titles.get(a.titleId)).localeCompare(displayTitle(titles.get(b.titleId)),localeKey()))){
      const row=eventCard(event);row.classList.add('release-list-item');
      const dateLabel=document.createElement('time');dateLabel.dateTime=event.date;dateLabel.textContent=longDateFormat.format(dateFor(event.date));row.prepend(dateLabel);listHost.append(row);
    }
    grid.hidden=viewMode==='list';listHost.hidden=viewMode!=='list';

    for (let index = 0; index < cellCount; index += 1) {
      const dayNumber = index - leadingCells + 1;
      const date = new Date(Date.UTC(year, month - 1, dayNumber));
      const iso = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
      const inMonth = date.getUTCMonth() === month - 1;
      const dayEvents = inMonth ? monthEvents.filter(event => event.date === iso) : [];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `release-day${inMonth ? '' : ' is-outside'}${iso === selectedDate ? ' is-selected' : ''}${iso === today ? ' is-today' : ''}${dayEvents.length ? ' has-releases' : ''}`;
      button.setAttribute('aria-pressed', String(iso === selectedDate));
      if (iso === today) button.setAttribute('aria-current', 'date');
      const names = dayEvents.map(event => displayTitle(titles.get(event.titleId)));
      button.setAttribute('aria-label', `${longDateFormat.format(date)}${names.length ? localeKey()==='en'?`. Releases: ${names.join(', ')}`:`. Релізи: ${names.join(', ')}` : localeKey()==='en'?'. No releases.':'. Без релізів.'}`);
      const number = document.createElement('span');
      number.className = 'release-day-number';
      number.textContent = String(date.getUTCDate());
      button.append(number);
      if (dayEvents.length) {
        const marks = document.createElement('span');
        marks.className = 'release-day-marks';
        dayEvents.slice(0, 2).forEach(event => {
          const mark = document.createElement('span');
          mark.className = `release-day-mark mark-${event.type}`;
          mark.textContent = titles.get(event.titleId).ukTitle;
          marks.append(mark);
        });
        if (dayEvents.length > 2) {
          const more = document.createElement('span');
          more.className = 'release-day-more';
          more.textContent = `+${dayEvents.length - 2}`;
          marks.append(more);
        }
        button.append(marks);
      }
      button.addEventListener('click', () => {
        if (!inMonth) {
          year = date.getUTCFullYear();
          month = date.getUTCMonth() + 1;
        }
        selectedDate = iso;
        render();
      });
      cells.push(button);
    }
    grid.replaceChildren(...cells);
    renderDetails();
  }

  function render() {
    renderCalendar();
    document.querySelectorAll('[data-release-type]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.releaseType === activeType)));
    document.querySelectorAll('[data-release-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.releaseView === viewMode)));
  }
  document.addEventListener('cinemarate:language',event=>{
    monthFormat=new Intl.DateTimeFormat(event.detail?.locale||'uk-UA',{month:'long',year:'numeric',timeZone:'UTC'});
    longDateFormat=new Intl.DateTimeFormat(event.detail?.locale||'uk-UA',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
    render();
  });

  $('#release-previous').addEventListener('click', () => {
    month -= 1;
    if (month < 1) { month = 12; year -= 1; }
    selectedDate = `${monthKey(year, month)}-01`;
    render();
  });
  $('#release-next').addEventListener('click', () => {
    month += 1;
    if (month > 12) { month = 1; year += 1; }
    selectedDate = `${monthKey(year, month)}-01`;
    render();
  });
  $('#release-today').addEventListener('click', () => {
    year = Number(today.slice(0, 4)); month = Number(today.slice(5, 7)); selectedDate = today; render();
  });
  document.querySelectorAll('[data-release-type]').forEach(button => button.addEventListener('click', () => {
    activeType = button.dataset.releaseType;
    render();
  }));
  $('#release-search').addEventListener('input',event=>{titleQuery=event.target.value.trim().toLocaleLowerCase('uk');render();});
  $('#release-market').addEventListener('change',event=>{activeMarket=event.target.value;render();});
  document.querySelectorAll('[data-release-view]').forEach(button=>button.addEventListener('click',()=>{viewMode=button.dataset.releaseView;render();}));
  render();
})();
