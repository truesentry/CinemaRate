const $ = selector => document.querySelector(selector);
const editForm = $('#edit-form');
const settingsForm = $('#settings-form');
const nameInput = $('#profile-name-input');
const fullNameInput = $('#profile-full-name-input');
const bioInput = $('#profile-bio-input');
let user;
let saving = false;
let selectedAvatar = null;
let previewUrl = null;

async function request(url, options) {
  try {
    const response = await fetch(url, options);
    if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Сервер недоступний. Відкрийте сайт через npm start.');
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Не вдалося виконати запит.');
    return result;
  } catch (error) {
    throw new Error(error instanceof TypeError ? 'Немає з’єднання із сервером. Спробуйте ще раз.' : error.message);
  }
}

function resetProfile() {
  const nickname=user.nickname||user.name;
  nameInput.value=nickname;fullNameInput.value=user.fullName||'';bioInput.value=user.bio||'';
  $('#edit-nickname-value').textContent=`@${nickname}`;
  $('#edit-full-name-value').translate = !user.fullName;
  $('#edit-full-name-value').textContent=user.fullName||'Не вказано';
  $('#edit-bio-value').translate = !user.bio;
  $('#edit-bio-value').textContent=user.bio||'Не вказано';
}
function resetSettings() {
  $('#show-ratings').checked = user.settings.showRatings;
  $('#reduced-motion').checked = user.settings.reducedMotion;
}
function renderJoinedDate() {
  if(!user)return;
  const date=new Date(user.createdAt);
  const joined=Number.isNaN(date.getTime())?'':new Intl.DateTimeFormat(window.CinemaI18n?.locale||'uk-UA',{month:'short',year:'numeric'}).format(date);
  $('#member-since').textContent=joined?`${window.CinemaI18n?.t('joined')||'У CinemaRate з'} ${joined}`:'';
}
function dirty() {
  return user && (Boolean(selectedAvatar) || (!editForm.hidden && (nameInput.value !== (user.nickname || user.name) || fullNameInput.value !== (user.fullName || '') || bioInput.value !== user.bio)) ||
    $('#show-ratings').checked !== user.settings.showRatings || $('#reduced-motion').checked !== user.settings.reducedMotion);
}
function render() {
  const nickname = user.nickname || user.name;
  $('#profile-avatar').textContent = nickname.slice(0, 1).toUpperCase();
  if (user.avatarUrl) {
    const image = document.createElement('img'); image.alt = 'Мій аватар'; image.src = user.avatarUrl;
    image.addEventListener('error', () => { $('#profile-avatar').textContent = nickname.slice(0, 1).toUpperCase(); $('#avatar-message').textContent = 'Не вдалося завантажити аватар. Спробуйте оновити сторінку або замінити файл.'; });
    $('#profile-avatar').replaceChildren(image);
  }
  const editAvatar=$('#profile-avatar-edit');
  editAvatar.replaceChildren(...[...$('#profile-avatar').childNodes].map(node=>node.cloneNode(true)));
  $('#delete-avatar').hidden = !user.avatarUrl;
  $('#profile-name').textContent = `@${nickname}`;
  $('#profile-full-name').translate = false;
  $('#profile-bio').translate = !user.bio;
  $('#profile-full-name').textContent = user.fullName || '';
  $('#profile-full-name').hidden = !user.fullName;
  $('#profile-bio').textContent = user.bio || 'Розкажіть про улюблені жанри та фільми у своєму профілі.';
  renderJoinedDate();
  window.applyPreferences(user.settings);
  window.dispatchEvent(new CustomEvent('cinemarate:user', { detail: { user } }));
}
function busy(form, value) {
  saving = value;
  form.setAttribute('aria-busy', String(value));
  form.querySelectorAll('input,textarea,button').forEach(control => { control.disabled = value; });
  $('#open-edit').disabled = value;
  const other = form === editForm ? settingsForm : editForm;
  other.querySelectorAll('input,textarea,button').forEach(control => { control.disabled = value; });
  $('#avatar-panel').querySelectorAll('input,button').forEach(control => { control.disabled = value; });
  document.querySelectorAll('[data-profile-tab],#details-edit').forEach(control => { control.disabled = value; });
}

function tabFromHash(hash) {
  if (['ratings','ratings-summary','my-reviews','notifications-panel'].includes(hash)) return 'diary';
  if (['edit-profile','avatar-panel'].includes(hash)) return 'details';
  if (hash === 'settings') return 'settings';
  return hash;
}
function selectProfileTab(tab, updateURL = true) {
  if (saving) return;
  tab=tabFromHash(tab);
  if (!['diary', 'details', 'settings'].includes(tab)) tab = 'diary';
  const panels = { diary: '#profile-diary-panel', details: '#profile-details-panel', settings: '#profile-settings' };
  Object.entries(panels).forEach(([key, selector]) => { $(selector).hidden = key !== tab; });
  document.querySelectorAll('[data-profile-tab]').forEach(button => { const selected = button.dataset.profileTab === tab; button.setAttribute('aria-selected', String(selected)); button.tabIndex = selected ? 0 : -1; });
  if (updateURL) { const url = new URL(location.href); url.hash = tab; history.replaceState(null, '', url.href); }
}
document.querySelectorAll('[data-profile-tab]').forEach(button => {
  button.addEventListener('click', () => selectProfileTab(button.dataset.profileTab));
  button.addEventListener('keydown', event => {
    const buttons = [...document.querySelectorAll('[data-profile-tab]')]; const index = buttons.indexOf(button);
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault(); const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + buttons.length) % buttons.length;
    buttons[next].focus(); selectProfileTab(buttons[next].dataset.profileTab);
  });
});
window.addEventListener('hashchange', () => { if (user) selectProfileTab(location.hash.slice(1), false); });

async function load() {
  $('#profile-loading').hidden = false;
  $('#profile-error').hidden = true;
  try {
    const result = await request('/api/auth/me');
    if (!result.user) { window.location.replace('/?auth=login&next=profile'); return; }
    user = result.user;
    render(); resetProfile(); resetSettings();
    ['#profile-content', '#profile-stats', '#profile-tabs'].forEach(selector => { $(selector).hidden = false; });
    $('#notifications-panel').hidden = false;
    selectProfileTab(location.hash.slice(1), false);
    loadReviews(); loadNotifications(); loadWatchlistCount();
  } catch { $('#profile-error').hidden = false; }
  finally { $('#profile-loading').hidden = true; }
}
$('#retry-profile').addEventListener('click', load);

let notificationLoadId = 0;
async function loadNotifications() {
  const loadId = ++notificationLoadId;
  const list = $('#notifications-list');
  const message = $('#notifications-message');
  const translate = value => window.CinemaI18n?.translate(value) || value;
  $('#notifications-retry').hidden = true;
  if (!list.childElementCount) message.textContent = translate('Завантажуємо сповіщення…');
  try {
    const { notifications, unreadCount } = await request('/api/notifications');
    if (loadId !== notificationLoadId) return;
    message.textContent = notifications.length ? '' : translate('Тут з’являться релізи зі списку перегляду, нагадування й оновлення сайту.');
    const badge = $('#notification-count'); badge.hidden = !unreadCount; badge.textContent = String(unreadCount);
    $('#notifications-read-all').hidden = !unreadCount;
    const dateFormat = new Intl.DateTimeFormat(window.CinemaI18n?.locale || 'uk-UA', { dateStyle: 'medium', timeStyle: 'short' });
    list.replaceChildren(...notifications.map(entry => {
      const row = document.createElement('article');
      row.id = `notification-${entry.id}`;
      row.className = `notification-item${entry.readAt ? ' is-read' : ' is-unread'}`;
      const meta = document.createElement('div');
      meta.className = 'notification-meta';
      const kind = document.createElement('small');
      kind.className = 'notification-kind';
      kind.textContent = window.CinemaI18n?.notificationKind(entry) || '';
      kind.hidden = !kind.textContent;
      const time = document.createElement('time');
      time.dateTime = entry.createdAt;
      time.textContent = dateFormat.format(new Date(entry.createdAt));
      meta.append(kind, time);
      row.append(meta);
      const subject = window.CinemaI18n?.notificationSubject(entry);
      if (subject) {
        const heading = document.createElement('h3');
        heading.translate = false;
        heading.textContent = subject;
        row.append(heading);
      }
      const text = document.createElement('p');
      text.translate = false;
      text.textContent = window.CinemaI18n?.notificationMessage(entry) || entry.message;
      row.append(text);
      const actions = document.createElement('div');
      actions.className = 'notification-actions';
      if (entry.titleId) {
        const link = document.createElement('a');
        link.href = `title.html?item=${encodeURIComponent(entry.titleId)}`;
        link.textContent = translate('Відкрити тайтл →');
        actions.append(link);
      }
      if (!entry.readAt) {
        const read = document.createElement('button');
        read.type = 'button';
        read.className = 'notification-mark-read';
        read.textContent = translate('Позначити прочитаним');
        read.addEventListener('click', async () => {
          read.disabled = true;
          try {
            await request(`/api/notifications/${entry.id}/read`, { method: 'POST' });
            window.dispatchEvent(new Event('cinemarate:notifications-changed'));
          } catch (error) {
            read.disabled = false;
            message.textContent = error.message;
          }
        });
        actions.append(read);
      }
      if (actions.childElementCount) row.append(actions);
      return row;
    }));
    if (location.hash.startsWith('#notification-')) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'nearest' });
    }
  } catch (error) {
    if (loadId !== notificationLoadId) return;
    message.textContent = error.message;
    $('#notifications-retry').hidden = false;
  }
}
async function loadWatchlistCount(){
  try{const {items=[]}=await request('/api/watchlist');$('#watchlist-count').textContent=String(items.length);}
  catch{$('#watchlist-count').textContent='—';}
}
$('#notifications-retry').addEventListener('click', loadNotifications);
$('#notifications-read-all').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    await request('/api/notifications/read-all', { method: 'POST' });
    window.dispatchEvent(new Event('cinemarate:notifications-changed'));
  } catch (error) { $('#notifications-message').textContent = error.message; }
  finally { button.disabled = false; }
});
window.addEventListener('cinemarate:notifications-changed', () => { if (user) loadNotifications(); });
window.addEventListener('cinemarate:notifications-received', () => { if (user) loadNotifications(); });
function showProfileEditor(event){
  selectProfileTab('details');resetProfile();$('#edit-form .profile-message').textContent='';$('#page-message').textContent='';
  $('#profile-fields-view').hidden=true;$('#details-edit').hidden=true;editForm.hidden=false;$('#open-edit').hidden=true;
  const field=event?.currentTarget?.dataset.openProfileEditor;
  ({nickname:nameInput,'full-name':fullNameInput,bio:bioInput}[field]||nameInput).focus();
}
$('#open-edit').addEventListener('click', () => {
  selectProfileTab('details');resetProfile();$('#profile-fields-view').hidden=false;editForm.hidden=true;
  $('#details-edit').hidden=true;$('#open-edit').hidden=false;$('#page-message').textContent='';
});
$('#details-edit').addEventListener('click', showProfileEditor);
document.querySelectorAll('[data-open-profile-editor]').forEach(button=>button.addEventListener('click',showProfileEditor));
$('#profile-edit-back').addEventListener('click',()=>selectProfileTab('diary'));
$('#edit-form .cancel-edit').addEventListener('click', () => {
  FormFeedback.clear(editForm);resetProfile();editForm.hidden=true;$('#profile-fields-view').hidden=false;$('#details-edit').hidden=true;$('#open-edit').hidden=false;$('#edit-form .profile-message').textContent='';$('#open-edit').focus();
});
editForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (saving) return;
  const nickname = nameInput.value.trim().replace(/\s+/g, ' ');
  const fullName = fullNameInput.value.trim().replace(/\s+/g, ' ');
  const bio = bioInput.value.trim();
  const message = $('#edit-form .profile-message');
  if (FormFeedback.show(editForm, {
    'profile-name-input': (nickname.length < 2 || nickname.length > 40) && 'Нікнейм має містити від 2 до 40 символів.',
    'profile-full-name-input': fullName.length > 100 && 'ПІБ має містити не більше 100 символів.',
    'profile-bio-input': bio.length > 300 && 'Опис має містити не більше 300 символів.'
  })) { message.textContent = ''; return; }
  busy(editForm, true); message.textContent = 'Зберігаємо профіль…';
  try {
    const result = await request('/api/auth/profile', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nickname, fullName, bio }) });
    user = result.user; render(); resetProfile();
    editForm.hidden = true;$('#profile-fields-view').hidden=false;$('#open-edit').hidden=false;$('#details-edit').hidden=true;$('#page-message').textContent = 'Профіль успішно збережено.';
  } catch (error) { message.textContent = error.message; }
  finally { busy(editForm, false); }
});
$('#cancel-settings').addEventListener('click', () => { resetSettings(); $('#settings-message').textContent = ''; });
settingsForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (saving) return;
  const settings = { showRatings: $('#show-ratings').checked, reducedMotion: $('#reduced-motion').checked };
  busy(settingsForm, true); $('#settings-message').textContent = 'Зберігаємо налаштування…';
  try {
    const result = await request('/api/auth/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(settings) });
    user = result.user; render(); resetSettings(); $('#settings-message').textContent = 'Налаштування успішно збережено.';
  } catch (error) { $('#settings-message').textContent = error.message; }
  finally { busy(settingsForm, false); }
});
const emailChangeForm = $('#email-change-form');
const passwordChangeForm = $('#password-change-form');
emailChangeForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (emailChangeForm.querySelector('button[type=submit]').disabled) return;
  const target = $('#email-change-message'); target.textContent = '';
  const email = $('#new-email').value.trim().toLowerCase();
  const password = $('#email-current-password').value;
  if (FormFeedback.show(emailChangeForm, {
    'new-email': !CinemaValidation.validEmail(email) ? 'Вкажіть коректну нову адресу.' : email === user.email && 'Це вже адреса вашого акаунта.',
    'email-current-password': (password.length < 8 || password.length > 128) && 'Поточний пароль має містити від 8 до 128 символів.'
  })) return;
  const controls = [...emailChangeForm.querySelectorAll('input,button')]; controls.forEach(control => { control.disabled = true; });
  target.textContent = 'Надсилаємо підтвердження…';
  try {
    const result = await request('/api/auth/email-change/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    target.textContent = result.message; emailChangeForm.reset();
  } catch (error) { target.textContent = error.message; }
  finally { controls.forEach(control => { control.disabled = false; }); }
});
passwordChangeForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (passwordChangeForm.querySelector('button[type=submit]').disabled) return;
  const target = $('#password-change-message'); target.textContent = '';
  const currentPassword = $('#password-current').value;
  const password = $('#new-password').value;
  if (FormFeedback.show(passwordChangeForm, {
    'password-current': (currentPassword.length < 8 || currentPassword.length > 128) && 'Поточний пароль має містити від 8 до 128 символів.',
    'new-password': CinemaValidation.passwordError(password, currentPassword),
    'confirm-new-password': password !== $('#confirm-new-password').value && 'Паролі не збігаються.'
  })) return;
  const controls = [...passwordChangeForm.querySelectorAll('input,button')]; controls.forEach(control => { control.disabled = true; });
  target.textContent = 'Змінюємо пароль…';
  try {
    const result = await request('/api/auth/password', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentPassword, password }) });
    target.textContent = result.message; passwordChangeForm.reset(); setTimeout(() => { window.location.href = '/?auth=login'; }, 1200);
  } catch (error) { target.textContent = error.message; controls.forEach(control => { control.disabled = false; }); }
});
window.addEventListener('beforeunload', event => { if (dirty() || saving) { event.preventDefault(); event.returnValue = ''; } });
document.addEventListener('cinemarate:language',()=>{if(user){renderJoinedDate();loadReviews();loadNotifications();}});
load();
window.addEventListener('pageshow', async event => {
  if (!event.persisted || !user) return;
  try {
    const result = await request('/api/auth/me');
    if (!result.user || result.user.id !== user.id) window.location.replace('/?auth=login&next=profile');
  } catch { /* Keep the cached profile visible if the session check is temporarily offline. */ }
});

async function loadReviews() {
  $('#reviews-status').textContent = 'Завантажуємо відгуки…'; $('#retry-reviews').hidden = true;
  try {
    const { reviews } = await request('/api/reviews');
    const latestRatings = new Map();
    for (const review of reviews) {
      const key = review.titleId || review.type + ':' + review.title.trim().toLowerCase();
      const previous = latestRatings.get(key);
      if (!previous || (review.updatedAt || review.createdAt) > (previous.updatedAt || previous.createdAt)) latestRatings.set(key, review);
    }
    const ratings = [...latestRatings.values()];
    $('#rating-count').textContent = ratings.length;
    $('#review-count').textContent = reviews.filter(review => review.text?.trim()).length;
    $('#mean-score').textContent = ratings.length ? (ratings.reduce((total, review) => total + review.score, 0) / ratings.length).toFixed(1) : '—';
    $('#empty-reviews').hidden = reviews.length > 0;
    $('#my-reviews').replaceChildren();
    reviews.forEach(review => {
      const article = document.createElement('article'); article.className = 'saved-review'; article.id = `review-${review.id}`;
      const title = document.createElement('h3'); title.textContent = review.title;
      const normalize = value => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
      const item = CinemaCatalog.find(item => review.titleId ? item.id === review.titleId : item.type === review.type && [item.title, item.ukTitle].some(name => normalize(name) === normalize(review.title)));
      if (item) { const link = document.createElement('a'); link.href = `title.html?item=${item.id}`; link.textContent = window.CinemaI18n?.titleName(item)||review.title; title.replaceChildren(link); }
      const meta = document.createElement('p'); meta.className = 'saved-review-meta';
      const english=window.CinemaI18n?.language==='en';
      const watched=review.watchedOn?new Intl.DateTimeFormat(window.CinemaI18n?.locale||'uk-UA',{dateStyle:'medium'}).format(new Date(`${review.watchedOn}T12:00:00`)):'';
      meta.textContent = `${{ movie: english?'Movie':'Фільм', series: english?'TV series':'Серіал', anime: english?'Anime':'Аніме' }[review.type]}${review.season ? ` · ${english?'season':'сезон'} ${review.season}` : ''} · ${review.score}/10${watched ? ` · ${english?'Watched':'Переглянуто'} ${watched}` : ''}`;
      const text = document.createElement('p'); text.className = 'saved-review-text'; text.translate = !review.text?.trim(); text.textContent = review.text?.trim() || (english?'Saved rating without a written review.':'Збережена оцінка без письмового відгуку.');
      article.append(title, meta);
      if (review.spoilers) { const details = document.createElement('details'); const summary = document.createElement('summary'); summary.textContent = english?'Contains spoilers — show review':'Містить спойлери — показати відгук'; details.append(summary, text); article.append(details); }
      else article.append(text);
      const actions = document.createElement('div'); actions.className = 'review-actions';
      const edit = document.createElement('a'); edit.className = 'cancel-edit'; edit.href = `review.html?edit=${review.id}`; edit.textContent = english?'Edit':'Редагувати';
      const remove = document.createElement('button'); remove.className = 'cancel-edit'; remove.textContent = english?'Delete':'Видалити'; remove.type = 'button';
      const status = document.createElement('p'); status.setAttribute('role', 'status');
      remove.addEventListener('click', async () => {
        if (!window.confirm(english ? 'Delete this review? This cannot be undone.' : `Видалити відгук «${review.title}»? Цю дію не можна скасувати.`)) return;
        remove.disabled = true; status.textContent = 'Видаляємо…';
        try { await request(`/api/reviews/${review.id}`, { method: 'DELETE' }); await loadReviews(); }
        catch (error) { status.textContent = error.message; remove.disabled = false; }
      });
      actions.append(edit, remove); article.append(actions, status);
      $('#my-reviews').append(article);
    });
    $('#reviews-status').textContent = '';
    const anchor = document.getElementById(location.hash.slice(1));
    if (anchor) anchor.scrollIntoView();
  } catch (error) { $('#reviews-status').textContent = error.message; $('#retry-reviews').hidden = false; }
}
$('#retry-reviews').addEventListener('click', loadReviews);

function clearAvatarDraft() {
  selectedAvatar = null; if (previewUrl) URL.revokeObjectURL(previewUrl); previewUrl = null;
  $('#avatar-file').value = ''; $('#avatar-preview').removeAttribute('src');
  ['#avatar-draft', '#save-avatar', '#cancel-avatar', '#avatar-progress'].forEach(selector => { $(selector).hidden = true; });
}
function avatarBusy(value) { busy(editForm, value); $('#avatar-panel').setAttribute('aria-busy', String(value)); }
$('#avatar-file').addEventListener('change', async event => {
  if (saving) return;
  const files = [...event.target.files];
  if (!files.length) return;
  const file = files[0]; const message = $('#avatar-message');
  clearAvatarDraft();
  if (files.length !== 1 || !['image/png', 'image/jpeg'].includes(file.type)) { message.textContent = 'Оберіть один PNG або JPG.'; event.target.value = ''; return; }
  if (!file.size || file.size > 2 * 1024 * 1024) { message.textContent = 'Файл має бути непорожнім і не більшим за 2 МБ.'; event.target.value = ''; return; }
  avatarBusy(true); message.textContent = 'Перевіряємо зображення…';
  const url = URL.createObjectURL(file);
  try {
    const image = new Image(); image.src = url; await image.decode();
    if (image.naturalWidth < 32 || image.naturalHeight < 32 || image.naturalWidth > 4096 || image.naturalHeight > 4096 || image.naturalWidth * image.naturalHeight > 16000000) throw new Error('Розмір зображення: 32–4096 пікселів по кожній стороні, до 16 млн пікселів.');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = url; selectedAvatar = file; $('#avatar-preview').src = url;
    $('#avatar-filename').textContent = `${file.name} · ${Math.ceil(file.size / 1024)} КБ`;
    ['#avatar-draft', '#save-avatar', '#cancel-avatar'].forEach(selector => { $(selector).hidden = false; });
    message.textContent = 'Зображення готове. Натисніть «Зберегти аватар».';
  } catch (error) { URL.revokeObjectURL(url); event.target.value = ''; message.textContent = error.name === 'EncodingError' ? 'Пошкоджене або нечитабельне зображення.' : error.message; }
  finally { avatarBusy(false); }
});
$('#cancel-avatar').addEventListener('click', () => { if (!saving) { clearAvatarDraft(); $('#avatar-message').textContent = 'Вибір скасовано. Збережений аватар не змінено.'; } });
$('#save-avatar').addEventListener('click', async () => {
  if (saving || !selectedAvatar) return;
  avatarBusy(true); $('#avatar-progress').hidden = false; $('#avatar-progress').value = 0;
  $('#avatar-message').textContent = 'Передаємо аватар…';
  try {
    const result = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest(); xhr.open('PUT', '/api/auth/avatar'); xhr.timeout = 30000;
      xhr.setRequestHeader('Content-Type', selectedAvatar.type);
      xhr.upload.onprogress = event => {
        if (!event.lengthComputable) return;
        const percent = Math.round(event.loaded / event.total * 100); $('#avatar-progress').value = percent;
        $('#avatar-message').textContent = percent === 100 ? 'Файл передано. Перевіряємо та зберігаємо…' : `Передаємо аватар: ${percent}%`;
      };
      xhr.onload = () => {
        let result;
        try { result = JSON.parse(xhr.responseText); } catch { reject(new Error('Сервер повернув некоректну відповідь. Спробуйте ще раз.')); return; }
        if (xhr.status >= 200 && xhr.status < 300) resolve(result);
        else reject(new Error(result.message || 'Не вдалося завантажити аватар.'));
      };
      xhr.onerror = () => reject(new Error('Немає з’єднання. Попередній аватар збережено; повторіть спробу.'));
      xhr.ontimeout = () => reject(new Error('Сервер не відповів вчасно. Оновіть профіль для перевірки або повторіть спробу.'));
      xhr.send(selectedAvatar);
    });
    user = result.user; clearAvatarDraft(); render(); $('#avatar-message').textContent = 'Аватар успішно збережено.';
  } catch (error) { $('#avatar-message').textContent = error.message; }
  finally { avatarBusy(false); $('#avatar-progress').hidden = true; }
});
$('#delete-avatar').addEventListener('click', async () => {
  if (saving || !window.confirm('Видалити аватар і повернути ініціал імені?')) return;
  avatarBusy(true); $('#avatar-message').textContent = 'Видаляємо аватар…';
  try { const result = await request('/api/auth/avatar', { method: 'DELETE' }); user = result.user; clearAvatarDraft(); render(); $('#avatar-message').textContent = 'Аватар видалено.'; }
  catch (error) { $('#avatar-message').textContent = error.message; }
  finally { avatarBusy(false); }
});
