(() => {
  const header=document.querySelector('.header');
  const actions=header?.querySelector('.header-actions');
  if(!header||!actions)return;
  const t=(key,fallback)=>window.CinemaI18n?.t(key)||fallback;
  let open=false;

  const menu=document.createElement('div');menu.className='account-menu';menu.hidden=true;
  const trigger=document.createElement('button');trigger.type='button';trigger.className='account-menu-trigger';trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-haspopup','menu');
  const avatar=document.createElement('span');avatar.className='account-menu-avatar';avatar.setAttribute('aria-hidden','true');
  const name=document.createElement('span');name.className='account-menu-name';name.translate=false;
  const chevron=document.createElement('span');chevron.className='account-menu-chevron';chevron.setAttribute('aria-hidden','true');chevron.innerHTML='<svg viewBox="0 0 16 16" focusable="false"><path d="m4 6 4 4 4-4"/></svg>';
  trigger.append(avatar,name,chevron);
  const popup=document.createElement('nav');popup.className='account-menu-popup';popup.setAttribute('role','menu');popup.setAttribute('aria-label',t('accountMenu','Меню акаунта'));popup.hidden=true;
  const linkItems=[
    ['profile.html','profile','Мій профіль'],
    ['watchlist.html','watchlist','Мій список перегляду'],
    ['profile.html#ratings-summary','ratings','Мої оцінки'],
    ['profile.html#my-reviews','reviews','Мої відгуки'],
    ['support.html','support','Підтримати CinemaRate'],
    ['profile.html#settings','settings','Налаштування акаунта']
  ];
  const linkElements=[];
  for(const [href,key,fallback] of linkItems){const link=document.createElement('a');link.href=href;link.setAttribute('role','menuitem');link.dataset.i18nKey=key;link.dataset.fallback=fallback;link.textContent=t(key,fallback);linkElements.push(link);popup.append(link);}
  const adminLink=document.createElement('a');adminLink.href='admin.html';adminLink.setAttribute('role','menuitem');adminLink.dataset.i18nKey='management';adminLink.textContent=t('management','Керування');adminLink.hidden=true;popup.append(adminLink);
  const signOut=document.createElement('button');signOut.type='button';signOut.setAttribute('role','menuitem');signOut.className='account-menu-signout';signOut.dataset.i18nKey='signOut';signOut.textContent=t('signOut','Вийти');popup.append(signOut);
  menu.append(trigger,popup);
  const headerWatchlist=actions.querySelector('.header-watchlist');
  const notificationPanel=actions.querySelector('.header-notification-panel');
  const notificationButton=actions.querySelector('.header-notification-button');
  const languageSwitch=actions.querySelector('.language-switch');
  const authActions=actions.querySelector('.auth-actions');
  const standaloneAccount=actions.querySelector('#header-account');
  actions.append(...[notificationPanel,headerWatchlist,languageSwitch,notificationButton,authActions,standaloneAccount,menu].filter(Boolean));

  function setOpen(value){open=value;popup.hidden=!value;trigger.setAttribute('aria-expanded',String(value));menu.classList.toggle('is-open',value);}
  trigger.addEventListener('click',()=>setOpen(!open));
  trigger.addEventListener('keydown', event => {
    if (!['ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    setOpen(true);
    const items = popup.querySelectorAll('[role="menuitem"]:not([hidden])');
    items[event.key === 'ArrowUp' ? items.length - 1 : 0]?.focus();
  });
  menu.addEventListener('focusout',event=>{if(event.relatedTarget && !menu.contains(event.relatedTarget))setOpen(false);});
  document.addEventListener('pointerdown',event=>{if(!menu.contains(event.target))setOpen(false);});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&open){setOpen(false);trigger.focus();}});
  popup.addEventListener('keydown',event=>{
    const items=[...popup.querySelectorAll('[role="menuitem"]:not([hidden])')];const index=items.indexOf(document.activeElement);
    if(!items.length||!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
    event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?items.length-1:(index+(event.key==='ArrowDown'?1:-1)+items.length)%items.length;items[next].focus();
  });
  popup.addEventListener('click',event=>{if(event.target.closest('a'))setOpen(false);});
  function refreshLabels(){
    linkElements.forEach(link=>link.textContent=t(link.dataset.i18nKey,link.dataset.fallback));
    adminLink.textContent=t('management','Керування');signOut.textContent=t('signOut','Вийти');
    popup.setAttribute('aria-label',t('accountMenu','Меню акаунта'));
    const action = window.CinemaI18n?.language === 'en' ? 'Open profile menu' : 'Відкрити меню профілю';
    trigger.setAttribute('aria-label', [action, name.textContent].filter(Boolean).join(' · '));
  }
  refreshLabels();
  document.addEventListener('cinemarate:language',refreshLabels);

  function ensureLogoutConfirmation(){
    if(window.confirmCinemaLogout)return;
    let dialog=document.querySelector('#account-logout-dialog');
    if(!dialog){dialog=document.createElement('dialog');dialog.id='account-logout-dialog';dialog.className='logout-dialog';dialog.innerHTML='<form method="dialog"><span class="logout-dialog-icon" aria-hidden="true">↗</span><p class="eyebrow"></p><h2></h2><p class="logout-copy"></p><div class="logout-dialog-actions"><button type="submit" value="cancel" class="cancel-edit"></button><button type="submit" value="confirm" class="primary-button"></button></div></form>';document.body.append(dialog);}
    window.confirmCinemaLogout=()=>new Promise(resolve=>{
      dialog.querySelector('.eyebrow').textContent=t('accountLabel','АКАУНТ CINEMARATE');
      dialog.querySelector('h2').textContent=t('logoutTitle','Вийти з акаунта?');
      dialog.querySelector('.logout-copy').textContent=t('logoutQuestion','Ви впевнені, що хочете вийти з акаунта?');
      dialog.querySelector('[value="cancel"]').textContent=t('staySignedIn','Ні, залишитися');
      dialog.querySelector('[value="confirm"]').textContent=t('confirmSignOut','Так, вийти');
      const done=()=>{dialog.removeEventListener('close',onClose);resolve(dialog.returnValue==='confirm');};
      const onClose=done;dialog.addEventListener('close',onClose,{once:true});dialog.showModal();
    });
  }
  signOut.addEventListener('click',async()=>{
    setOpen(false);ensureLogoutConfirmation();
    const existing=document.querySelector('.profile-logout')||document.querySelector('#auth-form')?.closest('body')?.querySelector('.logout-button');
    if(existing?.isConnected){existing.click();return;}
    if(!await window.confirmCinemaLogout())return;
    signOut.disabled=true;
    try{const response=await fetch('/api/auth/logout',{method:'POST'});if(!response.ok)throw new Error();location.assign('index.html');}
    catch{signOut.disabled=false;signOut.textContent=t('logoutFailed','Не вдалося вийти. Спробуйте ще раз.');}
  });

  const loginButton=header.querySelector('.login');
  const oldAccount=header.querySelector('#header-account');
  if(header.querySelector('.user-menu'))header.querySelector('.user-menu').hidden=true;
  if(header.querySelector('.logout-button'))header.querySelector('.logout-button').hidden=true;
  function updateAccountMenu(user){
    if(!user){
      setOpen(false);menu.hidden=true;
      if(loginButton)loginButton.hidden=false;
      if(oldAccount){oldAccount.hidden=false;oldAccount.href='/?auth=login';oldAccount.textContent=t('signIn','Увійти');}
      return;
    }
    menu.hidden=false;
    if(loginButton)loginButton.hidden=true;
    if(oldAccount)oldAccount.hidden=true;
    const nickname=user.nickname||user.name||user.email;
    name.textContent=nickname;
    avatar.textContent=nickname.slice(0,1).toLocaleUpperCase();
    refreshLabels();
    if(user.avatarUrl){const image=document.createElement('img');image.src=user.avatarUrl;image.alt='';image.addEventListener('error',()=>{if(image.parentNode===avatar)avatar.textContent=nickname.slice(0,1).toLocaleUpperCase();});avatar.replaceChildren(image);}
    adminLink.hidden=!['admin','producer'].includes(user.role);
    window.CinemaI18n?.translateTree(menu);
  }
  // The home page owns session changes. Never let a slower initial request undo them.
  let sessionRevision = 0;
  window.addEventListener('cinemarate:user', event => {
    sessionRevision++;
    updateAccountMenu(event.detail?.user || null);
  });
  async function refreshAccount() {
    const revision = ++sessionRevision;
    try {
      const response = await fetch('/api/auth/me', {cache:'no-store'});
      if (!response.ok) return;
      const {user} = await response.json();
      if (revision === sessionRevision) {
        window.dispatchEvent(new CustomEvent('cinemarate:user', { detail: { user } }));
      }
    } catch { /* Keep the current controls available when offline. */ }
  }
  if (!document.querySelector('#auth-form')) {
    refreshAccount();
    window.addEventListener('pageshow', event => { if (event.persisted) refreshAccount(); });
  }
  window.addEventListener('storage',event=>{if(event.key==='cinemarate-language')window.CinemaI18n?.apply();});
})();
