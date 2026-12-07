(() => {
  const header = document.querySelector('.header');
  if (!header) return;
  const footer=document.querySelector('.footer');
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
  const readAll = document.createElement('button'); readAll.type = 'button'; readAll.textContent = 'Прочитати всі';
  heading.append(title, readAll);
  const list = document.createElement('div'); list.className = 'header-notification-list'; list.setAttribute('aria-live','polite');
  const empty = document.createElement('p'); empty.className = 'header-notification-empty'; empty.textContent = 'Поки немає сповіщень.';
  const allLink = document.createElement('a'); allLink.className = 'header-notification-all'; allLink.href = 'profile.html#notifications-panel'; allLink.textContent = 'Усі сповіщення →';
  panel.append(heading,list,empty,allLink); actions.prepend(panel,watchlistLink,button);
  function refreshHeaderLabels(){
    const english=window.CinemaI18n?.language==='en';
    watchlistLabel.textContent=english?'Watchlist':'Список перегляду';
    watchlistLink.setAttribute('aria-label',english?'Open Watchlist':'Відкрити список перегляду');
    button.setAttribute('aria-label',english?'Notifications':'Сповіщення');
    panel.setAttribute('aria-label',english?'Notifications':'Сповіщення');
    title.textContent=english?'Notifications':'Сповіщення';
    readAll.textContent=english?'Mark all as read':'Прочитати всі';
    empty.textContent=english?'No notifications yet.':'Поки немає сповіщень.';
    allLink.textContent=english?'All notifications →':'Усі сповіщення →';
  }
  refreshHeaderLabels();
  let signedIn = false; let loading = false; let previousIds = new Set(); let hideToastTimer;
  const toast = document.createElement('div'); toast.className='notification-toast';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');document.body.append(toast);
  async function loadNotifications(announce = false) {
    if (loading) return;
    loading=true;
    try {
      const response=await fetch('/api/notifications',{cache:'no-store'});
      if(response.status===401){signedIn=false;button.hidden=true;panel.hidden=true;return;}
      if(!response.ok)throw new Error();
      signedIn=true;button.hidden=false;
      const data=await response.json();const entries=data.notifications||[];
      const count=button.querySelector('.header-notification-count');count.hidden=!data.unreadCount;count.textContent=data.unreadCount>99?'99+':String(data.unreadCount);
      list.replaceChildren();empty.hidden=entries.length>0;readAll.hidden=!data.unreadCount;
      entries.forEach(entry=>{
        const link=document.createElement('a');link.className=`header-notification-item${entry.readAt?'':' is-unread'}`;link.href=`title.html?item=${encodeURIComponent(entry.titleId)}`;
        const message=document.createElement('span');message.textContent=window.CinemaI18n?.notificationMessage(entry)||entry.message;
        const time=document.createElement('time');time.dateTime=entry.createdAt;time.textContent=new Intl.DateTimeFormat(window.CinemaI18n?.locale||'uk-UA',{dateStyle:'medium',timeStyle:'short'}).format(new Date(entry.createdAt));
        link.append(message,time);link.addEventListener('click',async event=>{if(!entry.readAt){event.preventDefault();try{await fetch(`/api/notifications/${encodeURIComponent(entry.id)}/read`,{method:'POST'});}finally{location.assign(link.href);}}});list.append(link);
      });
      if(announce){const newEntry=entries.find(entry=>!entry.readAt&&!previousIds.has(entry.id));if(newEntry){toast.textContent=window.CinemaI18n?.notificationMessage(newEntry)||newEntry.message;toast.classList.add('is-visible');clearTimeout(hideToastTimer);hideToastTimer=setTimeout(()=>toast.classList.remove('is-visible'),5500);}}
      previousIds=new Set(entries.map(entry=>entry.id));
    }catch{button.hidden=!signedIn;}
    finally{loading=false;}
  }
  button.addEventListener('click',()=>{const open=panel.hidden;panel.hidden=!open;button.setAttribute('aria-expanded',String(open));if(open)loadNotifications();});
  readAll.addEventListener('click',async()=>{readAll.disabled=true;try{await fetch('/api/notifications/read-all',{method:'POST'});await loadNotifications();}finally{readAll.disabled=false;}});
  document.addEventListener('pointerdown',event=>{if(!panel.contains(event.target)&&!button.contains(event.target)){panel.hidden=true;button.setAttribute('aria-expanded','false');}});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){panel.hidden=true;button.setAttribute('aria-expanded','false');}});
  const accountLink=document.querySelector('#header-account');
  function updateHeaderAccount(user){
    signedIn=Boolean(user);button.hidden=!signedIn;
    watchlistLink.href=signedIn?'watchlist.html':'/?auth=login&next=watchlist';
    footer?.querySelector('a[href="watchlist.html"],a[href*="next=watchlist"]')?.setAttribute('href',signedIn?'watchlist.html':'/?auth=login&next=watchlist');
    if(accountLink){accountLink.href=signedIn?'profile.html':'/?auth=login';accountLink.textContent=signedIn?(user.nickname||user.name):'Увійти';}
    if(signedIn)loadNotifications();
    else{panel.hidden=true;button.setAttribute('aria-expanded','false');}
  }
  window.addEventListener('cinemarate:user',event=>updateHeaderAccount(event.detail?.user||null));
  fetch('/api/auth/me',{cache:'no-store'}).then(response=>response.json()).then(({user})=>updateHeaderAccount(user)).catch(()=>{});
  document.addEventListener('cinemarate:language',()=>{refreshHeaderLabels();if(signedIn)loadNotifications();});
  window.setInterval(()=>{if(signedIn)loadNotifications(true);},45000);
})();
