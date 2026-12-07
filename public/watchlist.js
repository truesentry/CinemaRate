(() => {
  let loading;
  let currentUser;
  let entries=[];
  let savedIds=new Set();
  let toastTimer;
  let toastState=null;
  const toast=document.createElement('div');toast.className='watchlist-toast';toast.hidden=true;toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');
  const toastText=document.createElement('span');const toastClose=document.createElement('button');toastClose.type='button';toastClose.className='watchlist-toast-close';toastClose.setAttribute('aria-label','Закрити повідомлення');toastClose.textContent='×';toast.append(toastText,toastClose);document.body.append(toast);
  toastClose.addEventListener('click',()=>{clearTimeout(toastTimer);toast.hidden=true;});
  function showToast(saved){toastState=saved;toastText.textContent=window.CinemaI18n?.t(saved?'watchlistAdded':'watchlistRemoved')||(saved?'Тайтл додано до списку перегляду.':'Тайтл прибрано зі списку перегляду.');toast.hidden=false;toast.classList.remove('is-visible');void toast.offsetWidth;toast.classList.add('is-visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>{toast.classList.remove('is-visible');setTimeout(()=>{toast.hidden=true;},220);},3800);}
  async function load(force=false) {
    if(force)loading=null;
    if(!loading)loading=fetch('/api/auth/me',{cache:'no-store'}).then(response=>response.json()).then(async ({user})=>{
      currentUser=user;
      if(!user){entries=[];savedIds=new Set();return entries;}
      const response=await fetch('/api/watchlist',{cache:'no-store'});
      const result=await response.json();
      if(!response.ok)throw new Error(result.message||'Не вдалося завантажити список перегляду.');
      entries=result.items||[];savedIds=new Set(entries.map(entry=>entry.titleId));return entries;
    });
    return loading;
  }
  function paint(button) {
    const saved=savedIds.has(button.dataset.watchlistTitle);
    button.setAttribute('aria-pressed',String(saved));button.classList.toggle('is-saved',saved);
    const name=button.dataset.watchlistName||'тайтл';const english=window.CinemaI18n?.language==='en';
    const savedLabel=button.dataset.removeLabel||'✓ У списку';const addLabel=button.dataset.addLabel||'＋ До списку';
    const iconOnly=/^[＋+−✓-]$/.test(addLabel)&&/^[＋+−✓-]$/.test(savedLabel);
    button.textContent=iconOnly?(saved?savedLabel:addLabel):english?(saved?'✓ In Watchlist':'＋ Watchlist'):(saved?'✓ У списку':'＋ До списку');
    button.setAttribute('aria-label',saved?(english?`Remove “${name}” from Watchlist`:`Видалити «${name}» зі списку перегляду`):(english?`Add “${name}” to Watchlist`:`Додати «${name}» до списку перегляду`));
  }
  function paintAll() { document.querySelectorAll('[data-watchlist-title]').forEach(paint); }
  async function toggle(button) {
    const id=button.dataset.watchlistTitle;
    if(!id)return;
    button.disabled=true;
    try {
      await load();
      if(!currentUser){location.href='/?auth=login&next=watchlist';return;}
      const wasSaved=savedIds.has(id);
      const response=await fetch(wasSaved?`/api/watchlist/${encodeURIComponent(id)}`:'/api/watchlist',{method:wasSaved?'DELETE':'POST',headers:wasSaved?{}:{'Content-Type':'application/json'},body:wasSaved?undefined:JSON.stringify({titleId:id})});
      const result=await response.json();
      if(!response.ok){if(response.status===401){location.href='/?auth=login&next=watchlist';return;}throw new Error(result.message||'Не вдалося оновити список перегляду.');}
      if(result.saved){const title=(window.CinemaCatalog||[]).find(item=>item.id===id);savedIds.add(id);entries=[{titleId:id,addedAt:new Date().toISOString(),title},...entries.filter(entry=>entry.titleId!==id)];}
      else {savedIds.delete(id);entries=entries.filter(entry=>entry.titleId!==id);}
      paintAll();document.dispatchEvent(new CustomEvent('cinemarate:watchlist',{detail:{titleId:id,saved:result.saved}}));
      showToast(Boolean(result.saved));
    } catch(error) { button.title=error.message;button.classList.add('has-error');setTimeout(()=>button.classList.remove('has-error'),2200); }
    finally { button.disabled=false; }
  }
  document.addEventListener('click',event=>{const button=event.target.closest('[data-watchlist-title]');if(!button)return;event.preventDefault();event.stopPropagation();toggle(button);});
  window.CinemaWatchlist={load,has:id=>savedIds.has(id),toggle:button=>toggle(button),paintAll};
  document.addEventListener('cinemarate:language',()=>paintAll());
  document.addEventListener('cinemarate:language',()=>{if(toastState!==null&&!toast.hidden)toastText.textContent=window.CinemaI18n?.t(toastState?'watchlistAdded':'watchlistRemoved')||'';});
  load().then(paintAll).catch(()=>{});
})();
