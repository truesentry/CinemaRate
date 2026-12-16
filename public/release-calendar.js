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
    if (reminderLoad) return reminderLoad;
    const pending = (async () => {
      const response = await fetch('/api/notifications/subscriptions', { cache: 'no-store' });
      if (response.status === 401) return false;
      if (!response.ok) throw new Error(localized('reminderError'));
      const { eventIds } = await response.json();
      if (reminderLoad !== pending) return getReminderState();
      reminderIds = new Set(eventIds);
      return true;
    })().catch(error => {
      if (reminderLoad === pending) reminderLoad = undefined;
      throw error;
    });
    reminderLoad = pending;
    return reminderLoad;
  }
  const localeKey=()=>window.CinemaI18n?.language==='en'?'en':'uk';
  const copy = {
    reminder: {uk:'Нагадати про реліз',en:'Remind me about this release'},
    removeReminder: {uk:'Не нагадувати',en:'Remove reminder'},
    retry: {uk:'Спробувати ще раз',en:'Try again'},
    reminderError: {uk:'Не вдалося змінити нагадування.',en:'Could not update the reminder.'},
    exportEmpty: {uk:'У вибраному періоді немає релізів із точною датою для експорту.',en:'There are no exact release dates to export for this period.'},
    upcomingEmpty: {uk:'Майбутніх релізів за поточними фільтрами не знайдено.',en:'No upcoming releases match the current filters.'},
    upcomingMonthOnly: {uk:'Найближчий реліз має лише місяць без точної дати.',en:'The nearest release has a month but no exact date yet.'},
    nextRelease: {uk:'Найближчий реліз',en:'Next release'},
    export: {uk:'Експорт .ics',en:'Export .ics'}
  };
  const localized = key => copy[key][localeKey()];
  const reminderLabel = subscribed => localized(subscribed?'removeReminder':'reminder');
  function reminderButton(event) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'release-reminder-button';
    button.dataset.releaseReminder = event.id;
    button.textContent = reminderLabel(false);
    button.setAttribute('aria-pressed', 'false');
    getReminderState().then(signedIn => {
      if (signedIn && reminderIds.has(event.id)) { button.textContent = reminderLabel(true); button.setAttribute('aria-pressed', 'true'); }
    }).catch(() => {});
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        const signedIn = await getReminderState();
        if (!signedIn) { location.href = '/?auth=login&next=calendar'; return; }
        const subscribed = reminderIds.has(event.id);
        const response = await fetch(`/api/notifications/subscriptions/${encodeURIComponent(event.id)}`, { method: subscribed ? 'DELETE' : 'PUT' });
        if (response.status === 401) { location.href = '/?auth=login&next=calendar'; return; }
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || localized('reminderError'));
        if (result.subscribed) reminderIds.add(event.id); else reminderIds.delete(event.id);
        for (const control of document.querySelectorAll('[data-release-reminder]')) {
          if (control.dataset.releaseReminder !== event.id) continue;
          control.textContent = reminderLabel(result.subscribed);
          control.setAttribute('aria-pressed', String(result.subscribed));
          control.removeAttribute('title');
        }
      } catch (error) { button.title = error.message; button.textContent = localized('retry'); }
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
  let viewMode = 'month';
  let titleQuery = '';
  let activeMarket = 'all';

  const typeNames = { movie: { uk:'Фільм', en:'Movie' }, series: { uk:'Серіал', en:'TV series' }, anime: { uk:'Аніме', en:'Anime' } };
  const eventLabels = { 'Прем’єра у кіно':{uk:'Прем’єра у кіно',en:'Theatrical release'}, 'Прем’єра серіалу':{uk:'Прем’єра серіалу',en:'Series premiere'}, 'Прем’єра японського телеефіру':{uk:'Прем’єра японського телеефіру',en:'Japanese TV premiere'}, 'Прем’єра аніме · день не оголошено':{uk:'Прем’єра аніме · день не оголошено',en:'Anime premiere · date TBA'} };
  const displayTitle=title=>localeKey()==='en'?title.title:title.ukTitle;
  const displayEventLabel=event=>localeKey()==='en'?(event.eventLabelEn||(eventLabels[event.eventLabel]||{en:event.eventLabel}).en):event.eventLabel;
  const displayPlatform=event=>localeKey()==='en'?(event.platformEn||window.CinemaI18n?.translate(event.platform)||event.platform):event.platform;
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

  function eventCard(event, monthOnly = false, showMonthTiming = true) {
    const title = titles.get(event.titleId);
    const article = document.createElement('article');
    article.className = `release-event-card release-event-${event.type}`;
    const top = document.createElement('p');
    top.className = 'release-event-meta';
    const kind = document.createElement('span');
    kind.textContent = `${typeNames[event.type][localeKey()]} · ${displayEventLabel(event)}`;
    top.append(kind);
    const link = document.createElement('a');
    link.className = 'release-event-title';
    link.href = `title.html?item=${encodeURIComponent(title.id)}`;
    link.textContent = displayTitle(title);
    const platform = document.createElement('p');
    platform.className = 'release-event-platform';
    platform.textContent = displayPlatform(event);
    const details = document.createElement('div');
    details.className = 'release-event-links';
    if (monthOnly && showMonthTiming) {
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
    if (!monthOnly && event.date >= today) article.append(reminderButton(event));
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
    $('#release-month-only-section').hidden = undated.length === 0||viewMode!=='month';
  }

  $('#release-day-heading').tabIndex = -1;
  let exportEvents = [];
  function renderCalendar() {
    const key = monthKey(year, month);
    const gridMode=viewMode==='list'?'month':viewMode;
    const selectedDay=dateFor(selectedDate);
    const weekStart=new Date(selectedDay);
    weekStart.setUTCDate(weekStart.getUTCDate()-((weekStart.getUTCDay()+6)%7));
    const firstDay = new Date(Date.UTC(year, month - 1, 1));
    const leadingCells = gridMode==='month'?(firstDay.getUTCDay() + 6) % 7:0;
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const cellCount = gridMode==='week'?7:gridMode==='day'?1:Math.ceil((leadingCells + daysInMonth) / 7) * 7;
    const monthEvents = exactInMonth(key);
    const monthOnlyEvents = undatedInMonth(key);
    const weekEnd=new Date(weekStart);weekEnd.setUTCDate(weekEnd.getUTCDate()+6);
    const shortDateFormat=new Intl.DateTimeFormat(window.CinemaI18n?.locale||'uk-UA',{day:'numeric',month:'short',timeZone:'UTC'});
    const shortDateWithYear=new Intl.DateTimeFormat(window.CinemaI18n?.locale||'uk-UA',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
    const weekTitle=weekStart.getUTCFullYear()===weekEnd.getUTCFullYear()
      ?`${shortDateFormat.format(weekStart)} – ${shortDateFormat.format(weekEnd)}, ${weekEnd.getUTCFullYear()}`
      :`${shortDateWithYear.format(weekStart)} – ${shortDateWithYear.format(weekEnd)}`;
    const periodTitle=gridMode==='day'?longDateFormat.format(selectedDay):gridMode==='week'?weekTitle:monthFormat.format(new Date(Date.UTC(year, month - 1, 15)));
    $('#release-month-label').textContent=periodTitle;
    const periodEvents=gridMode==='week'?filteredEvents().filter(event=>event.date&&event.date>=weekStart.toISOString().slice(0,10)&&event.date<=weekEnd.toISOString().slice(0,10)):gridMode==='day'?filteredEvents().filter(event=>event.date===selectedDate):monthEvents;
    exportEvents = periodEvents;
    const eventsByDate = new Map();
    for (const event of periodEvents) {
      if (!eventsByDate.has(event.date)) eventsByDate.set(event.date, []);
      eventsByDate.get(event.date).push(event);
    }
    const totalMonthEvents=monthEvents.length+monthOnlyEvents.length;
    const statusCount=gridMode==='month'?totalMonthEvents:periodEvents.length;
    const englishCount=statusCount===1?'release':'releases';
    const lastTwo=statusCount%100;const lastDigit=statusCount%10;
    const ukrainianCount=lastDigit===1&&lastTwo!==11?'реліз':lastDigit>=2&&lastDigit<=4&&(lastTwo<12||lastTwo>14)?'релізи':'релізів';
    const periodName=gridMode==='day'?(localeKey()==='en'?'on this day':'цього дня'):gridMode==='week'?(localeKey()==='en'?'this week':'цього тижня'):(localeKey()==='en'?'this month':'цього місяця');
    $('#release-status').textContent=localeKey()==='en'?`${statusCount} ${englishCount} ${periodName}.`:`${statusCount} ${ukrainianCount} ${periodName}.`;
    const monthOverview=$('#release-month-overview');
    const monthHost=$('#release-month-events');
    const monthOverviewHeading=$('#release-month-overview-heading');
    if(monthOverview&&monthHost&&monthOverviewHeading){
      const isWeek = viewMode === 'week';
      const english = localeKey() === 'en';
      const overviewEvents = periodEvents.filter(event => event.date !== selectedDate)
        .sort((a,b) => a.date.localeCompare(b.date) || displayTitle(titles.get(a.titleId)).localeCompare(displayTitle(titles.get(b.titleId)),localeKey()));
      monthOverviewHeading.textContent = isWeek
        ? (english ? 'Releases this week' : 'Релізи цього тижня')
        : (english ? 'Releases this month' : 'Релізи цього місяця');
      monthOverview.hidden = !overviewEvents.length || viewMode === 'list';
      monthHost.replaceChildren(...overviewEvents.map(event => {
        const title = titles.get(event.titleId);
        const card = document.createElement('article');
        card.className = 'release-month-item';
        const date = document.createElement('button');
        date.type = 'button';
        date.className = 'release-month-item-date';
        date.textContent = shortDateFormat.format(dateFor(event.date));
        date.setAttribute('aria-label', (english ? 'Select ' : 'Вибрати ') + longDateFormat.format(dateFor(event.date)));
        date.addEventListener('click', () => {
          selectedDate = event.date;
          year = Number(selectedDate.slice(0,4));
          month = Number(selectedDate.slice(5,7));
          render();
          $('#release-day-heading').focus();
        });
        const link = document.createElement('a');
        link.className = 'release-month-item-title';
        link.href = 'title.html?item=' + encodeURIComponent(title.id);
        link.textContent = displayTitle(title);
        const kind = document.createElement('span');
        kind.className = 'release-month-item-kind';
        kind.textContent = typeNames[event.type][localeKey()] + ' · ' + displayEventLabel(event);
        card.append(date,link,kind);
        return card;
      }));
    }
    const cells = [];
    const listHost=$('#release-list');
    listHost.replaceChildren();
    const listEvents=[...monthEvents.map(event=>({event,monthOnly:false,sortDate:event.date})),...monthOnlyEvents.map(event=>({event,monthOnly:true,sortDate:`${event.month}-01`}))]
      .sort((a,b)=>a.sortDate.localeCompare(b.sortDate)||displayTitle(titles.get(a.event.titleId)).localeCompare(displayTitle(titles.get(b.event.titleId)),localeKey()));
    const isList = viewMode === 'list';
    $('.release-layout').classList.toggle('is-list-view', isList);
    if (isList && !listEvents.length) {
      const empty = document.createElement('p');
      empty.className = 'release-empty-day';
      empty.textContent = localeKey() === 'en' ? 'No matching releases this month. Try another month or change your filters.' : 'Цього місяця збігів немає. Вибери інший місяць або зміни фільтри.';
      listHost.append(empty);
    }
    for (const {event,monthOnly} of isList ? listEvents : []) {
      const row=eventCard(event,monthOnly,false);row.classList.add('release-list-item');
      const dateLabel=document.createElement('time');
      dateLabel.dateTime=monthOnly?event.month:event.date;
      dateLabel.textContent=monthOnly
        ? `${monthFormat.format(new Date(Date.UTC(year,month-1,1)))} · ${localeKey()==='en'?'date TBA':'день не оголошено'}`
        : longDateFormat.format(dateFor(event.date));
      row.prepend(dateLabel);listHost.append(row);
    }
    grid.hidden=isList;listHost.hidden=!isList;
    $('.release-calendar-card').classList.toggle('is-day-view',gridMode==='day');
    $('.release-calendar-card').classList.toggle('is-week-view',gridMode==='week');
    $('#release-previous').setAttribute('aria-label',localeKey()==='en'?`Previous ${gridMode}`:`${gridMode==='day'?'Попередній день':gridMode==='week'?'Попередній тиждень':'Попередній місяць'}`);
    $('#release-next').setAttribute('aria-label',localeKey()==='en'?`Next ${gridMode}`:`${gridMode==='day'?'Наступний день':gridMode==='week'?'Наступний тиждень':'Наступний місяць'}`);
    const exportButton=$('#release-export');
    if(exportButton){
      exportButton.disabled=!exportEvents.length;
      exportButton.title=!exportEvents.length?localized('exportEmpty'):'';
      exportButton.setAttribute('aria-label',localeKey()==='en'?'Export release dates for the selected period':'Експортувати дати релізів за вибраний період');
      exportButton.textContent=localized('export');
    }
    const nextReleaseButton=$('#release-next-event');
    if(nextReleaseButton)nextReleaseButton.textContent=localized('nextRelease');

    if (isList) return;
    for (let index = 0; index < cellCount; index += 1) {
      const date=gridMode==='day'?new Date(selectedDay):gridMode==='week'?new Date(Date.UTC(weekStart.getUTCFullYear(),weekStart.getUTCMonth(),weekStart.getUTCDate()+index)):new Date(Date.UTC(year,month-1,index-leadingCells+1));
      const iso = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
      const inMonth = gridMode!=='month'||date.getUTCMonth() === month - 1;
      const dayEvents = eventsByDate.get(iso) || [];
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.date=iso;
      button.tabIndex=iso===selectedDate?0:-1;
      button.className = `release-day${inMonth ? '' : ' is-outside'}${iso === selectedDate ? ' is-selected' : ''}${iso === today ? ' is-today' : ''}${dayEvents.length ? ' has-releases' : ''}`;
      button.setAttribute('aria-pressed', String(iso === selectedDate));
      button.setAttribute('aria-selected',String(iso===selectedDate));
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
          mark.textContent = displayTitle(titles.get(event.titleId));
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
        year = date.getUTCFullYear();
        month = date.getUTCMonth() + 1;
        selectedDate = iso;
        render();
        grid.querySelector(`[data-date="${selectedDate}"]`)?.focus();
      });
      const cell=document.createElement('div');
      cell.className='release-gridcell';
      cell.setAttribute('role','gridcell');
      cell.setAttribute('aria-selected',String(iso===selectedDate));
      cell.append(button);
      cells.push(cell);
    }
    const rows=[];
    for(let index=0;index<cells.length;index+=7){
      const row=document.createElement('div');row.className='release-grid-row';row.setAttribute('role','row');
      row.append(...cells.slice(index,index+7));rows.push(row);
    }
    grid.replaceChildren(...rows);
    renderDetails();
  }

  function shiftMonth(delta) {
    const selectedDay=Number(selectedDate.slice(-2));
    const target=new Date(Date.UTC(year,month-1+delta,1));
    year=target.getUTCFullYear();month=target.getUTCMonth()+1;
    const lastDay=new Date(Date.UTC(year,month,0)).getUTCDate();
    selectedDate=`${monthKey(year,month)}-${String(Math.min(selectedDay,lastDay)).padStart(2,'0')}`;
    render();
  }

  function shiftPeriod(delta) {
    if(viewMode==='day'||viewMode==='week'){
      const next=dateFor(selectedDate);
      next.setUTCDate(next.getUTCDate()+delta*(viewMode==='week'?7:1));
      selectedDate=`${next.getUTCFullYear()}-${String(next.getUTCMonth()+1).padStart(2,'0')}-${String(next.getUTCDate()).padStart(2,'0')}`;
      year=next.getUTCFullYear();month=next.getUTCMonth()+1;
      render();
      return;
    }
    shiftMonth(delta);
  }

  function escapeIcs(value) {
    return String(value||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
  }

  const utf8Encoder=new TextEncoder();
  function foldIcsLine(line) {
    let result='';let segment='';let bytes=0;
    for(const character of line){
      const size=utf8Encoder.encode(character).length;
      if(bytes+size>75){result+=`${segment}\r\n `;segment=character;bytes=1+size;}
      else{segment+=character;bytes+=size;}
    }
    return result+segment;
  }

  function exportMonth() {
    const monthEvents = exportEvents;
    if(!monthEvents.length){$('#release-status').textContent=localized('exportEmpty');return;}
    const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
    const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//CinemaRate//Release Calendar//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
    for(const event of monthEvents){
      const title=titles.get(event.titleId);
      const nextDay=new Date(dateFor(event.date).getTime()+86400000).toISOString().slice(0,10).replace(/-/g,'');
      const label=displayEventLabel(event);
      lines.push('BEGIN:VEVENT',`UID:${escapeIcs(event.id)}@cinemarate`,`DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${event.date.replace(/-/g,'')}`,`DTEND;VALUE=DATE:${nextDay}`,`SUMMARY:${escapeIcs(displayTitle(title))}`,`DESCRIPTION:${escapeIcs(`${label} · ${displayPlatform(event)}`)}`,`URL:${escapeIcs(event.sourceUrl)}`,'END:VEVENT');
    }
    lines.push('END:VCALENDAR');
    const blob=new Blob([lines.map(foldIcsLine).join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');link.href=url;link.download=`cinemarate-${monthKey(year,month)}.ics`;link.hidden=true;document.body.append(link);link.click();link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    $('#release-status').textContent=localeKey()==='en'?'Calendar file downloaded.':'Файл календаря завантажено.';
  }

  function render() {
    renderCalendar();
    document.querySelectorAll('[data-release-type]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.releaseType === activeType)));
    document.querySelectorAll('[data-release-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.releaseView === viewMode)));
  }
  document.addEventListener('cinemarate:language',event=>{
    monthFormat=new Intl.DateTimeFormat(event.detail?.locale||'uk-UA',{month:'long',year:'numeric',timeZone:'UTC'});
    longDateFormat=new Intl.DateTimeFormat(event.detail?.locale||'uk-UA',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
    titleQuery=$('#release-search').value.trim().toLocaleLowerCase(localeKey()==='en'?'en':'uk');
    render();
  });
  window.addEventListener('cinemarate:user',()=>{reminderLoad=undefined;reminderIds=new Set();render();});

  $('#release-previous').addEventListener('click', () => {
    shiftPeriod(-1);
  });
  $('#release-next').addEventListener('click', () => {
    shiftPeriod(1);
  });
  $('#release-today').addEventListener('click', () => {
    year = Number(today.slice(0, 4)); month = Number(today.slice(5, 7)); selectedDate = today; render();
  });
  document.querySelectorAll('[data-release-type]').forEach(button => button.addEventListener('click', () => {
    activeType = button.dataset.releaseType;
    render();
  }));
  $('#release-search').addEventListener('input',event=>{titleQuery=event.target.value.trim().toLocaleLowerCase(localeKey()==='en'?'en':'uk');render();});
  $('#release-market').addEventListener('change',event=>{activeMarket=event.target.value;render();});
  document.querySelectorAll('[data-release-view]').forEach(button=>button.addEventListener('click',()=>{viewMode=button.dataset.releaseView;render();}));
  const nextReleaseButton=$('#release-next-event');
  nextReleaseButton?.addEventListener('click',()=>{
    const upcoming=filteredEvents().filter(event=>event.date&&event.date>=today).sort((a,b)=>a.date.localeCompare(b.date));
    const next=upcoming[0];
    if(next){year=Number(next.date.slice(0,4));month=Number(next.date.slice(5,7));selectedDate=next.date;render();return;}
    const currentMonth=monthKey(Number(today.slice(0,4)),Number(today.slice(5,7)));
    const undated=filteredEvents().filter(event=>event.month&&event.month>=currentMonth).sort((a,b)=>a.month.localeCompare(b.month))[0];
    if(undated){viewMode='month';year=Number(undated.month.slice(0,4));month=Number(undated.month.slice(5,7));selectedDate=`${undated.month}-01`;render();$('#release-status').textContent=localized('upcomingMonthOnly');return;}
    $('#release-status').textContent=localized('upcomingEmpty');
  });
  $('#release-export')?.addEventListener('click',exportMonth);
  grid.addEventListener('keydown',event=>{
    const cell=event.target.closest('.release-day');
    if(!cell)return;
    const delta=viewMode==='day'
      ?{ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[event.key]
      :{ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[event.key];
    if(!delta)return;
    event.preventDefault();
    const date=new Date(dateFor(cell.dataset.date).getTime()+delta*86400000);
    selectedDate=`${date.getUTCFullYear()}-${String(date.getUTCMonth()+1).padStart(2,'0')}-${String(date.getUTCDate()).padStart(2,'0')}`;
    year=date.getUTCFullYear();month=date.getUTCMonth()+1;render();
    grid.querySelector(`[data-date="${selectedDate}"]`)?.focus();
  });
  render();
})();
