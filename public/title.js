const $ = selector => document.querySelector(selector);
const item = CinemaCatalog.find(entry => entry.id === new URLSearchParams(location.search).get('item'));
const labels = { movie: 'Фільм', series: 'Серіал', anime: 'Аніме' };
function cover(entry) {
  const art = document.createElement('div'); art.className = `poster catalog-art palette-${entry.palette}`;
  const orbit = document.createElement('span'); orbit.className = 'art-orbit'; orbit.setAttribute('aria-hidden', 'true');
  const name = document.createElement('strong'); name.textContent = entry.title;
  art.append(orbit, name); return art;
}
function renderReview(review) {
  const article = document.createElement('article'); article.className = 'saved-review';
  const heading = document.createElement('h3'); heading.textContent = `${review.score}/10${review.season ? ` · сезон ${review.season}` : ''}`;
  const date = document.createElement('p'); date.className = 'saved-review-meta';
  date.textContent = review.watchedOn ? `Переглянуто ${review.watchedOn}` : 'Збережено у твоєму профілі';
  const text = document.createElement('p'); text.className = 'saved-review-text'; text.textContent = review.text;
  article.append(heading, date);
  if (review.spoilers) { const details = document.createElement('details'); const summary = document.createElement('summary'); summary.textContent = 'Містить спойлери — показати'; details.append(summary, text); article.append(details); }
  else article.append(text);
  const edit = document.createElement('a'); edit.href = `review.html?edit=${encodeURIComponent(review.id)}`; edit.textContent = 'Редагувати відгук ↗'; edit.className = 'back-link'; article.append(edit);
  return article;
}
async function loadDiary() {
  $('#title-reviews-status').textContent = 'Завантажуємо твої враження…'; $('#title-retry').hidden = true;
  $('#title-guest').hidden = true; $('#title-no-reviews').hidden = true; $('#title-reviews').replaceChildren();
  $('#title-score').textContent = '—'; $('#title-score-hint').textContent = 'Поділися враженнями';
  try {
    const response = await fetch('/api/auth/me', { cache: 'no-store' });
    if (!response.ok) throw new Error();
    const { user } = await response.json(); window.applyPreferences(user?.settings);
    $('#title-account').textContent = user ? 'Мій профіль' : 'Увійти';
    $('#title-account').href = user ? 'profile.html' : $('#title-login').href;
    $('#diary-profile').hidden = !user;
    const canManageTrailers = ['producer', 'admin'].includes(user?.role);
    $('#trailer-editor').hidden = !canManageTrailers;
    if (canManageTrailers) {
      $('#trailer-url').value = item.trailerUrl || '';
      $('#remove-trailer').hidden = !item.trailerUrl;
    }
    if (!user) { $('#title-guest').hidden = false; $('#title-reviews-status').textContent = ''; return; }
    const responseReviews = await fetch('/api/reviews', { cache: 'no-store' });
    if (!responseReviews.ok) throw new Error();
    const { reviews } = await responseReviews.json();
    // The endpoint returns only the current user's records. Existing records have no catalog ID.
    const normalize = value => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
    const mine = reviews.filter(review => review.type === item.type && [item.title, item.ukTitle].some(name => normalize(review.title) === normalize(name)));
    mine.forEach(review => $('#title-reviews').append(renderReview(review)));
    $('#title-no-reviews').hidden = mine.length > 0;
    if (mine.length) { $('#title-score').textContent = `${mine[0].score}/10`; $('#title-score-hint').textContent = 'Остання збережена оцінка'; }
    $('#title-reviews-status').textContent = '';
  } catch { $('#title-reviews-status').textContent = 'Не вдалося завантажити твої враження. Перевір з’єднання та спробуй ще раз.'; $('#title-retry').hidden = false; }
}
if (!item) { $('#title-not-found').hidden = false; document.title = 'Тайтл не знайдено — CinemaRate'; }
else {
  document.title = `${item.ukTitle} (${item.year}) — CinemaRate`;
  $('meta[name=description]').content = item.description;
  $('#title-content').hidden = false;
  $('#breadcrumb-title').textContent = item.ukTitle;
  $('#title-type').textContent = labels[item.type]; $('#title-name').textContent = item.ukTitle;
  $('#title-original').textContent = item.title; $('#cover-title').textContent = item.title;
  $('#title-cover').classList.add(`palette-${item.palette}`);
  [String(item.year), labels[item.type], item.genre].forEach(value => { const tag = document.createElement('span'); tag.textContent = value; $('#title-tags').append(tag); });
  $('#title-description').textContent = item.description;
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
    $('#trailer-status').textContent = 'Не вдалося відтворити трейлер.';
    $('#trailer-status').hidden = false;
    $('#trailer-placeholder').hidden = false;
    video.hidden = true;
  });
  if (item.trailerUrl) {
    showTrailer(item.trailerUrl);
  }
  $('#fact-name').textContent = item.title; $('#fact-type').textContent = labels[item.type]; $('#fact-year').textContent = item.year;
  $('#fact-year-label').textContent = item.type === 'movie' ? 'Рік виходу' : 'Рік початку'; $('#fact-genre').textContent = item.genre;
  $('#title-review-link').href = `review.html?item=${item.id}`;
  $('#title-login').href = `/?auth=login&next=title&item=${item.id}`;
  $('#title-register').href = `/?auth=register&next=title&item=${item.id}`;
  $('#title-account').href = $('#title-login').href;
  CinemaCatalog.filter(entry => entry.id !== item.id).map(entry => ({ entry, score: (entry.genre === item.genre ? 2 : 0) + (entry.type === item.type ? 1 : 0) })).sort((a, b) => b.score - a.score || b.entry.year - a.entry.year).slice(0, 4).forEach(({ entry }) => {
    const link = document.createElement('a'); link.href = `title.html?item=${entry.id}`; link.className = 'movie-card';
    const name = document.createElement('h3'); name.textContent = entry.ukTitle;
    const meta = document.createElement('p'); meta.textContent = `${entry.year} · ${entry.genre}`;
    link.append(cover(entry), name, meta); $('#related-titles').append(link);
  });
  async function saveTrailer(method = 'PUT') {
    const input = $('#trailer-url');
    const message = $('#trailer-editor-message');
    message.textContent = '';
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
  $('#trailer-editor').addEventListener('submit', event => { event.preventDefault(); saveTrailer(); });
  $('#trailer-file').addEventListener('change', async event => {
    const file=event.target.files?.[0]; if(!file)return;
    const message=$('#trailer-editor-message'); message.textContent='';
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
  $('#title-retry').addEventListener('click', loadDiary); loadDiary();
}
window.addEventListener('pageshow', event => { if (event.persisted) window.location.reload(); });
