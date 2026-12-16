const $ = selector => document.querySelector(selector);
const item = CinemaCatalog.find(entry => entry.id === new URLSearchParams(location.search).get('item'));
const labels = { movie: 'Фільм', series: 'Серіал', anime: 'Аніме' };
const displayTitle = entry => window.CinemaI18n?.titleName(entry) || entry?.ukTitle || '';
const displayLabel = value => window.CinemaI18n?.translate(value) || value;
function ukrainianCount(value, forms) { const mod100=value%100;const mod10=value%10;return forms[mod100>=11&&mod100<=14?2:mod10===1?0:mod10>=2&&mod10<=4?1:2]; }
function countLabel(value, singular, plural, forms) { return window.CinemaI18n?.language==='en'?`${value} ${value===1?singular:plural}`:`${value} ${ukrainianCount(value,forms)}`; }
function useTitleCover(element, entry) {
  if (typeof entry.posterUrl === 'string' && /^\/api\/title-covers\/[a-f0-9-]{36}\.webp$/i.test(entry.posterUrl)) {
    element.style.backgroundImage = `linear-gradient(0deg, #09090cf2 0%, #09090c12 72%), url("${entry.posterUrl}")`;
    element.classList.add('has-cover-image');
  }
}
function cover(entry) {
  const art = document.createElement('div'); art.className = `poster catalog-art palette-${entry.palette}`;
  useTitleCover(art, entry);
  const orbit = document.createElement('span'); orbit.className = 'art-orbit'; orbit.setAttribute('aria-hidden', 'true');
  const name = document.createElement('strong'); name.textContent = displayTitle(entry);
  art.append(orbit, name); return art;
}
function renderStillPhotos(photos = item?.stillPhotos || []) {
  const host = $('#title-stills');
  const safePhotos = Array.isArray(photos) ? photos.filter(url => typeof url === 'string' && /^\/api\/title-stills\/[a-f0-9-]{36}\.webp$/i.test(url)) : [];
  $('#title-stills-count').textContent = String(safePhotos.length);
  $('#title-stills-empty').hidden = safePhotos.length > 0;
  host.replaceChildren(...safePhotos.map((url, index) => {
    const figure = document.createElement('figure');
    figure.className = 'title-still';
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', window.CinemaI18n?.language==='en'?`Open still ${index + 1} in a new tab`:`Відкрити кадр ${index + 1} у новій вкладці`);
    const image = document.createElement('img');
    image.src = url;
    image.alt = `${displayTitle(item)} — ${window.CinemaI18n?.language==='en'?'still':'кадр'} ${index + 1}`;
    image.loading = 'lazy';
    link.append(image);
    figure.append(link);
    if (canManageTitleMedia) {
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'title-still-remove';
      remove.dataset.stillUrl = url;
      remove.textContent = '×';
      remove.setAttribute('aria-label', window.CinemaI18n?.language==='en'?`Remove still ${index + 1}`:`Видалити кадр ${index + 1}`);
      figure.append(remove);
    }
    return figure;
  }));
}
let viewer = null;
let canManageTitleMedia = false;
let editingReviewId = null;
let submittingReview = false;
let reviewRequestId = crypto.randomUUID();
const scorePicker = $('#community-review-form .rating-picker');
for (let score = 1; score <= 10; score += 1) {
  const button = document.createElement('button'); button.type = 'button'; button.className = 'rating-choice'; button.dataset.score = String(score); button.setAttribute('role', 'radio'); button.setAttribute('aria-checked', 'false'); button.textContent = String(score);
  button.addEventListener('click', () => setRating(score)); scorePicker.append(button);
}
function setRating(score) {
  $('#inline-review-score').value = String(score); $('#inline-rating-value').textContent = `${score}/10`;
  scorePicker.querySelectorAll('.rating-choice').forEach(button => { const active = Number(button.dataset.score) === score; button.setAttribute('aria-checked', String(active)); button.classList.toggle('is-selected', active); });
  setReviewError('score', '');
}
const reviewControls = {
  score: scorePicker, season: $('#inline-review-season'),
  text: $('#inline-review-text'), watchedOn: $('#inline-review-date')
};
function setReviewError(name, message) {
  const field = reviewControls[name];
  const error = document.getElementById('inline-error-' + name);
  error.textContent = message || '';
  field.setAttribute('aria-describedby', error.id);
  if (message) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
}
for (const [key, field] of Object.entries(reviewControls)) {
  field.addEventListener('input', () => setReviewError(key, ''));
}
function showReviewErrors(errors) {
  let first;
  for (const [key, field] of Object.entries(reviewControls)) {
    setReviewError(key, errors[key]);
    if (errors[key]) first ||= key === 'score' ? scorePicker.querySelector('button') : field;
  }
  first?.focus();
}
function reviewPayload() {
  const seasonField = $('#inline-review-season');
  return { title: item.title, type: item.type, score: $('#inline-review-score').value ? Number($('#inline-review-score').value) : null,
    text: $('#inline-review-text').value, watchedOn: $('#inline-review-date').value, spoilers: $('#inline-review-spoilers').checked,
    season: seasonField.disabled || !seasonField.value ? null : Number(seasonField.value) };
}
function renderReview(review) {
  const article = document.createElement('article'); article.className = 'community-review-card';
  const header = document.createElement('div'); header.className = 'community-review-heading';
  const person = document.createElement('div'); person.className = 'community-review-person';
  const avatar = document.createElement('span'); avatar.className = 'community-review-avatar'; avatar.textContent = (review.authorName || 'Г').slice(0,1).toLocaleUpperCase('uk');
  const author = document.createElement('strong'); author.translate = false; author.textContent = review.authorName || 'Глядач';
  person.append(avatar,author);
  const score = document.createElement('strong'); score.className = 'community-review-score'; score.textContent = `★ ${review.score}/10`;
  header.append(person,score);
  const meta = document.createElement('p'); meta.className = 'community-review-meta';
  const dateValue = review.watchedOn ? new Date(`${review.watchedOn}T00:00:00`) : new Date(review.createdAt);
  const english=window.CinemaI18n?.language==='en';
  const dateText = new Intl.DateTimeFormat(window.CinemaI18n?.locale||'uk-UA',{day:'numeric',month:'long',year:'numeric'}).format(dateValue);
  meta.textContent = `${review.watchedOn ? `${english?'Watched':'Переглянуто'} ${dateText}` : dateText}${review.season ? ` · ${english?'season':'сезон'} ${review.season}` : ''}`;
  const text = document.createElement('p'); text.className = 'community-review-text'; text.translate = false; text.textContent = review.text;
  article.append(header,meta);
  if (review.spoilers) { const details=document.createElement('details');const summary=document.createElement('summary');summary.textContent=english?'Contains spoilers — show':'Містить спойлери — показати';details.append(summary,text);article.append(details); } else article.append(text);
  if (review.isMine) { const edit=document.createElement('button');edit.type='button';edit.className='community-review-edit';edit.textContent=english?'Edit my review':'Редагувати свій відгук';edit.addEventListener('click',()=>editReview(review));article.append(edit); }
  return article;
}
function editReview(review) {
  editingReviewId = review.id; $('#inline-review-title').value=item.title;$('#inline-review-type').value=item.type;
  setRating(review.score);$('#inline-review-text').value=review.text;$('#inline-text-count').textContent=`${review.text.length}/2000`;
  $('#inline-review-date').value=review.watchedOn||'';$('#inline-review-spoilers').checked=review.spoilers;$('#inline-review-season').value=review.season||'';
  $('#community-form-title').textContent='Редагувати свій відгук';$('#community-submit').textContent='Зберегти зміни →';$('#community-cancel').hidden=false;
  $('#community-review-form').scrollIntoView({behavior:'smooth',block:'center'});$('#inline-review-text').focus({preventScroll:true});
}
function resetCommunityForm() {
  editingReviewId=null;reviewRequestId=crypto.randomUUID();
  $('#community-review-form').reset();$('#inline-review-title').value=item.title;$('#inline-review-type').value=item.type;$('#inline-review-score').value='';$('#inline-rating-value').textContent='Не оцінено';
  $('#inline-text-count').textContent='0/2000';$('#community-form-title').textContent='Оціни тайтл';$('#community-submit').textContent='Опублікувати оцінку →';$('#community-cancel').hidden=true;
  scorePicker.querySelectorAll('.rating-choice').forEach(button=>{button.setAttribute('aria-checked','false');button.classList.remove('is-selected');});
  showReviewErrors({});$('#community-form-message').textContent='';seasonState();
}
function seasonState() { const visible=item?.type==='series'||item?.type==='anime';$('#inline-season-field').hidden=!visible;$('#inline-review-season').disabled=!visible;$('#inline-review-season').required=visible;if(!visible)$('#inline-review-season').value=''; }
let diaryRevision = 0;
async function loadDiary() {
  const revision = ++diaryRevision;
  $('#title-reviews-status').textContent = 'Завантажуємо твої враження…'; $('#title-retry').hidden = true;
  $('#title-guest').hidden = true; $('#title-no-reviews').hidden = true; $('#title-reviews').replaceChildren();
  $('#title-score').textContent = '—'; $('#title-score-hint').textContent = 'Поділися враженнями';
  try {
    const response = await fetch('/api/auth/me', { cache: 'no-store' });
    if (!response.ok) throw new Error();
    const { user } = await response.json();
    if (revision !== diaryRevision) return;
    viewer=user;window.applyPreferences(user?.settings);
    $('#title-account').href = $('#title-login').href;
    const canManageTrailers = ['producer', 'admin'].includes(user?.role);
    canManageTitleMedia = canManageTrailers;
    $('#trailer-editor').hidden = !canManageTrailers;
    $('#title-stills-editor').hidden = !canManageTitleMedia;
    renderStillPhotos(item.stillPhotos || []);
    if (canManageTrailers) {
      if (!$('#trailer-url').dataset.initialized) {
        $('#trailer-url').value = CinemaValidation.normalizeTrailer(item.trailerUrl);
        $('#trailer-url').dataset.initialized = 'true';
      }
      $('#remove-trailer').hidden = !item.trailerUrl;
    }
    const aggregateResponse=await fetch(`/api/titles/${encodeURIComponent(item.id)}/reviews`,{cache:'no-store'});
    if(!aggregateResponse.ok)throw new Error();
    const aggregate=await aggregateResponse.json();
    if (revision !== diaryRevision) return;
    const released = aggregate.released !== false;
    $('#title-score').textContent=aggregate.averageScore==null?'—':aggregate.averageScore.toFixed(1);
    const english=window.CinemaI18n?.language==='en';
    $('#title-score-hint').textContent=aggregate.ratingCount?(english?`${aggregate.ratingCount} viewer ${aggregate.ratingCount===1?'rating':'ratings'}`:`${aggregate.ratingCount} ${ukrainianCount(aggregate.ratingCount,['оцінка','оцінки','оцінок'])} від глядачів`):(english?'No ratings yet':'Поки що немає оцінок');
    $('#review-count-label').textContent=`${countLabel(aggregate.reviews.length,'review','reviews',['відгук','відгуки','відгуків'])} · ${countLabel(aggregate.ratingCount,'rating','ratings',['оцінка','оцінки','оцінок'])}`;
    $('#title-reviews').replaceChildren(...aggregate.reviews.map(renderReview));
    $('#title-no-reviews').hidden=aggregate.reviews.length>0||!released;
    if(!aggregate.reviews.length&&released){$('#title-no-reviews h3').textContent=aggregate.ratingCount?'Оцінки вже є — додай відгук':'Будь першим, хто оцінить цей тайтл';$('#title-no-reviews p').textContent=aggregate.ratingCount?'Оціни тайтл або поділися враженнями письмово.':'Твоя оцінка та відгук допоможуть іншим глядачам.';}
    $('#review-locked-notice').hidden=released;
    $('#title-review-link').textContent=released?'Оцінити й написати відгук ↓':'Оцінки після прем’єри ↓';
    if(!released&&aggregate.releaseDate){const date=new Intl.DateTimeFormat(window.CinemaI18n?.locale||'uk-UA',{day:'numeric',month:'long',year:'numeric'}).format(new Date(`${aggregate.releaseDate}T12:00:00`));$('#review-locked-copy').textContent=english?`Ratings and reviews open after this title’s premiere on ${date}.`:`Залишити оцінку та відгук можна буде після прем’єри — ${date}.`;}
    $('#title-guest').hidden=Boolean(user)||!released;
    $('#community-review-form').hidden=!user||!released;
    if(user){
      $('#inline-review-title').value=item.title;$('#inline-review-type').value=item.type;$('#inline-review-date').max=ReviewValidation.today();seasonState();
    }
    $('#title-reviews-status').textContent = '';
  } catch { if (revision !== diaryRevision) return; $('#title-reviews-status').textContent = 'Не вдалося завантажити оцінки та відгуки. Перевір з’єднання та спробуй ще раз.'; $('#title-retry').hidden = false; }
}
if (!item) { $('#title-not-found').hidden = false; document.title = 'Тайтл не знайдено — CinemaRate'; }
else {
  function applyTitleLocale() {
    const english = window.CinemaI18n?.language === 'en';
    const titleName = displayTitle(item);
    document.title = `${titleName} (${item.year}) — CinemaRate`;
    document.querySelector('meta[name=description]').content = window.CinemaI18n?.titleDescription(item) || item.description;
    $('#breadcrumb-title').textContent = titleName;
    $('#title-type').textContent = displayLabel(labels[item.type]);
    $('#title-name').textContent = titleName;
    $('#title-original').textContent = english ? item.ukTitle : item.title;
    $('#cover-title').textContent = item.title;
    $('#title-tags').replaceChildren(...[String(item.year), displayLabel(labels[item.type]), displayLabel(item.genre)].map(value => { const tag = document.createElement('span'); tag.textContent = value; return tag; }));
    $('#fact-name').textContent = item.title;
    $('#fact-type').textContent = displayLabel(labels[item.type]);
    $('#fact-year-label').textContent = displayLabel(item.type === 'movie' ? 'Рік виходу' : 'Рік початку');
    $('#fact-genre').textContent = displayLabel(item.genre);
    $('#title-description').textContent = window.CinemaI18n?.titleDescription(item) || item.description;
    $('#title-watchlist').dataset.watchlistName = titleName;
    $('#title-review-link').textContent = displayLabel('Оцінити й написати відгук');
  }
  applyTitleLocale();
  $('#title-content').hidden = false;
  $('#title-cover').classList.add(`palette-${item.palette}`);
  useTitleCover($('#title-cover'), item);
  $('#title-watchlist').dataset.watchlistTitle=item.id;
  $('#title-watchlist').dataset.watchlistName=displayTitle(item);
  $('#title-description').textContent = window.CinemaI18n?.titleDescription(item) || item.description;
  $('#title-cast').hidden = !item.credits?.length;
  if (item.credits?.length) {
    $('#cast-heading').textContent = item.creditsLabel || 'У головних ролях';
    $('#cast-list').replaceChildren(...item.credits.map(name => { const chip = document.createElement('li'); chip.textContent = name; return chip; }));
  }
  const video = $('#title-trailer');
  const embed = $('#title-trailer-embed');
  function showTrailer(url) {
    video.pause(); video.removeAttribute('src'); video.load(); video.hidden = true;
    embed.removeAttribute('src'); embed.hidden = true;
    $('#trailer-youtube-link').hidden=true;
    $('#trailer-status').hidden = Boolean(url);
    if (!url) return;
    const youtubeEmbed=url.match(/^https:\/\/www\.youtube(?:-nocookie)?\.com\/embed\/([\w-]{11})(?:\?(?:controls=1&)?playsinline=1)?$/);
    if (youtubeEmbed) {
      embed.src = url; embed.hidden = false; $('#trailer-placeholder').hidden = true;
      const fallback=$('#trailer-youtube-link');fallback.href=`https://www.youtube.com/watch?v=${youtubeEmbed[1]}`;fallback.hidden=false;
    } else {
      video.src = url; video.hidden = false; $('#trailer-placeholder').hidden = true;$('#trailer-youtube-link').hidden=true;
    }
  }
  video.addEventListener('error', () => {
    if (video.hidden) return;
    $('#trailer-status').textContent = 'Не вдалося відтворити трейлер.';
    $('#trailer-status').hidden = false;
    $('#trailer-placeholder').hidden = false;
    video.hidden = true;
  });
  if (item.trailerUrl) {
    showTrailer(item.trailerUrl);
  }
  $('#fact-year').textContent = item.year;
  $('#title-review-link').href = '#community-reviews';
  $('#title-login').href = `/?auth=login&next=title&item=${item.id}`;
  $('#title-register').href = `/?auth=register&next=title&item=${item.id}`;
  $('#title-account').href = $('#title-login').href;
  function renderRelated() {
    $('#related-titles').replaceChildren();
    CinemaCatalog.filter(entry => entry.id !== item.id)
      .map(entry => ({ entry, score: (entry.genre === item.genre ? 2 : 0) + (entry.type === item.type ? 1 : 0) }))
      .sort((a, b) => b.score - a.score || b.entry.year - a.entry.year)
      .slice(0, 4).forEach(({ entry }) => {
        const link = document.createElement('a'); link.href = `title.html?item=${entry.id}`; link.className = 'movie-card';
        const name = document.createElement('h3'); name.textContent = displayTitle(entry);
        const meta = document.createElement('p'); meta.textContent = `${entry.year} · ${displayLabel(entry.genre)}`;
        link.append(cover(entry), name, meta); $('#related-titles').append(link);
      });
  }
  renderRelated();
  async function saveTrailer(method = 'PUT') {
    const input = $('#trailer-url');
    if (input.disabled) return;
    const message = $('#trailer-editor-message');
    message.textContent = '';
    input.removeAttribute('aria-invalid');
    if (method === 'PUT' && !CinemaValidation.normalizeTrailer(input.value)) {
      input.setAttribute('aria-invalid','true');
      message.textContent = displayLabel('Вставте HTTPS-посилання на YouTube або пряме посилання на MP4/WebM.');
      input.focus();
      return;
    }
    const controls = [...$('#trailer-editor').querySelectorAll('input,button')];
    controls.forEach(control => { control.disabled = true; });
    try {
      const body = method === 'PUT' ? JSON.stringify({ trailerUrl: input.value.trim() }) : undefined;
      const response = await fetch(`/api/titles/${encodeURIComponent(item.id)}/trailer`, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Не вдалося оновити трейлер.');
      item.trailerUrl = result.trailerUrl || null;
      $('#remove-trailer').hidden = !item.trailerUrl;
      if (item.trailerUrl) {
        showTrailer(item.trailerUrl);
        message.textContent = 'Трейлер збережено.';
      } else {
        showTrailer(null);
        $('#trailer-status').textContent = 'Трейлер для цього тайтлу поки не додано.';
        $('#trailer-placeholder').hidden = false;
        input.value = '';
        message.textContent = 'Трейлер видалено.';
      }
    } catch (error) { message.textContent = error.message === 'Failed to fetch' ? 'Немає зв’язку із сервером. Спробуйте ще раз.' : error.message; }
    finally { controls.forEach(control => { control.disabled = false; }); }
  }
  $('#trailer-url').addEventListener('input', event => {
    event.target.removeAttribute('aria-invalid');
    $('#trailer-editor-message').textContent = '';
  });
  $('#trailer-editor').addEventListener('submit', event => { event.preventDefault(); saveTrailer(); });
  $('#trailer-file').addEventListener('change', async event => {
    const file=event.target.files?.[0]; if(!file)return;
    const message=$('#trailer-editor-message'); message.textContent='';
    $('#trailer-url').removeAttribute('aria-invalid');
    const ext=file.name.toLowerCase().split('.').pop();
    if(!['mp4','webm'].includes(ext)||!['video/mp4','video/webm'].includes(file.type)){message.textContent='Обери відео MP4 або WebM.';event.target.value='';return;}
    if(file.size<1||file.size>100*1024*1024){message.textContent='Файл має бути до 100 МБ.';event.target.value='';return;}
    const controls=[...$('#trailer-editor').querySelectorAll('input,button')];controls.forEach(control=>control.disabled=true);message.textContent='Завантажуємо відео…';
    try{const response=await fetch(`/api/titles/${encodeURIComponent(item.id)}/trailer`,{method:'POST',headers:{'Content-Type':file.type},body:file});const result=await response.json();if(!response.ok)throw new Error(result.message||'Не вдалося завантажити трейлер.');item.trailerUrl=result.trailerUrl;showTrailer(item.trailerUrl);$('#remove-trailer').hidden=false;$('#trailer-url').value='';message.textContent='Відео завантажено й збережено.';event.target.value='';}
    catch(error){message.textContent=error.message==='Failed to fetch'?'Не вдалося зв’язатися із сервером. Спробуй ще раз.':error.message;}
    finally{controls.forEach(control=>control.disabled=false);}
  });
  $('#remove-trailer').addEventListener('click', () => {
    if (window.confirm('Видалити трейлер цього тайтлу?')) saveTrailer('DELETE');
  });
  $('#inline-review-text').addEventListener('input',()=>{$('#inline-text-count').textContent=`${$('#inline-review-text').value.length}/2000`;$('#community-form-message').textContent='';if(!editingReviewId)$('#community-submit').textContent=$('#inline-review-text').value.trim()?'Опублікувати оцінку й відгук →':'Опублікувати оцінку →';});
  $('#title-stills-editor').addEventListener('submit', event => event.preventDefault());
  $('#title-stills-file').addEventListener('change', async event => {
    const files = [...(event.target.files || [])];
    if (!files.length) return;
    const input = event.target;
    const message = $('#title-stills-message');
    if ((item.stillPhotos?.length || 0) + files.length > 12) { message.textContent = 'Для одного тайтлу можна додати не більше 12 фото.'; input.value = ''; return; }
    const controls = [...$('#title-stills-editor').querySelectorAll('input,button')];
    controls.forEach(control => { control.disabled = true; });
    try {
      for (const file of files) {
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) throw new Error('Оберіть фото у форматі PNG, JPG або WebP.');
        if (!file.size || file.size > 8 * 1024 * 1024) throw new Error('Розмір кожного фото має бути до 8 МБ.');
      }
      for (const [index, file] of files.entries()) {
        message.textContent = `Завантажуємо фото ${index + 1} з ${files.length}…`;
        const response = await fetch(`/api/manage/titles/${encodeURIComponent(item.id)}/gallery`, { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'Не вдалося завантажити фото.');
        item.stillPhotos = result.stillPhotos || [];
        renderStillPhotos(item.stillPhotos);
      }
      message.textContent = 'Фото додано до галереї.';
    } catch (error) {
      message.textContent = error.message === 'Failed to fetch' ? 'Немає зв’язку із сервером. Спробуйте ще раз.' : error.message;
    } finally {
      controls.forEach(control => { control.disabled = false; });
      input.value = '';
    }
  });
  $('#title-stills').addEventListener('click', async event => {
    const button = event.target.closest('.title-still-remove');
    if (!button || !canManageTitleMedia) return;
    if (!window.confirm('Прибрати це фото з галереї тайтлу?')) return;
    button.disabled = true;
    const message = $('#title-stills-message');
    try {
      const file = button.dataset.stillUrl.split('/').pop();
      const response = await fetch(`/api/manage/titles/${encodeURIComponent(item.id)}/gallery/${encodeURIComponent(file)}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Не вдалося прибрати фото.');
      item.stillPhotos = result.stillPhotos || [];
      renderStillPhotos(item.stillPhotos);
      message.textContent = 'Фото прибрано з галереї.';
    } catch (error) {
      button.disabled = false;
      message.textContent = error.message === 'Failed to fetch' ? 'Немає зв’язку із сервером. Спробуйте ще раз.' : error.message;
    }
  });
  $('#community-review-form').addEventListener('submit',async event=>{
    event.preventDefault();if(submittingReview||!viewer)return;
    const payload=reviewPayload();const {errors}=ReviewValidation.validate(payload);
    if (reviewControls.watchedOn.validity.badInput) errors.watchedOn = 'Вкажіть справжню дату від 1900 року до сьогодні.';
    showReviewErrors(errors);
    if(Object.keys(errors).length){$('#community-form-message').textContent='Перевір позначені поля.';return;}
    const controls = [...event.currentTarget.elements].filter(field => !field.disabled);
    controls.forEach(field => { field.disabled = true; });
    submittingReview=true;const submit=$('#community-submit');submit.disabled=true;submit.textContent=editingReviewId?'Зберігаємо зміни…':'Публікуємо…';
    $('#community-form-message').textContent='Зберігаємо оцінку та відгук…';
    try{
      const response=await fetch(editingReviewId?`/api/reviews/${encodeURIComponent(editingReviewId)}`:'/api/reviews',{method:editingReviewId?'PATCH':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,titleId:item.id,season:item.type==='movie'?undefined:payload.season,requestId:reviewRequestId})});
      const result=await response.json();if(!response.ok){if(result.errors){controls.forEach(field => { field.disabled = false; });showReviewErrors(result.errors);}throw new Error(result.message||'Не вдалося зберегти відгук.');}
      resetCommunityForm();
      $('#community-form-message').textContent = payload.text.trim() ? 'Дякуємо! Оцінку й відгук опубліковано.' : 'Оцінку збережено у твоєму профілі.';
      await loadDiary();
      $('#community-review-form').scrollIntoView({behavior:'smooth',block:'start'});
    }catch(error){$('#community-form-message').textContent=error.message==='Failed to fetch'?'Немає з’єднання із сервером. Спробуй ще раз.':error.message;}
    finally{controls.forEach(field => { field.disabled = false; });submittingReview=false;submit.textContent=editingReviewId?'Зберегти зміни →':$('#inline-review-text').value.trim()?'Опублікувати оцінку й відгук →':'Опублікувати оцінку →';}
  });
  $('#community-cancel').addEventListener('click',resetCommunityForm);
  $('#title-retry').addEventListener('click', loadDiary);
  document.addEventListener('cinemarate:language',()=>{applyTitleLocale();renderRelated();renderStillPhotos(item.stillPhotos||[]);loadDiary();});
  loadDiary();
}
