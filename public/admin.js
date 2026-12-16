const statusLine = document.querySelector('#admin-status');
const usersHost = document.querySelector('#admin-users');
const roleNames = { user: 'Користувач', producer: 'Продюсер', admin: 'Адміністратор' };
const displayTitle = item => window.CinemaI18n?.titleName(item) || item.ukTitle;

async function api(url, options) {
  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.message || 'Запит не виконано.'), { status: response.status, errors: result.errors });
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
      document.querySelector('#admin-announcements').hidden = false;
      document.querySelector('#admin-role-manager').hidden = false;
      const { users } = await api('/api/admin/users');
      usersHost.replaceChildren(...users.map(entry => renderUser(entry, user.id)));
      const renderCount = () => {
        statusLine.textContent = (window.CinemaI18n?.language === 'en' ? 'CinemaRate accounts: ' : 'Акаунтів у CinemaRate: ') + users.length;
      };
      renderCount();
      document.addEventListener('cinemarate:language', renderCount);
    } else statusLine.textContent = 'Панель продюсера: каталог і календар релізів.';
    await Promise.all([loadManagedTitles(),loadManagedReleases()]);
  } catch (error) {
    statusLine.textContent = error.message || 'Не вдалося завантажити акаунти.';
  }
}

const titleForm=document.querySelector('#new-title-form');
const releaseForm=document.querySelector('#new-release-form');
titleForm.elements.year.max = CinemaValidation.maxYear();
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
  if (titleForm.hasAttribute('aria-busy')) return;
  FormFeedback.clear(titleForm);
  document.querySelector('#title-form-feedback').textContent = '';
  for(const key of ['title','ukTitle','type','year','genre','source','creditsLabel','description']) titleForm.elements[key].value=item[key]??'';
  titleForm.elements.descriptionEn.value=item.descriptionEn||item.description||'';
  titleForm.elements.credits.value=(item.credits||[]).join(', ');
  titleForm.dataset.editId=item.id;
  coverFileInput.value='';setCoverPreview(item.posterUrl||'');
  document.querySelector('#remove-title-cover').hidden=!item.posterUrl;
  document.querySelector('#title-cover-feedback').textContent='';
  document.querySelector('#title-form-heading').textContent=window.CinemaI18n?.language==='en'?`Edit: ${displayTitle(item)}`:`Редагувати: ${displayTitle(item)}`;
  titleForm.querySelector('button[type=submit]').textContent='Зберегти зміни';
  document.querySelector('#cancel-title-edit').hidden=false;
  titleForm.scrollIntoView({behavior:'smooth',block:'center'});
}
function renderManagedTitles(){
  const query=document.querySelector('#manage-title-search').value.trim().toLocaleLowerCase('uk');
  const filtered=managedTitles.filter(item=>`${item.ukTitle} ${item.title} ${item.type} ${item.year}`.toLocaleLowerCase('uk').includes(query));
  document.querySelector('#managed-title-count').textContent=window.CinemaI18n?.language==='en'?`${filtered.length} of ${managedTitles.length}`:`${filtered.length} із ${managedTitles.length}`;
  titlesHost.replaceChildren();
  if(!filtered.length){const empty=document.createElement('p');empty.className='manager-empty';empty.textContent=window.CinemaI18n?.language==='en'?'No titles match this search.':'За цим пошуком тайтлів не знайдено.';titlesHost.append(empty);return;}
  for(const item of filtered){
    const row=document.createElement('article');row.className='managed-title-row';
    const identity=document.createElement('div');identity.className='managed-title-identity';
    const name=document.createElement('strong');name.textContent=displayTitle(item);
    const meta=document.createElement('span');meta.textContent=`${item.title} · ${window.CinemaI18n?.translate(titleTypeNames[item.type])||titleTypeNames[item.type]} · ${item.year}`;
    identity.append(name,meta);
    const actions=document.createElement('div');actions.className='managed-title-actions';
    const edit=document.createElement('button');edit.type='button';edit.className='cancel-edit';edit.textContent=window.CinemaI18n?.language==='en'?'Edit title':'Редагувати картку';edit.addEventListener('click',()=>fillTitleForm(item));
    const open=document.createElement('a');open.className='cancel-edit';open.href=`title.html?item=${encodeURIComponent(item.id)}`;open.textContent=window.CinemaI18n?.language==='en'?'Trailer and page ↗':'Трейлер та сторінка ↗';
    actions.append(edit,open);row.append(identity,actions);titlesHost.append(row);
  }
}
async function loadManagedTitles(){const {titles}=await api('/api/manage/titles');managedTitles=titles;renderManagedTitles();}
document.querySelector('#manage-title-search').addEventListener('input',renderManagedTitles);
document.addEventListener('cinemarate:language',()=>{renderManagedTitles();const item=managedTitles.find(entry=>entry.id===titleForm.dataset.editId);if(item)document.querySelector('#title-form-heading').textContent=window.CinemaI18n?.language==='en'?`Edit: ${displayTitle(item)}`:`Редагувати: ${displayTitle(item)}`;});
document.querySelector('#cancel-title-edit').addEventListener('click',()=>{resetTitleForm();document.querySelector('#title-form-feedback').textContent='';});
coverFileInput.addEventListener('change',()=>{
  const file=coverFileInput.files?.[0];
  if(!file){const item=managedTitles.find(entry=>entry.id===titleForm.dataset.editId);setCoverPreview(item?.posterUrl||'');return;}
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||!file.size||file.size>8*1024*1024){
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
  if(titleForm.hasAttribute('aria-busy'))return;
  const coverFile=coverFileInput.files?.[0]||null;
  if(coverFile&&(!['image/png','image/jpeg','image/webp'].includes(coverFile.type)||!coverFile.size||coverFile.size>8*1024*1024)){document.querySelector('#title-cover-feedback').textContent='Оберіть PNG, JPG або WebP до 8 МБ.';return;}
  const payload=formPayload(titleForm);delete payload.coverFile;payload.credits=payload.credits.split(',').map(name=>name.trim()).filter(Boolean);
  const id=titleForm.dataset.editId;const url=id?`/api/manage/titles/${encodeURIComponent(id)}`:'/api/manage/titles';
  const {value, errors} = CinemaValidation.validateManagedTitle(payload);
  if (FormFeedback.show(titleForm, errors)) return;
  FormFeedback.pending(titleForm, true);
  let newlyCreated=false;
  try{
    const result=await api(url,{method:id?'PATCH':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)});
    const savedId=id||result.item.id;
    if(coverFile){
      titleForm.dataset.editId=savedId;
      if(!id){newlyCreated=true;document.querySelector('#title-form-heading').textContent=window.CinemaI18n?.language==='en'?`Edit: ${displayTitle(result.item)}`:`Редагувати: ${displayTitle(result.item)}`;titleForm.querySelector('button[type=submit]').textContent='Зберегти зміни';document.querySelector('#cancel-title-edit').hidden=false;}
      await api(`/api/manage/titles/${encodeURIComponent(savedId)}/cover`,{method:'PUT',headers:{'Content-Type':coverFile.type},body:coverFile});
    }
    resetTitleForm();feedback.textContent=id?'Картку тайтлу оновлено.':'Тайтл додано.';
    await Promise.all([loadManagedTitles(),loadManagedReleases()]);
  }
  catch(error){
    if (error.errors) {
      FormFeedback.pending(titleForm, false);
      FormFeedback.show(titleForm, error.errors);
    }
    feedback.textContent=newlyCreated?`Тайтл додано, але обкладинку не збережено: ${error.message} Повтори збереження, щоб спробувати ще раз.`:error.message;
  } finally { FormFeedback.pending(titleForm, false); }
});
const cancelRelease = document.querySelector('#cancel-release-edit');
function resetReleaseForm() {
  releaseForm.reset();
  delete releaseForm.dataset.editId;
  releaseForm.querySelector('button[type=submit]').textContent = 'Додати подію';
  releaseForm.querySelector('.manager-feedback').textContent = '';
  cancelRelease.hidden = true;
}
cancelRelease.addEventListener('click', resetReleaseForm);
releaseForm.addEventListener('input', event => {
  if (['date','month'].includes(event.target.name)) {
    FormFeedback.clearField(releaseForm.elements.date);
    FormFeedback.clearField(releaseForm.elements.month);
  }
});
releaseForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (releaseForm.hasAttribute('aria-busy')) return;
  const feedback = releaseForm.querySelector('.manager-feedback');
  feedback.textContent = '';
  const { value, errors } = CinemaValidation.validateRelease(formPayload(releaseForm));
  if (releaseForm.elements.date.validity.badInput) errors.date = 'Вкажіть дійсну дату.';
  if (releaseForm.elements.month.validity.badInput) errors.month = 'Вкажіть місяць у форматі РРРР-ММ.';
  if (FormFeedback.show(releaseForm, errors)) return;
  const id = releaseForm.dataset.editId;
  const url = id ? `/api/manage/releases/${encodeURIComponent(id)}` : '/api/manage/releases';
  FormFeedback.pending(releaseForm, true);
  try {
    await api(url, { method: id ? 'PATCH' : 'POST', headers: { 'Content-Type':'application/json' }, body: JSON.stringify(value) });
    resetReleaseForm();
    feedback.textContent = id ? 'Подію оновлено.' : 'Подію додано.';
    await loadManagedReleases();
  } catch (error) {
    feedback.textContent = error.message;
    if (error.errors) {
      FormFeedback.pending(releaseForm, false);
      FormFeedback.show(releaseForm, error.errors);
    }
  } finally {
    FormFeedback.pending(releaseForm, false);
  }
});
async function loadManagedReleases(){
  const {releases,titles}=await api('/api/manage/releases');
  const english=window.CinemaI18n?.language==='en';
  const names=Object.fromEntries(titles.map(item=>[item.id,english?(item.title||item.ukTitle):item.ukTitle]));
  const typeNames=english?{movie:'Movie',series:'TV series',anime:'Anime'}:{movie:'фільм',series:'серіал',anime:'аніме'};
  const marketNames=english?{UA:'Ukraine',WORLDWIDE:'Worldwide',JP:'Japan',UNSPECIFIED:'Unspecified'}:{UA:'Україна',WORLDWIDE:'Світовий реліз',JP:'Японія',UNSPECIFIED:'Не вказано'};
  const select=releaseForm.elements.titleId;
  const selected=select.value;
  select.replaceChildren(new Option(english?'Choose a title':'Оберіть тайтл',''),...titles.map(item=>new Option(`${names[item.id]} · ${typeNames[item.type]}`,item.id)));
  if(selected)select.value=selected;
  const host=document.querySelector('#managed-releases');host.replaceChildren();
  for(const entry of releases){
    const row=document.createElement('article');row.className='managed-release-row';
    const title=document.createElement('strong');title.textContent=names[entry.titleId]||(english?'Title':'Тайтл');
    const date=document.createElement('time');
    if(entry.date){date.dateTime=entry.date;date.textContent=new Intl.DateTimeFormat(window.CinemaI18n?.locale||'uk-UA',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(`${entry.date}T12:00:00Z`));}
    else{const [year,month]=entry.month.split('-').map(Number);date.textContent=`${new Intl.DateTimeFormat(window.CinemaI18n?.locale||'uk-UA',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(year,month-1,1)))} · ${english?'date TBA':'день не визначено'}`;}
    const market=document.createElement('span');market.textContent=marketNames[entry.market]||entry.market;
    const edit=document.createElement('button');edit.type='button';edit.className='cancel-edit';edit.textContent=english?'Edit event':'Редагувати подію';
    edit.addEventListener('click',()=>{
      if (releaseForm.hasAttribute('aria-busy')) return;
      FormFeedback.clear(releaseForm);
      releaseForm.querySelector('.manager-feedback').textContent = '';
      cancelRelease.hidden = false;
      const labelTranslations={'Прем’єра у кіно':'Theatrical release','Прем’єра серіалу':'Series premiere','Прем’єра японського телеефіру':'Japanese TV premiere','Прем’єра аніме · день не оголошено':'Anime premiere · date TBA'};
      const platformTranslations={'Кінотеатри України':'Ukrainian cinemas','Netflix · регіон не уточнено':'Netflix · region not specified','Netflix · світовий реліз':'Netflix · worldwide release','Netflix':'Netflix','TBS · Японія':'TBS · Japan','Японія':'Japan'};
      releaseForm.dataset.editId=entry.id;releaseForm.elements.titleId.value=entry.titleId;releaseForm.elements.eventLabel.value=entry.eventLabel;releaseForm.elements.eventLabelEn.value=entry.eventLabelEn||labelTranslations[entry.eventLabel]||'';releaseForm.elements.date.value=entry.date||'';releaseForm.elements.month.value=entry.month||'';releaseForm.elements.market.value=entry.market;releaseForm.elements.platform.value=entry.platform;releaseForm.elements.platformEn.value=entry.platformEn||platformTranslations[entry.platform]||'';releaseForm.elements.sourceUrl.value=entry.sourceUrl;releaseForm.querySelector('button[type=submit]').textContent=english?'Save event':'Зберегти подію';releaseForm.scrollIntoView({behavior:'smooth',block:'center'});
    });
    const remove=document.createElement('button');remove.type='button';remove.className='cancel-edit';remove.textContent=english?'Delete':'Видалити';
    remove.addEventListener('click',async()=>{if(releaseForm.hasAttribute('aria-busy') || remove.disabled || !confirm(english?'Delete this calendar event?':'Видалити цю подію з календаря?'))return;remove.disabled=true;try{await api(`/api/manage/releases/${encodeURIComponent(entry.id)}`,{method:'DELETE'});if(releaseForm.dataset.editId===entry.id)resetReleaseForm();await loadManagedReleases();}catch(error){statusLine.textContent=error.message;}finally{remove.disabled=false;}});
    row.append(title,date,market,edit,remove);host.append(row);
  }
}
document.addEventListener('cinemarate:language', () => {
  if (!document.querySelector('#content-manager').hidden) {
    loadManagedReleases().catch(error => { statusLine.textContent = error.message; });
  }
});

const announcementForm = document.querySelector('#announcement-form');
let announcementDraft;
announcementForm.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = announcementForm.querySelector('button[type="submit"]');
  if (submit.disabled) return;
  const feedback = document.querySelector('#announcement-feedback');
  const translate = value => window.CinemaI18n?.translate(value) || value;
  const fields = Object.fromEntries([...new FormData(announcementForm)].map(([name, value]) => [name, value.trim()]));
  const errors = {};
  for (const [key, value] of Object.entries(fields)) {
    if (!value) errors[key] = 'Заповніть це поле.';
  }
  if (FormFeedback.show(announcementForm, errors)) {
    feedback.textContent = translate('Заповніть заголовок і текст обома мовами.');
    return;
  }
  if (!window.confirm(translate('Опублікувати це оновлення для всіх користувачів?'))) return;

  const fingerprint = JSON.stringify(fields);
  if (announcementDraft?.fingerprint !== fingerprint) {
    announcementDraft = { fingerprint, requestId: crypto.randomUUID() };
  }
  const controls = [...announcementForm.elements];
  controls.forEach(control => { control.disabled = true; });
  announcementForm.setAttribute('aria-busy', 'true');
  feedback.textContent = translate('Публікуємо оновлення…');
  try {
    const { recipientCount } = await api('/api/admin/announcements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...fields, requestId: announcementDraft.requestId })
    });
    announcementForm.reset();
    announcementDraft = undefined;
    window.dispatchEvent(new Event('cinemarate:notifications-changed'));
    feedback.textContent = window.CinemaI18n?.language === 'en'
      ? `Update published. Recipients: ${recipientCount}.`
      : `Оновлення опубліковано. Отримувачів: ${recipientCount}.`;
  } catch (error) {
    feedback.textContent = translate(error.message || 'Не вдалося опублікувати оновлення.');
  } finally {
    controls.forEach(control => { control.disabled = false; });
    announcementForm.removeAttribute('aria-busy');
  }
});

loadAdmin();
