const form = document.querySelector('#review-form');
const control = name => document.querySelector(`#review-${name}`);
const fields = ['title', 'type', 'score', 'text', 'watchedOn', 'spoilers', 'season'];
const submit = document.querySelector('#submit-review');
const message = control('message');
let pending = false;
let attempted = false;
let requestId = crypto.randomUUID();
const query = new URLSearchParams(location.search);
let editId = query.get('edit');
let baseline;
let originalReview;
const blank = () => JSON.stringify({ title: '', type: '', score: null, text: '', watchedOn: '', spoilers: false, season: null });
function payload() {
  return { title: control('title').value, type: control('type').value, score: control('score').value === '' ? null : Number(control('score').value), text: control('text').value,
    watchedOn: control('watchedOn').value, spoilers: control('spoilers').checked, season: control('season').disabled || control('season').value === '' ? null : Number(control('season').value) };
}
function dirty() { return JSON.stringify(payload()) !== (baseline || blank()); }
function seasonState() {
  const visible = ['series', 'anime'].includes(control('type').value);
  document.querySelector('#season-field').hidden = !visible;
  control('season').disabled = !visible;
  control('season').required = visible;
  if (!visible) control('season').value = '';
}
function currentKyivDate() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const part = type => parts.find(entry => entry.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
function updateReleaseAvailability() {
  const query = control('title').value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('uk');
  const title = CinemaCatalog.find(item => item.type === control('type').value && [item.title, item.ukTitle].some(value => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('uk') === query));
  const notice = document.querySelector('#review-release-notice');
  const copy = document.querySelector('#review-release-copy');
  if (query && !title) {
    notice.hidden = false;
    copy.textContent = window.CinemaI18n?.language === 'en'
      ? 'Choose a title from the CinemaRate catalog. Reviews are available for catalog titles only.'
      : 'Оберіть тайтл із каталогу CinemaRate. Відгуки доступні лише для тайтлів із каталогу.';
    submit.disabled = true;
    return;
  }
  if (!title) {
    notice.hidden = true;
    submit.disabled = pending;
    return;
  }
  const year = Number(currentKyivDate().slice(0, 4));
  const dates = title ? (window.CinemaReleases || []).filter(event => event.titleId === title.id && /^\d{4}-\d{2}-\d{2}$/.test(event.date || '')).map(event => event.date).sort() : [];
  const releaseDate = dates[0] || null;
  const released = title && (title.year < year || Boolean(releaseDate && releaseDate <= currentKyivDate()));
  if (!released) {
    notice.hidden = false;
    const english = window.CinemaI18n?.language === 'en';
    copy.textContent = releaseDate
      ? `${english ? 'Ratings and reviews open after the premiere — ' : 'Залишити оцінку та відгук можна буде після прем’єри — '}${new Intl.DateTimeFormat(window.CinemaI18n?.locale || 'uk-UA',{day:'numeric',month:'long',year:'numeric'}).format(new Date(`${releaseDate}T12:00:00`))}.`
      : english ? 'Ratings and reviews open after the title is released. Add its exact premiere date to the release calendar.' : 'Оцінювання відкриється після виходу тайтлу. Додай точну дату прем’єри в календар.';
    submit.disabled = true;
  } else {
    notice.hidden = true;
    submit.disabled = pending;
  }
}
function showErrors(errors) {
  fields.forEach(name => { document.querySelector(`#error-${name}`).textContent = errors[name] || ''; control(name).setAttribute('aria-invalid', String(Boolean(errors[name]))); });
}
function reset() {
  form.reset(); attempted = false; requestId = crypto.randomUUID(); seasonState(); showErrors({}); message.textContent = '';
  baseline = blank();
}
function busy(value) {
  pending = value; form.setAttribute('aria-busy', String(value));
  form.querySelectorAll('input,select,textarea,button').forEach(element => { element.disabled = value; });
  if (!value) seasonState();
  submit.textContent = value ? 'Зберігаємо відгук…' : 'Зберегти відгук →';
}
async function load() {
  control('loading').hidden = false; control('load-error').hidden = true;
  try {
    const response = await fetch('/api/auth/me');
    if (!response.ok) throw new Error();
    const result = await response.json();
    if (!result.user) { window.location.replace('/?auth=login&next=review'); return; }
    window.applyPreferences(result.user.settings);
    if (editId) {
      const response = await fetch(`/api/reviews/${encodeURIComponent(editId)}`);
      const result = await response.json();
      if ([403, 404].includes(response.status)) { document.querySelector('#denied-message').textContent = result.message; control('denied').hidden = false; form.hidden = true; return; }
      if (!response.ok) throw new Error();
      const review = result.review;
      originalReview = review;
      fields.forEach(name => { if (name === 'spoilers') control(name).checked = review[name]; else control(name).value = review[name] ?? ''; });
      seasonState(); baseline = JSON.stringify(payload());
      document.querySelector('.review-main h1').textContent = 'Редагувати відгук';
    } else {
      const item = CinemaCatalog.find(item => item.id === query.get('item'));
      if (item) { control('title').value = item.title; control('type').value = item.type; seasonState(); baseline = JSON.stringify(payload()); }
    }
    form.hidden = false;
    updateReleaseAvailability();
  } catch { control('load-error').hidden = false; }
  finally { control('loading').hidden = true; }
}
control('watchedOn').max = ReviewValidation.today();
control('type').addEventListener('change', () => { seasonState(); if (attempted) showErrors(ReviewValidation.validate(payload()).errors); });
control('type').addEventListener('change', updateReleaseAvailability);
function updateTitleOptions() {
  const options = CinemaCatalog.map(item => {
    const option = document.createElement('option');
    option.value = window.CinemaI18n.titleName(item);
    option.label = (option.value === item.title ? item.ukTitle : item.title) + ' · ' + item.year;
    return option;
  });
  control('catalog').replaceChildren(...options);
}
updateTitleOptions();
document.addEventListener('cinemarate:language', updateTitleOptions);
control('title').addEventListener('input', () => {
  const query = CatalogSearch.text(control('title').value);
  const matches = CinemaCatalog.filter(item => [item.title, item.ukTitle].some(name => CatalogSearch.text(name) === query));
  if (matches.length === 1 && control('type').value !== matches[0].type) {
    control('type').value = matches[0].type;
    seasonState();
  }
  updateReleaseAvailability();
});
form.addEventListener('input', () => { message.textContent = ''; if (attempted) showErrors(ReviewValidation.validate(payload()).errors); });
form.addEventListener('submit', async event => {
  event.preventDefault(); if (pending) return;
  attempted = true;
  const data = payload();
  const { errors } = ReviewValidation.validate(data);
  if (control('watchedOn').validity.badInput) errors.watchedOn = 'Вкажіть справжню дату від 1900 року до сьогодні.';
  showErrors(errors);
  if (Object.keys(errors).length) { message.textContent = 'Перевірте позначені поля.'; control(Object.keys(errors)[0]).focus(); return; }
  busy(true); message.textContent = 'Зберігаємо твої враження…';
  try {
    const response = await fetch(editId ? `/api/reviews/${encodeURIComponent(editId)}` : '/api/reviews', { method: editId ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, season: data.type === 'movie' ? undefined : data.season, requestId }) });
    if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Сервер повернув некоректну відповідь. Дані залишилися у формі — спробуйте ще раз.');
    const result = await response.json();
    if (!response.ok) { if (result.errors) showErrors(result.errors); throw new Error(response.status === 401 ? 'Сесія завершилася. Увійдіть знову в іншій вкладці та повторіть збереження — чернетка тут залишиться.' : result.message); }
    reset(); form.hidden = true; editId = null; history.replaceState(null, '', '/review.html');
    document.querySelector('#saved-review-link').href = `profile.html#review-${result.review.id}`;
    document.querySelector('#review-success > p:not(.eyebrow)').textContent=data.text?'Оцінка й відгук уже у твоєму профілі.':'Оцінку збережено у твоєму профілі.';
    control('success').hidden = false; control('success').focus();
  } catch (error) { message.textContent = error instanceof TypeError ? 'Немає з’єднання із сервером. Введені дані залишилися — спробуйте ще раз.' : (error.message || 'Не вдалося зберегти відгук. Спробуйте ще раз.'); }
  finally { busy(false); updateReleaseAvailability(); }
});
document.querySelector('#cancel-review').addEventListener('click', () => {
  if (pending || (dirty() && !window.confirm(editId ? 'Скасувати незбережені зміни?' : 'Очистити незбережений відгук?'))) return;
  if (editId && originalReview) {
    fields.forEach(name => { if (name === 'spoilers') control(name).checked = originalReview[name]; else control(name).value = originalReview[name] ?? ''; });
    seasonState(); baseline = JSON.stringify(payload()); showErrors({}); message.textContent = ''; updateReleaseAvailability(); return;
  }
  reset(); updateReleaseAvailability(); control('title').focus();
});
document.querySelector('#another-review').addEventListener('click', () => { location.assign('index.html#popular'); });
document.querySelector('#retry-review').addEventListener('click', load);
document.addEventListener('cinemarate:language', updateReleaseAvailability);
window.addEventListener('beforeunload', event => { if (dirty() || pending) { event.preventDefault(); event.returnValue = ''; } });
load();
