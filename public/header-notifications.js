(() => {
  const header = document.querySelector('.header');
  if (!header) return;
  const footer=document.querySelector('.footer');
  if (footer && !location.pathname.endsWith('/support.html')) {
    const support = document.createElement('a');
    support.className = 'footer-support';
    support.href = 'support.html';
    support.textContent = 'Підтримати CinemaRate';
    footer.querySelector('.brand')?.after(support);
  }
  if(footer){const destinations=[['top.html','Топ 250',footer.querySelector('a[href="top.html"]')],['/?auth=login&next=watchlist','Список перегляду',footer.querySelector('a[href="watchlist.html"],a[href*="next=watchlist"]')]];const missing=destinations.filter(([, ,exists])=>!exists);if(missing.length){const links=document.createElement('p');links.className='footer-site-links';missing.forEach(([href,label],index)=>{if(index){const separator=document.createElement('span');separator.setAttribute('aria-hidden','true');separator.textContent=' · ';links.append(separator);}const anchor=document.createElement('a');anchor.href=href;anchor.textContent=label;links.append(anchor);});footer.append(links);}}
  const actions = header.querySelector('.header-actions') || document.createElement('div');
  if (!actions.classList.contains('header-actions')) { actions.className='header-actions';header.append(actions); }
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'header-notification-button'; button.setAttribute('aria-label', 'Сповіщення'); button.setAttribute('aria-expanded', 'false'); button.setAttribute('aria-controls', 'header-notification-panel');
  button.hidden = true;
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span class="header-notification-count" hidden></span>';
  const watchlistLink=document.createElement('a');watchlistLink.className='header-watchlist';watchlistLink.href='/?auth=login&next=watchlist';watchlistLink.setAttribute('aria-label','Відкрити список перегляду');watchlistLink.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h12v17l-6-4-6 4z"/><path d="M9 8h6M12 5v6"/></svg><span>Список перегляду</span>';
  const watchlistLabel=watchlistLink.querySelector('span');
  const panel = document.createElement('section'); panel.className = 'header-notification-panel'; panel.id = 'header-notification-panel'; panel.hidden = true; panel.setAttribute('aria-label', 'Сповіщення');
  const heading = document.createElement('div'); heading.className = 'header-notification-heading';
  const title = document.createElement('strong'); title.textContent = 'Сповіщення';
  const readAll = document.createElement('button'); readAll.type = 'button'; readAll.hidden = true;
  heading.append(title, readAll);
  const list = document.createElement('div'); list.className = 'header-notification-list';
  const status = document.createElement('p'); status.className = 'header-notification-empty'; status.setAttribute('role', 'status');
  const allLink = document.createElement('a'); allLink.className = 'header-notification-all'; allLink.href = 'profile.html#notifications-panel'; allLink.textContent = 'Усі сповіщення →';
  panel.append(heading, status, list, allLink); actions.prepend(panel,watchlistLink,button);
  const count = button.querySelector('.header-notification-count');
  const translate = value => window.CinemaI18n?.translate(value) || value;
  let currentUserId;
  let pending;
  let entries = [];
  let unreadCount = 0;
  let hasLoaded = false;
  let statusError = '';
  let hideToastTimer;
  let toastEntry;
  const toast = document.createElement('div');
  toast.className = 'notification-toast';
  toast.setAttribute('role', 'status');
  toast.translate = false;
  document.body.append(toast);

  function refreshHeaderLabels(){
    const english=window.CinemaI18n?.language==='en';
    watchlistLabel.textContent=english?'Watchlist':'Список перегляду';
    watchlistLink.setAttribute('aria-label',english?'Open Watchlist':'Відкрити список перегляду');
    button.setAttribute('aria-label',english?'Notifications':'Сповіщення');
    panel.setAttribute('aria-label',english?'Notifications':'Сповіщення');
    title.textContent=english?'Notifications':'Сповіщення';
    readAll.textContent=english?'Mark all as read':'Прочитати всі';
    allLink.textContent=english?'All notifications →':'Усі сповіщення →';
  }

  function contentFor(entry) {
    return window.CinemaI18n?.notificationSubject(entry) ||
      window.CinemaI18n?.notificationMessage(entry) || entry.message;
  }

  function renderNotifications() {
    count.hidden = !unreadCount;
    count.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
    readAll.hidden = !unreadCount;
    const statusCopy = statusError || (!hasLoaded ? 'Завантажуємо сповіщення…' : !entries.length ? 'Поки немає сповіщень.' : '');
    status.hidden = !statusCopy;
    status.textContent = translate(statusCopy);
    const dateFormat = new Intl.DateTimeFormat(window.CinemaI18n?.locale || 'uk-UA', { dateStyle: 'medium', timeStyle: 'short' });
    const focusedId = list.contains(document.activeElement) ? document.activeElement.dataset.notificationId : null;
    list.replaceChildren(...entries.slice(0, 8).map(entry => {
      const link = document.createElement('a');
      link.className = `header-notification-item${entry.readAt ? '' : ' is-unread'}`;
      link.dataset.notificationId = entry.id;
      link.href = entry.titleId ? `title.html?item=${encodeURIComponent(entry.titleId)}` : `profile.html#notification-${entry.id}`;
      const kind = document.createElement('small');
      kind.className = 'notification-kind';
      kind.textContent = window.CinemaI18n?.notificationKind(entry) || '';
      kind.hidden = !kind.textContent;
      const message = document.createElement('span');
      message.translate = false;
      message.textContent = contentFor(entry);
      const time = document.createElement('time');
      time.dateTime = entry.createdAt;
      time.textContent = dateFormat.format(new Date(entry.createdAt));
      link.append(kind, message, time);
      link.addEventListener('click', async event => {
        if (entry.readAt || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        await fetch(`/api/notifications/${encodeURIComponent(entry.id)}/read`, { method: 'POST' }).catch(() => {});
        setOpen(false);
        if (location.pathname.endsWith('/profile.html')) window.dispatchEvent(new Event('cinemarate:notifications-changed'));
        location.assign(link.href);
      });
      return link;
    }));
    if (focusedId) [...list.children].find(link => link.dataset.notificationId === focusedId)?.focus({ preventScroll: true });
  }

  function showToast(entry) {
    toastEntry = entry;
    toast.textContent = contentFor(entry);
    toast.classList.add('is-visible');
    clearTimeout(hideToastTimer);
    hideToastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
      toastEntry = undefined;
    }, 5500);
  }

  async function loadNotifications({ announce = false, refresh = false } = {}) {
    if (!currentUserId || (pending && !refresh)) return;
    pending?.abort();
    const request = new AbortController();
    pending = request;
    try {
      const response = await fetch('/api/notifications', { cache: 'no-store', signal: request.signal });
      if (pending !== request) return;
      if (response.status === 401) { updateHeaderAccount(null); return; }
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (pending !== request) return;
      if (announce && hasLoaded) {
        const previousIds = new Set(entries.map(entry => entry.id));
        const newEntry = data.notifications.find(entry => !entry.readAt && !previousIds.has(entry.id));
        if (newEntry) {
          showToast(newEntry);
          window.dispatchEvent(new Event('cinemarate:notifications-received'));
        }
      }
      entries = data.notifications;
      unreadCount = data.unreadCount;
      hasLoaded = true;
      statusError = '';
      renderNotifications();
    } catch {
      if (pending !== request) return;
      statusError = 'Не вдалося завантажити сповіщення.';
      renderNotifications();
    } finally {
      if (pending === request) pending = undefined;
    }
  }

  function setOpen(open) {
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
  }
  button.addEventListener('click', () => {
    const open = panel.hidden;
    setOpen(open);
    if (open) loadNotifications({ announce: true });
  });
  readAll.addEventListener('click', async () => {
    readAll.disabled = true;
    try {
      const response = await fetch('/api/notifications/read-all', { method: 'POST' });
      if (!response.ok) throw new Error();
      window.dispatchEvent(new Event('cinemarate:notifications-changed'));
      button.focus();
    } catch {
      statusError = 'Не вдалося позначити сповіщення прочитаними.';
      renderNotifications();
    } finally { readAll.disabled = false; }
  });
  document.addEventListener('pointerdown', event => {
    if (!panel.contains(event.target) && !button.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || panel.hidden) return;
    const hadFocus = panel.contains(document.activeElement);
    setOpen(false);
    if (hadFocus) button.focus();
  });
  const accountLink=document.querySelector('#header-account');
  function updateHeaderAccount(user){
    const signedIn = Boolean(user);
    if (user?.id !== currentUserId) {
      pending?.abort();
      pending = undefined;
      entries = [];
      unreadCount = 0;
      hasLoaded = false;
      statusError = '';
      toast.classList.remove('is-visible');
      toastEntry = undefined;
      clearTimeout(hideToastTimer);
      currentUserId = user?.id;
      setOpen(false);
      renderNotifications();
    }
    button.hidden = !signedIn;
    watchlistLink.href=signedIn?'watchlist.html':'/?auth=login&next=watchlist';
    footer?.querySelector('a[href="watchlist.html"],a[href*="next=watchlist"]')?.setAttribute('href',signedIn?'watchlist.html':'/?auth=login&next=watchlist');
    if(accountLink){accountLink.href=signedIn?'profile.html':'/?auth=login';accountLink.textContent=signedIn?(user.nickname||user.name):'Увійти';}
    if (signedIn && !hasLoaded) loadNotifications();
  }
  let accountEventReceived = false;
  window.addEventListener('cinemarate:user', event => {
    accountEventReceived = true;
    updateHeaderAccount(event.detail?.user || null);
  });
  fetch('/api/auth/me', { cache: 'no-store' })
    .then(response => response.ok ? response.json() : {})
    .then(({ user }) => { if (!accountEventReceived) updateHeaderAccount(user); })
    .catch(() => {});
  refreshHeaderLabels();
  document.addEventListener('cinemarate:language', () => {
    refreshHeaderLabels();
    renderNotifications();
    if (toastEntry) toast.textContent = contentFor(toastEntry);
  });
  window.addEventListener('cinemarate:notifications-changed', () => loadNotifications({ refresh: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadNotifications({ announce: true }); });
  window.setInterval(() => { if (!document.hidden) loadNotifications({ announce: true }); }, 45_000);
})();
