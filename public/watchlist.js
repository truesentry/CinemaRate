(() => {
  let loading;
  let currentUser;
  let loaded = false;
  let sessionVersion = 0;
  let entries=[];
  let savedIds=new Set();
  let toastTimer;
  let toastHideTimer;
  let toastState=null;
  const toast=document.createElement('div');toast.className='watchlist-toast';toast.hidden=true;toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');
  const toastText=document.createElement('span');const toastClose=document.createElement('button');toastClose.type='button';toastClose.className='watchlist-toast-close';toastClose.setAttribute('aria-label','Закрити повідомлення');toastClose.textContent='×';toast.append(toastText,toastClose);document.body.append(toast);
  toastClose.addEventListener('click',()=>{clearTimeout(toastTimer);clearTimeout(toastHideTimer);toast.hidden=true;});
  function showToast(saved, error){toastState=saved;toastText.textContent=error||window.CinemaI18n?.t(saved?'watchlistAdded':'watchlistRemoved')||(saved?'Тайтл додано до списку перегляду.':'Тайтл прибрано зі списку перегляду.');toast.hidden=false;toast.classList.remove('is-visible');void toast.offsetWidth;toast.classList.add('is-visible');clearTimeout(toastTimer);clearTimeout(toastHideTimer);toastTimer=setTimeout(()=>{toast.classList.remove('is-visible');toastHideTimer=setTimeout(()=>{toast.hidden=true;},220);},3800);}
  async function load(force=false) {
    if (loading) return loading;
    if (loaded && !force) return entries;
    const version = sessionVersion;
    loading = (async () => {
      let user = currentUser;
      if (user === undefined || force) {
        const response = await fetch('/api/auth/me', { cache: 'no-store' });
        if (!response.ok) throw new Error('Не вдалося перевірити сесію.');
        if (version !== sessionVersion) return load();
        user = (await response.json()).user;
      }
      let items = [];
      if (user) {
        const result = await fetch('/api/watchlist', { cache: 'no-store' });
        const data = await result.json();
        if (!result.ok) throw new Error(data.message || 'Не вдалося завантажити список перегляду.');
        items = data.items || [];
      }
      if (version !== sessionVersion) return load();
      currentUser = user;
      entries = items;
      savedIds = new Set(entries.map(entry => entry.titleId));
      loaded = true;
      return entries;
    })().finally(() => { if (version === sessionVersion) loading = undefined; });
    return loading;
  }
  function paint(button) {
    const saved=savedIds.has(button.dataset.watchlistTitle);
    button.setAttribute('aria-pressed',String(saved));button.classList.toggle('is-saved',saved);
    const name=button.dataset.watchlistName||'тайтл';const english=window.CinemaI18n?.language==='en';
    const savedLabel=button.dataset.removeLabel||'✓ У списку';const addLabel=button.dataset.addLabel||'＋ До списку';
    const iconOnly=/^[＋+−✓-]$/.test(addLabel)&&/^[＋+−✓-]$/.test(savedLabel);
    button.textContent=iconOnly?(saved?savedLabel:addLabel):english?(saved?'✓ In Watchlist':'＋ Watchlist'):(saved?'✓ У списку':'＋ До списку');
    if (button.classList.contains('watchlist-remove-button')) button.textContent = english ? 'Remove' : 'Прибрати';
    button.setAttribute('aria-label',saved?(english?`Remove “${name}” from Watchlist`:`Видалити «${name}» зі списку перегляду`):(english?`Add “${name}” to Watchlist`:`Додати «${name}» до списку перегляду`));
  }
  function paintAll() { document.querySelectorAll('[data-watchlist-title]').forEach(paint); }
  async function toggle(button) {
    const id=button.dataset.watchlistTitle;
    if(!id)return;
    button.disabled=true;
    try {
      await load();
      if(!currentUser){location.href='/?auth=login&next=title&item='+encodeURIComponent(id);return;}
      const version = sessionVersion;
      const wasSaved=savedIds.has(id);
      const response=await fetch(wasSaved?`/api/watchlist/${encodeURIComponent(id)}`:'/api/watchlist',{method:wasSaved?'DELETE':'POST',headers:wasSaved?{}:{'Content-Type':'application/json'},body:wasSaved?undefined:JSON.stringify({titleId:id})});
      const result=await response.json();
      if (version !== sessionVersion) return;
      if(!response.ok){if(response.status===401){location.href='/?auth=login&next=title&item='+encodeURIComponent(id);return;}throw new Error(result.message||'Не вдалося оновити список перегляду.');}
      if(result.saved){const title=(window.CinemaCatalog||[]).find(item=>item.id===id);savedIds.add(id);entries=[{titleId:id,addedAt:new Date().toISOString(),title},...entries.filter(entry=>entry.titleId!==id)];}
      else {savedIds.delete(id);entries=entries.filter(entry=>entry.titleId!==id);}
      paintAll();document.dispatchEvent(new CustomEvent('cinemarate:watchlist',{detail:{titleId:id,saved:result.saved}}));
      showToast(Boolean(result.saved));
    } catch(error) { showToast(null,error.message);button.title=error.message;button.classList.add('has-error');setTimeout(()=>button.classList.remove('has-error'),2200); }
    finally { button.disabled=false; }
  }
  document.addEventListener('click',event=>{const button=event.target.closest('[data-watchlist-title]');if(!button)return;event.preventDefault();event.stopPropagation();toggle(button);});
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    load(true).then(() => {
      paintAll();
      document.dispatchEvent(new Event('cinemarate:watchlist-restored'));
    }).catch(() => {});
  });
  window.CinemaWatchlist={load,has:id=>savedIds.has(id),toggle:button=>toggle(button),paintAll};
  window.addEventListener('cinemarate:user', event => {
    const user = event.detail?.user;
    if (loaded && user?.id === currentUser?.id) return;
    sessionVersion += 1;
    loaded = false;
    currentUser = user || null;
    loading = undefined;
    entries = [];
    savedIds = new Set();
    paintAll();
    load().then(paintAll).catch(() => {});
  });
  document.addEventListener('cinemarate:language',()=>paintAll());
  document.addEventListener('cinemarate:language',()=>{if(toastState!==null&&!toast.hidden)toastText.textContent=window.CinemaI18n?.t(toastState?'watchlistAdded':'watchlistRemoved')||'';});
  load().then(paintAll).catch(()=>{});
})();
