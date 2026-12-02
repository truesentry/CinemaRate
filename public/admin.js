const statusLine = document.querySelector('#admin-status');
const usersHost = document.querySelector('#admin-users');
const roleNames = { user: 'Користувач', producer: 'Продюсер', admin: 'Адміністратор' };

async function api(url, options) {
  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.message || 'Запит не виконано.'), { status: response.status });
  return result;
}

function renderUser(user, currentUserId) {
  const card = document.createElement('article');
  card.className = 'admin-user-card';
  const identity = document.createElement('div');
  identity.className = 'admin-user-identity';
  const name = document.createElement('strong');
  name.textContent = user.name;
  const email = document.createElement('span');
  email.textContent = user.email;
  identity.append(name, email);
  card.append(identity);

  if (user.role === 'admin') {
    const badge = document.createElement('span');
    badge.className = 'role-badge role-admin';
    badge.textContent = roleNames.admin;
    card.append(badge);
  } else {
    const form = document.createElement('form');
    form.className = 'admin-role-form';
    const select = document.createElement('select');
    select.setAttribute('aria-label', `Роль користувача ${user.name}`);
    for (const role of ['user', 'producer']) {
      const option = document.createElement('option');
      option.value = role;
      option.textContent = roleNames[role];
      option.selected = user.role === role;
      select.append(option);
    }
    const save = document.createElement('button');
    save.type = 'submit';
    save.className = 'primary-button';
    save.textContent = 'Зберегти';
    save.disabled = user.id === currentUserId;
    if (user.id === currentUserId) select.disabled = true;
    const feedback = document.createElement('span');
    feedback.className = 'admin-role-feedback';
    feedback.setAttribute('role', 'status');
    form.append(select, save, feedback);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (select.value === user.role) { feedback.textContent = 'Роль не змінена.'; return; }
      select.disabled = true;
      save.disabled = true;
      feedback.textContent = 'Зберігаємо…';
      try {
        const result = await api(`/api/admin/users/${encodeURIComponent(user.id)}/role`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: select.value })
        });
        user.role = result.user.role;
        feedback.textContent = 'Роль оновлено.';
      } catch (error) {
        feedback.textContent = error.message;
        select.value = user.role;
      } finally { select.disabled = false; save.disabled = false; }
    });
    card.append(form);
  }
  return card;
}

async function loadAdmin() {
  try {
    const { user } = await api('/api/auth/me');
    if (!user) { location.replace('/?auth=login&next=admin'); return; }
    if (!['admin','producer'].includes(user.role)) {
      statusLine.hidden = true;
      document.querySelector('#admin-denied').hidden = false;
      return;
    }
    document.querySelector('#content-manager').hidden = false;
    if (user.role === 'admin') {
      document.querySelector('#admin-role-manager').hidden = false;
      const { users } = await api('/api/admin/users');
      usersHost.replaceChildren(...users.map(entry => renderUser(entry, user.id)));
      statusLine.textContent = `Акаунтів у CinemaRate: ${users.length}.`;
    } else statusLine.textContent = 'Панель продюсера: каталог і календар релізів.';
    await Promise.all([loadManagedTitles(),loadManagedReleases()]);
  } catch (error) {
    statusLine.textContent = error.message || 'Не вдалося завантажити акаунти.';
  }
}

const titleForm=document.querySelector('#new-title-form');
const releaseForm=document.querySelector('#new-release-form');
function formPayload(form){return Object.fromEntries(new FormData(form).entries());}
let managedTitles=[];
const titlesHost=document.querySelector('#managed-titles');
const titleTypeNames={movie:'Фільм',series:'Серіал',anime:'Аніме'};
const coverFileInput=document.querySelector('#title-cover-file');
const coverPreview=document.querySelector('#title-cover-preview');
let coverPreviewObjectUrl=null;
function setCoverPreview(url){
  if(coverPreviewObjectUrl){URL.revokeObjectURL(coverPreviewObjectUrl);coverPreviewObjectUrl=null;}
  if(url){coverPreview.src=url;coverPreview.hidden=false;}else{coverPreview.removeAttribute('src');coverPreview.hidden=true;}
}
function resetTitleForm(){
  titleForm.reset();delete titleForm.dataset.editId;
  document.querySelector('#title-form-heading').textContent='Додати тайтл';
  titleForm.querySelector('button[type=submit]').textContent='Додати до каталогу';
  document.querySelector('#cancel-title-edit').hidden=true;
  document.querySelector('#remove-title-cover').hidden=true;
  document.querySelector('#title-cover-feedback').textContent='';
  setCoverPreview('');
}
function fillTitleForm(item){
  for(const key of ['title','ukTitle','type','year','genre','source','creditsLabel','description']) titleForm.elements[key].value=item[key]??'';
  titleForm.elements.credits.value=(item.credits||[]).join(', ');
  titleForm.dataset.editId=item.id;
  coverFileInput.value='';setCoverPreview(item.posterUrl||'');
  document.querySelector('#remove-title-cover').hidden=!item.posterUrl;
  document.querySelector('#title-cover-feedback').textContent='';
  document.querySelector('#title-form-heading').textContent=`Редагувати: ${item.ukTitle}`;
  titleForm.querySelector('button[type=submit]').textContent='Зберегти зміни';
  document.querySelector('#cancel-title-edit').hidden=false;
  titleForm.scrollIntoView({behavior:'smooth',block:'center'});
}
function renderManagedTitles(){
  const query=document.querySelector('#manage-title-search').value.trim().toLocaleLowerCase('uk');
  const filtered=managedTitles.filter(item=>`${item.ukTitle} ${item.title} ${item.type} ${item.year}`.toLocaleLowerCase('uk').includes(query));
  document.querySelector('#managed-title-count').textContent=`${filtered.length} із ${managedTitles.length}`;
  titlesHost.replaceChildren();
  if(!filtered.length){const empty=document.createElement('p');empty.className='manager-empty';empty.textContent='За цим пошуком тайтлів не знайдено.';titlesHost.append(empty);return;}
  for(const item of filtered){
    const row=document.createElement('article');row.className='managed-title-row';
    const identity=document.createElement('div');identity.className='managed-title-identity';
    const name=document.createElement('strong');name.textContent=item.ukTitle;
    const meta=document.createElement('span');meta.textContent=`${item.title} · ${titleTypeNames[item.type]} · ${item.year}`;
    identity.append(name,meta);
    const actions=document.createElement('div');actions.className='managed-title-actions';
    const edit=document.createElement('button');edit.type='button';edit.className='cancel-edit';edit.textContent='Редагувати картку';edit.addEventListener('click',()=>fillTitleForm(item));
    const open=document.createElement('a');open.className='cancel-edit';open.href=`title.html?item=${encodeURIComponent(item.id)}`;open.textContent='Трейлер та сторінка ↗';
    actions.append(edit,open);row.append(identity,actions);titlesHost.append(row);
  }
}
async function loadManagedTitles(){const {titles}=await api('/api/manage/titles');managedTitles=titles;renderManagedTitles();}
document.querySelector('#manage-title-search').addEventListener('input',renderManagedTitles);
document.querySelector('#cancel-title-edit').addEventListener('click',()=>{resetTitleForm();document.querySelector('#title-form-feedback').textContent='';});
coverFileInput.addEventListener('change',()=>{
  const file=coverFileInput.files?.[0];
  if(!file){const item=managedTitles.find(entry=>entry.id===titleForm.dataset.editId);setCoverPreview(item?.posterUrl||'');return;}
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024){
    coverFileInput.value='';const item=managedTitles.find(entry=>entry.id===titleForm.dataset.editId);setCoverPreview(item?.posterUrl||'');
    document.querySelector('#title-cover-feedback').textContent='Оберіть PNG, JPG або WebP до 8 МБ.';return;
  }
  if(coverPreviewObjectUrl)URL.revokeObjectURL(coverPreviewObjectUrl);
  coverPreviewObjectUrl=URL.createObjectURL(file);coverPreview.src=coverPreviewObjectUrl;coverPreview.hidden=false;
  document.querySelector('#title-cover-feedback').textContent=`Попередній перегляд · ${(file.size/1024/1024).toFixed(1)} МБ`;
});
document.querySelector('#remove-title-cover').addEventListener('click',async()=>{
  const id=titleForm.dataset.editId;if(!id)return;
  const button=document.querySelector('#remove-title-cover');button.disabled=true;
  try{
    await api(`/api/manage/titles/${encodeURIComponent(id)}/cover`,{method:'DELETE'});
    const title=managedTitles.find(item=>item.id===id);if(title)delete title.posterUrl;
    coverFileInput.value='';setCoverPreview('');button.hidden=true;
    document.querySelector('#title-cover-feedback').textContent='Обкладинку прибрано.';
    await loadManagedTitles();
  }catch(error){document.querySelector('#title-cover-feedback').textContent=error.message;}
  finally{button.disabled=false;}
});
titleForm.addEventListener('submit',async event=>{
  event.preventDefault(); const feedback=document.querySelector('#title-form-feedback'); feedback.textContent='';
  if(!titleForm.reportValidity())return;
  const coverFile=coverFileInput.files?.[0]||null;
  if(coverFile&&(!['image/png','image/jpeg','image/webp'].includes(coverFile.type)||coverFile.size>8*1024*1024)){document.querySelector('#title-cover-feedback').textContent='Оберіть PNG, JPG або WebP до 8 МБ.';return;}
  const payload=formPayload(titleForm);delete payload.coverFile;payload.year=Number(payload.year);payload.credits=payload.credits.split(',').map(name=>name.trim()).filter(Boolean);
  const id=titleForm.dataset.editId;const url=id?`/api/manage/titles/${encodeURIComponent(id)}`:'/api/manage/titles';
  let newlyCreated=false;
  try{
    const result=await api(url,{method:id?'PATCH':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    const savedId=id||result.item.id;
    if(coverFile){
      titleForm.dataset.editId=savedId;
      if(!id){newlyCreated=true;document.querySelector('#title-form-heading').textContent=`Редагувати: ${result.item.ukTitle}`;titleForm.querySelector('button[type=submit]').textContent='Зберегти зміни';document.querySelector('#cancel-title-edit').hidden=false;}
      await api(`/api/manage/titles/${encodeURIComponent(savedId)}/cover`,{method:'PUT',headers:{'Content-Type':coverFile.type},body:coverFile});
    }
    resetTitleForm();feedback.textContent=id?'Картку тайтлу оновлено.':'Тайтл додано.';
    await Promise.all([loadManagedTitles(),loadManagedReleases()]);
  }
  catch(error){feedback.textContent=newlyCreated?`Тайтл додано, але обкладинку не збережено: ${error.message} Повтори збереження, щоб спробувати ще раз.`:error.message;}
});
releaseForm.addEventListener('submit',async event=>{
  event.preventDefault(); const feedback=releaseForm.querySelector('.manager-feedback'); feedback.textContent='';
  const date=releaseForm.elements.date.value,month=releaseForm.elements.month.value;
  if(Boolean(date)===Boolean(month)){feedback.textContent='Вкажіть точну дату або місяць, але не обидва поля.';return;}
  if(!releaseForm.reportValidity())return;
  const payload=formPayload(releaseForm); if(date)delete payload.month;else delete payload.date;
  const id=releaseForm.dataset.editId; const url=id?`/api/manage/releases/${encodeURIComponent(id)}`:'/api/manage/releases';
  try{await api(url,{method:id?'PATCH':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});releaseForm.reset();delete releaseForm.dataset.editId;releaseForm.querySelector('button[type=submit]').textContent='Додати подію';feedback.textContent=id?'Подію оновлено.':'Подію додано.';await loadManagedReleases();}
  catch(error){feedback.textContent=error.message;}
});
async function loadManagedReleases(){
  const {releases,titles}=await api('/api/manage/releases'); const select=releaseForm.elements.titleId;
  const selected=select.value; select.replaceChildren(new Option('Оберіть тайтл',''),...titles.map(t=>new Option(`${t.ukTitle} · ${{movie:'фільм',series:'серіал',anime:'аніме'}[t.type]}`,t.id)));if(selected)select.value=selected;
  const host=document.querySelector('#managed-releases');host.replaceChildren();
  for(const entry of releases){const row=document.createElement('article');row.className='managed-release-row';const title=document.createElement('strong');title.textContent=titles.find(t=>t.id===entry.titleId)?.ukTitle||'Тайтл';const date=document.createElement('span');date.textContent=entry.date||`${entry.month} · день не визначено`;const edit=document.createElement('button');edit.type='button';edit.className='cancel-edit';edit.textContent='Редагувати подію';edit.addEventListener('click',()=>{releaseForm.dataset.editId=entry.id;releaseForm.elements.titleId.value=entry.titleId;releaseForm.elements.eventLabel.value=entry.eventLabel;releaseForm.elements.date.value=entry.date||'';releaseForm.elements.month.value=entry.month||'';releaseForm.elements.market.value=entry.market;releaseForm.elements.platform.value=entry.platform;releaseForm.elements.sourceUrl.value=entry.sourceUrl;releaseForm.querySelector('button[type=submit]').textContent='Зберегти подію';releaseForm.scrollIntoView({behavior:'smooth',block:'center'});});const remove=document.createElement('button');remove.type='button';remove.className='cancel-edit';remove.textContent='Видалити';remove.addEventListener('click',async()=>{if(!confirm('Видалити цю подію з календаря?'))return;try{await api(`/api/manage/releases/${encodeURIComponent(entry.id)}`,{method:'DELETE'});await loadManagedReleases();}catch(error){statusLine.textContent=error.message;}});row.append(title,date,edit,remove);host.append(row);}
}

loadAdmin();
