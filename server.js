const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const reviewValidation = require('./public/review-validation');
const catalog = require('./public/catalog-data');
const seededReleases = require('./public/release-data');
const avatarStorage = require('./avatar-storage');
const titleCoverStorage = require('./title-cover-storage');
const titleStillsStorage = require('./title-stills-storage');
const { createSupportPayments } = require('./monobank');

const port = process.env.PORT || 3000;
const publicDir = path.join(__dirname, 'public');
const dataDir = process.env.DATA_DIR || path.join(__dirname, 'data');
const usersFile = path.join(dataDir, 'users.json');
const reviewsFile = path.join(dataDir, 'reviews.json');
const catalogOverridesFile = path.join(dataDir, 'catalog-overrides.json');
const customTitlesFile = path.join(dataDir, 'custom-titles.json');
const releaseOverridesFile = path.join(dataDir, 'release-overrides.json');
const titleOverridesFile = path.join(dataDir, 'title-overrides.json');
const releaseRemindersFile = path.join(dataDir, 'release-reminders.json');
const watchlistsFile = path.join(dataDir, 'watchlists.json');
const videosDir = path.join(dataDir, 'trailers');
const MAX_TRAILER_BYTES = 100 * 1024 * 1024;
const notificationsFile = path.join(dataDir, 'notifications.json');
const authTokensFile = path.join(dataDir, 'auth-tokens.json');
const authRequestLimits = new Map();
const support = createSupportPayments({
  dataDir, saveJsonAtomically, token: process.env.MONO_TOKEN?.trim(),
  origin: process.env.NODE_ENV === 'production' ? process.env.APP_ORIGIN : appOrigin()
});

async function handleSupport(req, res, pathname) {
  const fail = (code, error) => sendJson(res, code, { error });
  try {
    if (pathname === '/api/support/webhook') {
      if (req.method !== 'POST') return fail(405, 'method');
      const raw = await readRaw(req, 65536);
      const code = await support.webhook(raw, req.headers['x-sign']);
      return sendJson(res, code, { received: code === 200 });
    }

    const userId = currentUser(req)?.id || null;
    if (pathname === '/api/support') {
      if (req.method === 'GET') {
        return sendJson(res, 200, { enabled: support.enabled, payments: support.history(userId) });
      }
      if (req.method !== 'POST') return fail(405, 'method');
      if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return fail(415, 'invalid');
      if (req.headers['sec-fetch-site'] === 'cross-site') return fail(403, 'invalid');
      const input = await readJson(req).catch(() => null);
      if (!input) return fail(400, 'invalid');
      const { code, ...result } = await support.start(userId, input, () =>
        consumeAuthLimit('support:' + (userId || req.socket.remoteAddress), 12));
      return sendJson(res, code, result);
    }
    const match = pathname.match(/^\/api\/support\/([a-f0-9-]{36})$/);
    if (!match) return fail(404, 'missing');
    if (req.method !== 'GET') return fail(405, 'method');
    const payment = await support.status(match[1], userId);
    return payment ? sendJson(res, 200, payment) : fail(404, 'missing');
  } catch (error) {
    if (error.message === 'FILE_TOO_LARGE') return fail(413, 'invalid');
    if (/^Monobank HTTP \d{3}$/.test(error.message)) console.warn(error.message);
    return fail(502, 'bank');
  }
}

function getReviews() {
  ensureDataStore();
  if (!fs.existsSync(reviewsFile)) return [];
  const titles = getPublicCatalog();
  const byId = new Map(titles.map(item => [item.id, item]));
  return JSON.parse(fs.readFileSync(reviewsFile, 'utf8')).map(review => {
    const title = review.titleId ? byId.get(review.titleId) : findCatalogTitleForReview(review, titles);
    if (!title) return review;
    const name = [title.title, title.ukTitle].includes(review.title) ? review.title : title.title;
    return { ...review, titleId: title.id, title: name, type: title.type };
  });
}

function getNotifications() {
  ensureDataStore();
  if (!fs.existsSync(notificationsFile)) return [];
  const value = JSON.parse(fs.readFileSync(notificationsFile, 'utf8'));
  return Array.isArray(value) ? value : [];
}

function getReleaseReminders() {
  ensureDataStore();
  if (!fs.existsSync(releaseRemindersFile)) return [];
  const value = JSON.parse(fs.readFileSync(releaseRemindersFile, 'utf8'));
  return Array.isArray(value) ? value : [];
}

const kyivDateFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit' });
function kyivDate(date) {
  const parts = kyivDateFormat.formatToParts(date);
  const part = type => parts.find(entry => entry.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function kyivToday() {
  return kyivDate(new Date());
}

function getWatchlists() {
  const value = fs.existsSync(watchlistsFile) ? JSON.parse(fs.readFileSync(watchlistsFile, 'utf8')) : {};
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function getTitleFollowers(titleId) {
  return Object.entries(getWatchlists())
    .filter(([, entries]) => Array.isArray(entries) && entries.some(entry => entry.titleId === titleId))
    .map(([userId]) => userId);
}

function addNotifications(recipients, details) {
  if (!recipients.length) return 0;
  const notifications = getNotifications();
  const startCount = notifications.length;
  const existing = new Set(notifications.filter(entry => entry.eventKey === details.eventKey).map(entry => entry.userId));
  const createdAt = new Date().toISOString();
  for (const userId of new Set(recipients)) {
    if (!userId || existing.has(userId)) continue;
    notifications.push({ ...details, id: crypto.randomUUID(), userId, createdAt, readAt: null });
  }
  const added = notifications.length - startCount;
  if (added) saveJsonAtomically(notificationsFile, notifications);
  return added;
}

function deliverDueReleaseReminders(onlyUserId) {
  const reminders = getReleaseReminders().filter(entry => !onlyUserId || entry.userId === onlyUserId);
  const watchlists = getWatchlists();
  const savedLists = onlyUserId ? [[onlyUserId, watchlists[onlyUserId]]] : Object.entries(watchlists);
  if (!reminders.length && !savedLists.some(([, entries]) => Array.isArray(entries) && entries.length)) return;

  const notifications = getNotifications();
  const byEvent = new Map(notifications.map(entry => [entry.eventKey, entry]));
  const notifiedTitles = new Set(notifications.filter(entry => entry.watchlistRelease).map(entry => `${entry.userId}:${entry.titleId}`));
  const titles = new Map(getPublicCatalog().map(item => [item.id, item]));
  const releases = getPublicReleases(titles).filter(event => isRealReleaseDate(event.date))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const releasesById = new Map(releases.map(event => [event.id, event]));
  const firstReleaseByTitle = new Map();
  for (const event of releases) {
    if (!firstReleaseByTitle.has(event.titleId)) firstReleaseByTitle.set(event.titleId, event);
  }
  const today = kyivToday();
  const createdAt = new Date().toISOString();
  let changed = false;

  function deliver(userId, event, fromWatchlist = false) {
    const title = event && titles.get(event.titleId);
    if (!title || event.date > today) return;
    const titleKey = `${userId}:${title.id}`;
    if (fromWatchlist && notifiedTitles.has(titleKey)) return;

    const eventKey = `release:${event.id}:${userId}`;
    let entry = byEvent.get(eventKey);
    if (!entry) {
      const dateUk = formatReleasePeriod(event.date, 'uk-UA');
      const dateEn = formatReleasePeriod(event.date, 'en-US');
      entry = {
        id: crypto.randomUUID(), userId, eventKey, titleId: title.id, kind: 'release', createdAt, readAt: null,
        message: `Реліз «${title.ukTitle}» відбувся ${dateUk}.`,
        messageEn: `“${title.title}” was released on ${dateEn}.`
      };
      byEvent.set(eventKey, entry);
      notifications.push(entry);
      changed = true;
    }
    if (fromWatchlist) {
      entry.watchlistRelease = true;
      notifiedTitles.add(titleKey);
      changed = true;
    }
  }

  for (const [userId, entries] of savedLists) {
    if (!Array.isArray(entries)) continue;
    for (const entry of entries) {
      const event = firstReleaseByTitle.get(entry.titleId);
      if (!event || event.date > today || !entry.addedAt) continue;
      const addedAt = new Date(entry.addedAt);
      if (Number.isFinite(addedAt.getTime()) && kyivDate(addedAt) < event.date) deliver(userId, event, true);
    }
  }
  for (const reminder of reminders) deliver(reminder.userId, releasesById.get(reminder.eventId));
  if (changed) saveJsonAtomically(notificationsFile, notifications);
}

function notifyTrailerFollowers(item, actorId) {
  const reviewers = getReviews().filter(review => review.titleId === item.id);
  const recipients = [...getTitleFollowers(item.id), ...reviewers.map(review => review.userId)].filter(userId => userId !== actorId);
  addNotifications(recipients, {
    eventKey: `trailer-added:${item.id}`, titleId: item.id, kind: 'trailer',
    message: `Для «${item.ukTitle}» додано трейлер.`,
    messageEn: `A trailer was added for “${item.title}”.`
  });
}

function formatReleasePeriod(period, locale) {
  const exact = period.length === 10;
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric', month: 'long', ...(exact ? { day: 'numeric' } : {}), timeZone: 'UTC'
  }).format(new Date(`${exact ? period : period + '-01'}T00:00:00Z`));
}

function notifyReleaseScheduleChange(previous, event, actorId) {
  const oldPeriod = previous?.date || previous?.month;
  const period = event?.date || event?.month;
  if (previous?.titleId === event?.titleId && oldPeriod === period) return;
  if (previous && event && previous.titleId !== event.titleId) {
    notifyReleaseScheduleChange(previous, null, actorId);
    notifyReleaseScheduleChange(null, event, actorId);
    return;
  }

  const today = kyivToday();
  if (!period && (!oldPeriod || oldPeriod < today.slice(0, oldPeriod.length))) return;
  if (event?.date && event.date <= today) return;
  if (event?.month && event.month < today.slice(0, 7)) return;
  const titleId = event?.titleId || previous.titleId;
  const item = getPublicCatalog().find(title => title.id === titleId);
  if (!item) return;
  const eventId = event?.id || previous.id;
  const subscribers = getReleaseReminders().filter(reminder => reminder.eventId === eventId);
  const recipients = [...getTitleFollowers(titleId), ...subscribers.map(reminder => reminder.userId)].filter(userId => userId !== actorId);
  if (!recipients.length) return;
  const whenUk = period ? formatReleasePeriod(period, 'uk-UA') : '';
  const whenEn = period ? formatReleasePeriod(period, 'en-US') : '';
  addNotifications(recipients, {
    eventKey: `release-schedule:${eventId}:${crypto.randomUUID()}`, titleId, kind: 'schedule',
    message: period ? `У календарі оновлено реліз «${item.ukTitle}». ${whenUk}${event.month ? ' (день ще не оголошено)' : ''}.` : `Запланований реліз «${item.ukTitle}» прибрали з календаря.`,
    messageEn: period ? `The release of “${item.title}” was updated. ${whenEn}${event.month ? ' (day to be announced)' : ''}.` : `The scheduled release of “${item.title}” was removed from the calendar.`
  });
}

function checkReleaseSchedule(previous, event, actorId) {
  try { notifyReleaseScheduleChange(previous, event, actorId); }
  catch (error) { console.error('Could not save release schedule notifications:', error.message); }
}

async function handleNotifications(req, res, pathname) {
  const account = currentUser(req);
  if (!account) return sendJson(res, 401, { message: 'Увійдіть, щоб переглянути сповіщення.' });
  if (req.method === 'GET' && pathname === '/api/notifications/subscriptions') {
    const ids = getReleaseReminders().filter(entry => entry.userId === account.id).map(entry => entry.eventId);
    return sendJson(res, 200, { eventIds: ids });
  }
  const subscription = pathname.match(/^\/api\/notifications\/subscriptions\/([a-z0-9-]{1,80})$/i);
  if (subscription && ['PUT', 'DELETE'].includes(req.method)) {
    const eventId = subscription[1];
    if (req.method === 'PUT' && !getPublicReleases().some(event => event.id === eventId && isRealReleaseDate(event.date))) {
      return sendJson(res, 404, { message: 'Реліз із точною датою не знайдено.' });
    }
    const reminders = getReleaseReminders();
    const exists = reminders.some(entry => entry.userId === account.id && entry.eventId === eventId);
    const updated = req.method === 'PUT'
      ? (exists ? reminders : [...reminders, { userId: account.id, eventId, createdAt: new Date().toISOString() }])
      : reminders.filter(entry => entry.userId !== account.id || entry.eventId !== eventId);
    if (updated.length !== reminders.length) saveJsonAtomically(releaseRemindersFile, updated);
    return sendJson(res, 200, { subscribed: req.method === 'PUT' });
  }
  if (req.method === 'GET' && pathname === '/api/notifications') {
    deliverDueReleaseReminders(account.id);
    const mine = getNotifications().filter(entry => entry.userId === account.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return sendJson(res, 200, { notifications: mine, unreadCount: mine.filter(entry => !entry.readAt).length });
  }
  const notifications = getNotifications();
  if (req.method === 'POST' && pathname === '/api/notifications/read-all') {
    const now = new Date().toISOString();
    let changed = false;
    for (const entry of notifications) if (entry.userId === account.id && !entry.readAt) { entry.readAt = now; changed = true; }
    if (changed) saveJsonAtomically(notificationsFile, notifications);
    return sendJson(res, 200, { message: 'Усі сповіщення позначено прочитаними.' });
  }
  const match = pathname.match(/^\/api\/notifications\/([a-f0-9-]{36})\/read$/i);
  if (req.method !== 'POST' || !match) return sendJson(res, 405, { message: 'Метод не підтримується.' });
  const entry = notifications.find(item => item.id === match[1] && item.userId === account.id);
  if (!entry) return sendJson(res, 404, { message: 'Сповіщення не знайдено.' });
  if (!entry.readAt) { entry.readAt = new Date().toISOString(); saveJsonAtomically(notificationsFile, notifications); }
  return sendJson(res, 200, { message: 'Сповіщення прочитано.' });
}

async function handleWatchlist(req, res, pathname) {
  const account = currentUser(req);
  if (!account) return sendJson(res, 401, { message: 'Увійдіть або створіть акаунт, щоб користуватися Watchlist.' });
  let payload;
  if (req.method === 'POST' && pathname === '/api/watchlist') {
    try { payload = await readJson(req); }
    catch { return sendJson(res, 400, { message: 'Некоректний запит.' }); }
    if (typeof payload.titleId !== 'string') return sendJson(res, 400, { message: 'Вкажіть тайтл для Watchlist.' });
    if (currentUser(req)?.id !== account.id) return sendJson(res, 401, { message: 'Сесія завершилася. Увійдіть знову.' });
  }
  const store = getWatchlists();
  const entries = Array.isArray(store[account.id]) ? store[account.id] : [];
  if (req.method === 'GET' && pathname === '/api/watchlist') {
    const titles = new Map(getPublicCatalog().map(item => [item.id, item]));
    const items = entries.map(entry => ({ ...entry, title: titles.get(entry.titleId) })).filter(entry => entry.title);
    return sendJson(res, 200, { items });
  }
  if (req.method === 'POST' && pathname === '/api/watchlist') {
    const title = getPublicCatalog().find(item => item.id === payload.titleId);
    if (!title) return sendJson(res, 404, { message: 'Тайтл не знайдено.' });
    if (!entries.some(entry => entry.titleId === title.id)) entries.unshift({ titleId: title.id, addedAt: new Date().toISOString() });
    store[account.id] = entries;
    saveJsonAtomically(watchlistsFile, store);
    return sendJson(res, 200, { saved: true, message: 'Тайтл додано до Watchlist.' });
  }
  const match = pathname.match(/^\/api\/watchlist\/([a-z0-9-]{1,80})$/i);
  if (req.method === 'DELETE' && match) {
    try { deliverDueReleaseReminders(account.id); }
    catch (error) { console.error('Could not check release reminders:', error.message); }
    store[account.id] = entries.filter(entry => entry.titleId !== match[1]);
    saveJsonAtomically(watchlistsFile, store);
    return sendJson(res, 200, { saved: false, message: 'Тайтл видалено з Watchlist.' });
  }
  return sendJson(res, 405, { message: 'Метод не підтримується.' });
}

async function handleReviewItem(req, res, id) {
  const user = currentUser(req);
  if (!user) return sendJson(res, 401, { message: 'Увійдіть, щоб працювати з відгуком.' });
  let reviews = getReviews();
  let index = reviews.findIndex(item => item.id === id);
  if (index < 0) return sendJson(res, 404, { message: 'Відгук не знайдено. Можливо, його видалено.' });
  let review = reviews[index];
  if (review.userId !== user.id) return sendJson(res, 403, { message: 'Доступ заборонено. Цей відгук належить іншому користувачу.' });
  if (req.method === 'GET') return sendJson(res, 200, { review });
  if (!['PATCH', 'DELETE'].includes(req.method)) return sendJson(res, 405, { message: 'Метод не підтримується.' });
  if (req.method === 'PATCH') {
    let payload;
    try { payload = await readJson(req); } catch { return sendJson(res, 400, { message: 'Некоректний запит.' }); }
    // Re-read after receiving the body so concurrent changes are not overwritten.
    reviews = getReviews(); index = reviews.findIndex(item => item.id === id); review = reviews[index];
    if (!review) return sendJson(res, 404, { message: 'Відгук уже видалено.' });
    if (review.userId !== user.id) return sendJson(res, 403, { message: 'Доступ заборонено.' });
    const { value, errors } = reviewValidation.validate(payload);
    if (Object.keys(errors).length) return sendJson(res, 400, { message: 'Перевірте позначені поля.', errors });
    const catalogTitle = findCatalogTitleForReview({ ...value, titleId: payload.titleId });
    if (!catalogTitle) return sendJson(res, 400, { message: 'Відгук можна залишити лише для тайтлу з каталогу.' });
    if (!getTitleReleaseState(catalogTitle).released) return sendJson(res, 403, { message: 'Оцінювання та відгуки відкриються після офіційного виходу тайтлу.' });
    reviews[index] = { ...review, ...value, titleId: catalogTitle.id, updatedAt: new Date().toISOString() };
  } else reviews.splice(index, 1);
  try { saveJsonAtomically(reviewsFile, reviews); }
  catch { return sendJson(res, 500, { message: 'Зміни не збережено. Спробуйте ще раз.' }); }
  return sendJson(res, 200, req.method === 'PATCH' ? { review: reviews[index] } : { message: 'Відгук видалено.' });
}

async function handleReviews(req, res) {
  const user = currentUser(req);
  if (!user) return sendJson(res, 401, { message: 'Увійдіть, щоб працювати з відгуками.' });
  if (req.method === 'GET') return sendJson(res, 200, { reviews: getReviews().filter(item => item.userId === user.id).reverse() });
  if (req.method !== 'POST') return sendJson(res, 405, { message: 'Метод не підтримується.' });
  let payload;
  try { payload = await readJson(req); }
  catch { return sendJson(res, 400, { message: 'Некоректний або завеликий запит.' }); }
  const { value, errors } = reviewValidation.validate(payload);
  if (!/^[a-f0-9-]{36}$/i.test(payload.requestId || '')) return sendJson(res, 400, { message: 'Некоректний ідентифікатор запиту.' });
  if (Object.keys(errors).length) return sendJson(res, 400, { message: 'Перевірте позначені поля.', errors });
  const catalogTitle = findCatalogTitleForReview({ ...value, titleId: payload.titleId });
  if (!catalogTitle) return sendJson(res, 400, { message: 'Відгук можна залишити лише для тайтлу з каталогу.' });
  if (!getTitleReleaseState(catalogTitle).released) return sendJson(res, 403, { message: 'Оцінювання та відгуки відкриються після офіційного виходу тайтлу.' });
  const reviews = getReviews();
  const previous = reviews.find(item => item.userId === user.id && item.requestId === payload.requestId);
  if (previous) {
    const same = previous.titleId === catalogTitle.id && Object.keys(value).every(key => key === 'title' || previous[key] === value[key]);
    return sendJson(res, same ? 200 : 409, same ? { review: previous } : { message: 'Попередній відгук уже збережено. Перевірте профіль або почніть нову чернетку.' });
  }
  const review = { id: crypto.randomUUID(), userId: user.id, requestId: payload.requestId, ...value, titleId: catalogTitle.id, createdAt: new Date().toISOString() };
  reviews.push(review);
  try { saveJsonAtomically(reviewsFile, reviews); }
  catch { return sendJson(res, 500, { message: 'Не вдалося зберегти відгук. Дані у формі залишилися — спробуйте ще раз.' }); }
  return sendJson(res, 201, { review });
}

function summarizeRatings(titleReviews) {
  const latestByUser = new Map();
  for (const review of titleReviews) {
    const previous = latestByUser.get(review.userId);
    const timestamp = review.updatedAt || review.createdAt;
    if (!previous || timestamp > (previous.updatedAt || previous.createdAt)) latestByUser.set(review.userId, review);
  }
  const scores = [...latestByUser.values()].map(review => review.score).filter(score => Number.isInteger(score) && score >= 1 && score <= 10);
  return { averageScore: scores.length ? Number((scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(1)) : null, ratingCount: scores.length };
}

function findCatalogTitleForReview(review, titles = getPublicCatalog()) {
  const normalize = value => String(value || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('uk');
  return titles.find(title => (!review.titleId || title.id === review.titleId) && title.type === review.type && [title.title, title.ukTitle].some(name => normalize(name) === normalize(review.title))) || null;
}

function getTitleReleaseState(title, releaseEvents = getPublicReleases(), today = kyivToday()) {
  const currentYear = Number(today.slice(0, 4));
  if (title.year < currentYear) return { released: true, releaseDate: null };
  const dates = releaseEvents.filter(event => event.titleId === title.id && event.date && isRealReleaseDate(event.date)).map(event => event.date).sort();
  const releaseDate = dates[0] || null;
  if (releaseDate && releaseDate <= today) return { released: true, releaseDate };
  return { released: false, releaseDate };
}

async function handlePublicTitleReviews(req, res, id) {
  if (req.method !== 'GET') return sendJson(res, 405, { message: 'Метод не підтримується.' });
  const title = getPublicCatalog().find(item => item.id === id);
  if (!title) return sendJson(res, 404, { message: 'Тайтл не знайдено.' });
  const release = getTitleReleaseState(title);
  if (!release.released) return sendJson(res, 200, { averageScore: null, ratingCount: 0, reviews: [], ...release });

  const titleReviews = getReviews().filter(review => review.titleId === title.id);
  const users = new Map(getUsers().map(user => [user.id, user.nickname || user.name || 'Глядач']));
  const current = currentUser(req);
  const publicReviews = titleReviews.filter(review => typeof review.text === 'string' && review.text.trim().length > 0).map(review => ({
    id: review.id, score: review.score, text: review.text, watchedOn: review.watchedOn || '', spoilers: Boolean(review.spoilers),
    season: review.season || null, createdAt: review.updatedAt || review.createdAt,
    authorName: users.get(review.userId) || 'Глядач', isMine: Boolean(current && review.userId === current.id)
  })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return sendJson(res, 200, { ...summarizeRatings(titleReviews), ...release, reviews: publicReviews });
}

async function handleTitleRatings(req, res) {
  if (req.method !== 'GET') return sendJson(res, 405, { message: 'Метод не підтримується.' });
  const reviews = getReviews();
  const ratings = {};
  const titles = getPublicCatalog();
  const releases = getPublicReleases();
  const today = kyivToday();
  for (const title of titles) {
    const matches = reviews.filter(review => review.titleId === title.id);
    const release = getTitleReleaseState(title, releases, today);
    ratings[title.id] = { ...(release.released ? summarizeRatings(matches) : { averageScore:null, ratingCount:0 }), ...release };
  }
  return sendJson(res, 200, { ratings });
}
const sessions = new Map();
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function ensureDataStore() {
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(usersFile)) fs.writeFileSync(usersFile, '[]\n', { mode: 0o600 });
}

function getUsers() {
  ensureDataStore();
  return JSON.parse(fs.readFileSync(usersFile, 'utf8'));
}

function saveUsers(users) {
  const temporary = usersFile + '.' + crypto.randomUUID() + '.tmp';
  try { fs.writeFileSync(temporary, `${JSON.stringify(users, null, 2)}\n`, { mode: 0o600 }); fs.renameSync(temporary, usersFile); }
  catch (error) { try { fs.unlinkSync(temporary); } catch {} throw error; }
}

function saveJsonAtomically(file, value) {
  const temporary = file + '.' + crypto.randomUUID() + '.tmp';
  try { fs.writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 }); fs.renameSync(temporary, file); }
  catch (error) { try { fs.unlinkSync(temporary); } catch {} throw error; }
}

function mailConfigured() { return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM); }
async function sendMail(to, subject, html) {
  if (!mailConfigured()) throw new Error('EMAIL_NOT_CONFIGURED');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject, html })
  });
  if (!response.ok) throw new Error('EMAIL_DELIVERY_FAILED');
}
function consumeAuthLimit(key, limit = 5) {
  const now = Date.now(); const entry = authRequestLimits.get(key);
  if (!entry || entry.expiresAt < now) { authRequestLimits.set(key, { count: 1, expiresAt: now + 15 * 60 * 1000 }); return true; }
  if (entry.count >= limit) return false;
  entry.count += 1; return true;
}
function issueAuthToken(record) {
  const tokens = fs.existsSync(authTokensFile) ? JSON.parse(fs.readFileSync(authTokensFile, 'utf8')) : [];
  const raw = crypto.randomBytes(32).toString('hex');
  const recordWithHash = { ...record, tokenHash: crypto.createHash('sha256').update(raw).digest('hex'), expiresAt: Date.now() + 30 * 60 * 1000 };
  saveJsonAtomically(authTokensFile, [...tokens.filter(item => item.purpose !== record.purpose || item.userId !== record.userId), recordWithHash]);
  return raw;
}
function takeAuthToken(raw, purpose) {
  if (typeof raw !== 'string' || !/^[a-f0-9]{64}$/.test(raw)) return null;
  const tokens = fs.existsSync(authTokensFile) ? JSON.parse(fs.readFileSync(authTokensFile, 'utf8')) : [];
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  const index = tokens.findIndex(item => item.purpose === purpose && item.tokenHash === hash && item.expiresAt > Date.now());
  if (index < 0) return null;
  const [record] = tokens.splice(index, 1); saveJsonAtomically(authTokensFile, tokens); return record;
}
function invalidateSessions(userId) {
  for (const [token, session] of sessions) if (session.user.id === userId) sessions.delete(token);
}
function appOrigin(req) {
  const configured = process.env.APP_ORIGIN;
  if (configured) return configured.replace(/\/$/, '');
  return `http://localhost:${port}`;
}

function getCatalogOverrides() {
  ensureDataStore();
  if (!fs.existsSync(catalogOverridesFile)) return {};
  const value = JSON.parse(fs.readFileSync(catalogOverridesFile, 'utf8'));
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function getPublicCatalog() {
  const overrides = getCatalogOverrides();
  const additions = fs.existsSync(customTitlesFile) ? JSON.parse(fs.readFileSync(customTitlesFile,'utf8')) : [];
  const titleOverrides = fs.existsSync(titleOverridesFile) ? JSON.parse(fs.readFileSync(titleOverridesFile, 'utf8')) : {};
  return [...catalog, ...(Array.isArray(additions) ? additions : [])]
    .map(item => ({ ...item, ...(titleOverrides[item.id] || {}) }))
    .map(item => ({ ...item, stillPhotos: Array.isArray(item.stillPhotos) ? item.stillPhotos.filter(url => titleStillsStorage.storedFilename(url)) : [] }))
    .map(item => Object.hasOwn(overrides, item.id) ? { ...item, trailerUrl: overrides[item.id] } : item);
}

function getPublicReleases(titles = new Map(getPublicCatalog().map(item => [item.id, item]))) {
  const overrides = fs.existsSync(releaseOverridesFile) ? JSON.parse(fs.readFileSync(releaseOverridesFile,'utf8')) : {};
  const additions = Array.isArray(overrides.additions) ? overrides.additions : [];
  const changes = overrides.changes && typeof overrides.changes === 'object' ? overrides.changes : {};
  const removed = new Set(Array.isArray(overrides.removed) ? overrides.removed : []);
  const events = seededReleases.filter(event => !removed.has(event.id)).map(event => {
    const change = changes[event.id] || {};
    const updated = { ...event, ...change };
    if (change.date) delete updated.month;
    if (change.month) delete updated.date;
    return updated;
  });
  return [...events, ...additions].map(event => ({ ...event, type: titles.get(event.titleId)?.type || event.type }));
}

function isRealReleaseDate(value) {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const [year,month,day]=value.split('-').map(Number);const date=new Date(Date.UTC(year,month-1,day));
  return date.getUTCFullYear()===year&&date.getUTCMonth()===month-1&&date.getUTCDate()===day;
}

function removeStoredTrailer(url) {
  const match=typeof url==='string'&&url.match(/^\/api\/trailers\/([a-f0-9-]{36}\.(?:mp4|webm))$/i);
  if(match)try{fs.unlinkSync(path.join(videosDir,match[1]));}catch{}
}

function validateManagedTitle(input) {
  const value = {
    title: typeof input.title === 'string' ? input.title.trim() : '',
    ukTitle: typeof input.ukTitle === 'string' ? input.ukTitle.trim() : '',
    type: input.type,
    year: Number(input.year),
    genre: typeof input.genre === 'string' ? input.genre.trim() : '',
    description: typeof input.description === 'string' ? input.description.trim() : '',
    source: typeof input.source === 'string' ? input.source.trim() : '',
    creditsLabel: typeof input.creditsLabel === 'string' ? input.creditsLabel.trim() : '',
    descriptionEn: typeof input.descriptionEn === 'string' ? input.descriptionEn.trim() : '',
    credits: Array.isArray(input.credits) ? input.credits.map(name => typeof name === 'string' ? name.trim() : '') : []
  };
  const errors = {};
  if (value.title.length < 2 || value.title.length > 120) errors.title = 'Оригінальна назва: 2–120 символів.';
  if (value.ukTitle.length < 2 || value.ukTitle.length > 120) errors.ukTitle = 'Українська назва: 2–120 символів.';
  if (!['movie','series','anime'].includes(value.type)) errors.type = 'Оберіть тип тайтлу.';
  if (!Number.isInteger(value.year) || value.year < 1888 || value.year > new Date().getFullYear()+10) errors.year = 'Перевірте рік.';
  if (value.genre.length < 2 || value.genre.length > 60) errors.genre = 'Жанр: 2–60 символів.';
  if (value.description.length < 20 || value.description.length > 1200) errors.description = 'Опис: 20–1200 символів.';
  if (value.descriptionEn.length < 20 || value.descriptionEn.length > 1200) errors.descriptionEn = 'Англійський опис: 20–1200 символів.';
  if (value.source.length > 2048 || (value.source && !/^https:\/\//i.test(value.source))) errors.source = 'Джерело має бути посиланням HTTPS.';
  if (value.creditsLabel.length > 80) errors.creditsLabel = 'Підпис учасників: до 80 символів.';
  if (value.credits.length > 30 || value.credits.some(name => name.length < 1 || name.length > 100)) errors.credits = 'Додайте до 30 імен, кожне до 100 символів.';
  return {value,errors};
}

async function handleContentManagement(req,res,pathname) {
  const account = requireRole(req,res,['admin','producer'],'Керувати каталогом можуть лише адміністратори та продюсери.');
  if (!account) return;
  if (pathname === '/api/manage/titles' && req.method === 'GET') return sendJson(res, 200, { titles: getPublicCatalog() });
  if (pathname === '/api/manage/titles' && req.method === 'POST') {
    let payload; try { payload=await readJson(req); } catch { return sendJson(res,400,{message:'Некоректна форма.'}); }
    const {value,errors}=validateManagedTitle(payload);
    if (Object.keys(errors).length) return sendJson(res,400,{message:'Перевірте поля форми.',errors});
    const id=crypto.randomUUID().replace(/-/g,'');
    const item={id,title:value.title,ukTitle:value.ukTitle,year:value.year,type:value.type,genre:value.genre,description:value.description,descriptionEn:value.descriptionEn,source:value.source,creditsLabel:value.creditsLabel || (value.type==='anime'?'Актори озвучення':'У головних ролях'),credits:value.credits,trailerUrl:null,posterUrl:null,palette:getPublicCatalog().length%6};
    const additions=fs.existsSync(customTitlesFile)?JSON.parse(fs.readFileSync(customTitlesFile,'utf8')):[];
    additions.push(item); saveJsonAtomically(customTitlesFile,additions);
    return sendJson(res,201,{item,message:'Тайтл додано до каталогу.'});
  }
  const titleCoverEdit = pathname.match(/^\/api\/manage\/titles\/([a-z0-9-]{1,80})\/cover$/i);
  if (titleCoverEdit && ['PUT','DELETE'].includes(req.method)) {
    const current = getPublicCatalog().find(item => item.id === titleCoverEdit[1]);
    if (!current) return sendJson(res, 404, { message: 'Тайтл не знайдено.' });
    const overrides = fs.existsSync(titleOverridesFile) ? JSON.parse(fs.readFileSync(titleOverridesFile, 'utf8')) : {};
    const updated = { ...(overrides[current.id] || {}) };
    const previousFile = titleCoverStorage.storedFilename(current.posterUrl);
    if (req.method === 'DELETE') {
      delete updated.posterUrl;
      overrides[current.id] = updated;
      saveJsonAtomically(titleOverridesFile, overrides);
      if (previousFile) titleCoverStorage.remove(dataDir, previousFile);
      return sendJson(res, 200, { item: { ...current, posterUrl: null }, message: 'Обкладинку прибрано.' });
    }
    let image;
    try { image = await titleCoverStorage.readImage(req); }
    catch (error) { return sendJson(res, error.status || 400, { message: error.message || 'Не вдалося прочитати обкладинку.' }); }
    const file = titleCoverStorage.filename();
    try {
      titleCoverStorage.save(dataDir, file, image);
      updated.posterUrl = `/api/title-covers/${file}`;
      overrides[current.id] = updated;
      saveJsonAtomically(titleOverridesFile, overrides);
      if (previousFile) titleCoverStorage.remove(dataDir, previousFile);
    } catch {
      titleCoverStorage.remove(dataDir, file);
      return sendJson(res, 500, { message: 'Не вдалося зберегти обкладинку. Спробуйте ще раз.' });
    }
    return sendJson(res, 200, { item: { ...current, posterUrl: updated.posterUrl }, message: 'Обкладинку оновлено.' });
  }
  if (titleCoverEdit) return sendJson(res, 405, { message: 'Метод не підтримується.' });
  const titleGalleryEdit = pathname.match(/^\/api\/manage\/titles\/([a-z0-9-]{1,80})\/gallery(?:\/([a-f0-9-]{36}\.webp))?$/i);
  if (titleGalleryEdit) {
    const current = getPublicCatalog().find(item => item.id === titleGalleryEdit[1]);
    if (!current) return sendJson(res, 404, { message: 'Тайтл не знайдено.' });
    const overrides = fs.existsSync(titleOverridesFile) ? JSON.parse(fs.readFileSync(titleOverridesFile, 'utf8')) : {};
    const updated = { ...(overrides[current.id] || {}) };
    const photos = Array.isArray(current.stillPhotos) ? current.stillPhotos.filter(url => titleStillsStorage.storedFilename(url)) : [];
    if (req.method === 'POST' && !titleGalleryEdit[2]) {
      if (photos.length >= 12) return sendJson(res, 400, { message: 'Для одного тайтлу можна додати не більше 12 фото.' });
      let image;
      try { image = await titleStillsStorage.readImage(req); }
      catch (error) { return sendJson(res, error.status || 400, { message: error.message || 'Не вдалося прочитати фото.' }); }
      const file = titleStillsStorage.filename();
      try {
        titleStillsStorage.save(dataDir, file, image);
        photos.push(`/api/title-stills/${file}`);
        updated.stillPhotos = photos;
        overrides[current.id] = updated;
        saveJsonAtomically(titleOverridesFile, overrides);
      } catch {
        titleStillsStorage.remove(dataDir, file);
        return sendJson(res, 500, { message: 'Не вдалося зберегти фото. Спробуйте ще раз.' });
      }
      return sendJson(res, 201, { stillPhotos: photos, message: 'Фото додано до галереї.' });
    }
    if (req.method === 'DELETE' && titleGalleryEdit[2]) {
      const url = `/api/title-stills/${titleGalleryEdit[2]}`;
      if (!photos.includes(url)) return sendJson(res, 404, { message: 'Фото не знайдено в галереї цього тайтлу.' });
      updated.stillPhotos = photos.filter(photo => photo !== url);
      overrides[current.id] = updated;
      saveJsonAtomically(titleOverridesFile, overrides);
      titleStillsStorage.remove(dataDir, titleGalleryEdit[2]);
      return sendJson(res, 200, { stillPhotos: updated.stillPhotos, message: 'Фото прибрано з галереї.' });
    }
    return sendJson(res, 405, { message: 'Метод не підтримується.' });
  }
  const titleEdit = pathname.match(/^\/api\/manage\/titles\/([a-z0-9-]{1,80})$/i);
  if (titleEdit && req.method === 'PATCH') {
    let payload; try { payload = await readJson(req); } catch { return sendJson(res, 400, { message: 'Некоректна форма.' }); }
    const current = getPublicCatalog().find(item => item.id === titleEdit[1]);
    if (!current) return sendJson(res, 404, { message: 'Тайтл не знайдено.' });
    const { value, errors } = validateManagedTitle(payload);
    if (Object.keys(errors).length) return sendJson(res, 400, { message: 'Перевірте поля форми.', errors });
    const updated = { ...current, ...value };
    // Resolve legacy name-only reviews before changing the catalog keys they use.
    if (current.title !== updated.title || current.ukTitle !== updated.ukTitle || current.type !== updated.type) {
      const reviews = getReviews();
      if (reviews.some(review => review.titleId === current.id)) saveJsonAtomically(reviewsFile, reviews);
    }
    const overrides = fs.existsSync(titleOverridesFile) ? JSON.parse(fs.readFileSync(titleOverridesFile, 'utf8')) : {};
    overrides[current.id] = Object.fromEntries(['title','ukTitle','type','year','genre','description','descriptionEn','source','creditsLabel','credits','posterUrl','stillPhotos'].map(key => [key, updated[key]]));
    saveJsonAtomically(titleOverridesFile, overrides);
    return sendJson(res, 200, { item: updated, message: 'Картку тайтлу оновлено.' });
  }
  if (pathname === '/api/manage/releases' && req.method === 'GET') return sendJson(res,200,{releases:getPublicReleases(),titles:getPublicCatalog().map(({id,title,ukTitle,type})=>({id,title,ukTitle,type}))});
  if (pathname === '/api/manage/releases' && req.method === 'POST') {
    let payload; try { payload=await readJson(req); } catch { return sendJson(res,400,{message:'Некоректна форма.'}); }
    const title=getPublicCatalog().find(item=>item.id===payload.titleId);
    const hasDate=typeof payload.date==='string'&&payload.date.length>0, hasMonth=typeof payload.month==='string'&&payload.month.length>0;
    const exact=hasDate&&isRealReleaseDate(payload.date);
    const monthOnly=hasMonth && /^\d{4}-(0[1-9]|1[0-2])$/.test(payload.month);
    let sourceValid=false; try { const u=new URL(payload.sourceUrl); sourceValid=['http:','https:'].includes(u.protocol); } catch {}
    if (!title || hasDate===hasMonth || (hasDate&&!exact) || (hasMonth&&!monthOnly) || !['UA','WORLDWIDE','JP','UNSPECIFIED'].includes(payload.market) || !['movie','series','anime'].includes(title.type) || typeof payload.eventLabel!=='string' || payload.eventLabel.trim().length<3 || payload.eventLabel.length>80 || typeof payload.eventLabelEn!=='string' || payload.eventLabelEn.trim().length<3 || payload.eventLabelEn.length>80 || typeof payload.platform!=='string' || payload.platform.trim().length<1 || payload.platform.length>100 || typeof payload.platformEn!=='string' || payload.platformEn.trim().length<1 || payload.platformEn.length>100 || !sourceValid) return sendJson(res,400,{message:'Перевірте тайтл, дату, регіон, назви події й платформи обома мовами та HTTP/HTTPS джерело.'});
    const db=fs.existsSync(releaseOverridesFile)?JSON.parse(fs.readFileSync(releaseOverridesFile,'utf8')):{additions:[],changes:{},removed:[]};
    const event={id:crypto.randomUUID(),titleId:title.id,...(exact?{date:payload.date}:{month:payload.month}),type:title.type,eventLabel:payload.eventLabel.trim(),eventLabelEn:payload.eventLabelEn.trim(),market:payload.market,platform:payload.platform.trim(),platformEn:payload.platformEn.trim(),sourceUrl:payload.sourceUrl.trim()};
    db.additions.push(event);
    saveJsonAtomically(releaseOverridesFile, db);
    checkReleaseSchedule(null, event, account.id);
    return sendJson(res, 201, { event, message: 'Подію додано.' });
  }
  const edit=pathname.match(/^\/api\/manage\/releases\/([a-z0-9-]{1,80})$/i);
  if (edit && req.method==='PATCH') {
    let payload; try { payload=await readJson(req); } catch { return sendJson(res,400,{message:'Некоректна форма.'}); }
    const title=getPublicCatalog().find(item=>item.id===payload.titleId); const hasDate=typeof payload.date==='string'&&payload.date.length>0,hasMonth=typeof payload.month==='string'&&payload.month.length>0;const exact=hasDate&&isRealReleaseDate(payload.date);const monthOnly=hasMonth&&/^\d{4}-(0[1-9]|1[0-2])$/.test(payload.month);
    let sourceValid=false;try{const u=new URL(payload.sourceUrl);sourceValid=['http:','https:'].includes(u.protocol);}catch{}
    if(!title||hasDate===hasMonth||(hasDate&&!exact)||(hasMonth&&!monthOnly)||!['UA','WORLDWIDE','JP','UNSPECIFIED'].includes(payload.market)||typeof payload.eventLabel!=='string'||payload.eventLabel.trim().length<3||payload.eventLabel.length>80||typeof payload.eventLabelEn!=='string'||payload.eventLabelEn.trim().length<3||payload.eventLabelEn.length>80||typeof payload.platform!=='string'||payload.platform.trim().length<1||payload.platform.length>100||typeof payload.platformEn!=='string'||payload.platformEn.trim().length<1||payload.platformEn.length>100||!sourceValid) return sendJson(res,400,{message:'Перевірте тайтл, дату, регіон, назви події й платформи обома мовами та HTTPS/HTTP джерело.'});
    const db=fs.existsSync(releaseOverridesFile)?JSON.parse(fs.readFileSync(releaseOverridesFile,'utf8')):{additions:[],changes:{},removed:[]};
    const original=getPublicReleases().find(item=>item.id===edit[1]); if(!original) return sendJson(res,404,{message:'Подію не знайдено.'});
    const updated={...original,titleId:title.id,type:title.type,eventLabel:payload.eventLabel.trim(),eventLabelEn:payload.eventLabelEn.trim(),market:payload.market,platform:payload.platform.trim(),platformEn:payload.platformEn.trim(),sourceUrl:payload.sourceUrl.trim(),... (exact?{date:payload.date,month:undefined}:{date:undefined,month:payload.month})};
    if(db.additions.some(item=>item.id===edit[1])) db.additions=db.additions.map(item=>item.id===edit[1]?updated:item); else db.changes[edit[1]]=updated;
    saveJsonAtomically(releaseOverridesFile, db);
    checkReleaseSchedule(original, updated, account.id);
    return sendJson(res, 200, { event: updated, message: 'Подію оновлено.' });
  }
  if(edit && req.method==='DELETE') {
    const db=fs.existsSync(releaseOverridesFile)?JSON.parse(fs.readFileSync(releaseOverridesFile,'utf8')):{additions:[],changes:{},removed:[]};
    const original = getPublicReleases().find(item => item.id === edit[1]);
    if (!original) return sendJson(res, 404, { message: 'Подію не знайдено.' });
    db.additions=db.additions.filter(item=>item.id!==edit[1]); delete db.changes[edit[1]]; if(seededReleases.some(item=>item.id===edit[1])&&!db.removed.includes(edit[1])) db.removed.push(edit[1]);
    saveJsonAtomically(releaseOverridesFile, db);
    checkReleaseSchedule(original, null, account.id);
    return sendJson(res, 200, { message: 'Подію видалено.' });
  }
  return sendJson(res,405,{message:'Метод не підтримується.'});
}

function roleOf(user) {
  const configuredAdmin = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (configuredAdmin && user.email.toLowerCase() === configuredAdmin) return 'admin';
  return user.role === 'producer' ? 'producer' : 'user';
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;
}

function passwordMatches(password, storedHash) {
  const [salt, hash] = storedHash.split(':');
  if (!salt || !/^[a-f0-9]{128}$/.test(hash || '')) return false;
  return crypto.timingSafeEqual(crypto.scryptSync(password, salt, 64), Buffer.from(hash, 'hex'));
}

function parseCookies(req) {
  return Object.fromEntries((req.headers.cookie || '').split(';').filter(Boolean).map(cookie => {
    const divider = cookie.indexOf('=');
    return [cookie.slice(0, divider).trim(), cookie.slice(divider + 1)];
  }));
}

function currentUser(req) {
  const token = parseCookies(req).cinemaSession;
  const session = sessions.get(token);
  if (!session || session.expiresAt < Date.now()) { sessions.delete(token); return null; }
  const user = getUsers().find(item => item.id === session.user.id);
  return user ? publicUser(user) : null;
}

function createSession(req, res, user) {
  sessions.delete(parseCookies(req).cinemaSession);
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { user, expiresAt: Date.now() + SESSION_DURATION });
  res.setHeader('Set-Cookie', `cinemaSession=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_DURATION / 1000}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
}

function clearSession(req, res) {
  sessions.delete(parseCookies(req).cinemaSession);
  res.setHeader('Set-Cookie', `cinemaSession=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    let tooLarge = false;
    // Decode split UTF-8 characters only once all of their bytes arrive.
    req.setEncoding('utf8');
    req.on('data', chunk => {
      if (tooLarge) return;
      body += chunk;
      if (Buffer.byteLength(body) > 10000) { tooLarge = true; body = ''; reject(new Error('Завеликий запит')); }
    });
    req.on('end', () => {
      if (tooLarge) return;
      try {
        const payload = JSON.parse(body || '{}');
        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error();
        resolve(payload);
      } catch { reject(new Error('Некоректні дані')); }
    });
    req.on('error', reject);
  });
}

function readRaw(req,limit) {
  return new Promise((resolve,reject)=>{
    const chunks=[];let size=0;let tooLarge=false;
    req.on('data',chunk=>{
      size+=chunk.length;
      if(size>limit){tooLarge=true;chunks.length=0;req.resume();return;}
      if(!tooLarge)chunks.push(chunk);
    });
    req.on('end',()=>tooLarge?reject(new Error('FILE_TOO_LARGE')):resolve(Buffer.concat(chunks)));
    req.on('error',reject);
  });
}

function publicUser(user) {
  const nickname = user.nickname || user.name;
  return { id: user.id, name: nickname, nickname, fullName: user.fullName || '', email: user.email, createdAt: user.createdAt,
    role: roleOf(user),
    avatarUrl: user.avatar ? `/api/avatars/${user.id}/${user.avatar}` : null,
    bio: user.bio || '', settings: { showRatings: user.settings?.showRatings ?? true, reducedMotion: user.settings?.reducedMotion ?? false } };
}

function requireRole(req, res, allowedRoles, message) {
  const account = currentUser(req);
  if (!account) { sendJson(res, 401, { message: 'Увійдіть в акаунт.' }); return null; }
  if (!allowedRoles.includes(account.role)) { sendJson(res, 403, { message: message || 'Недостатньо прав для цієї дії.' }); return null; }
  return account;
}

async function handleTrailer(req, res, id) {
  const account = requireRole(req, res, ['producer', 'admin'], 'Додавати трейлери можуть лише продюсери та адміністратори.');
  if (!account) return;
  const item = getPublicCatalog().find(entry => entry.id === id);
  if (!item) return sendJson(res, 404, { message: 'Тайтл не знайдено.' });
  if (req.method === 'DELETE') {
    try {
      const overrides = getCatalogOverrides();
      const previous=overrides[id];
      overrides[id] = null;
      saveJsonAtomically(catalogOverridesFile, overrides);
      removeStoredTrailer(previous);
      return sendJson(res, 200, { message: 'Трейлер видалено.' });
    } catch { return sendJson(res, 500, { message: 'Не вдалося видалити трейлер.' }); }
  }
  if (req.method === 'POST') {
    const mime=req.headers['content-type'];
    const ext=mime==='video/mp4'?'.mp4':mime==='video/webm'?'.webm':'';
    if(!ext)return sendJson(res,400,{message:'Завантажте відео у форматі MP4 або WebM.'});
    const declaredLength=req.headers['content-length'];
    if(declaredLength!==undefined){
      const length=Number(declaredLength);
      if(!Number.isSafeInteger(length)||length<1)return sendJson(res,400,{message:'Файл порожній або має некоректний розмір.'});
      if(length>MAX_TRAILER_BYTES)return sendJson(res,413,{message:'Файл має бути до 100 МБ.'});
    }
    let filePath = '';
    try {
      const bytes=await readRaw(req,MAX_TRAILER_BYTES);
      if(!bytes.length)return sendJson(res,400,{message:'Файл порожній.'});
      const validSignature=ext==='.mp4'?(bytes.length>11&&bytes.toString('ascii',4,8)==='ftyp'):(bytes.length>4&&bytes.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3])));
      if(!validSignature)return sendJson(res,400,{message:'Вміст файлу не відповідає формату MP4 або WebM.'});
      fs.mkdirSync(videosDir,{recursive:true});
      const fileName=`${crypto.randomUUID()}${ext}`; filePath=path.join(videosDir,fileName); fs.writeFileSync(filePath,bytes,{flag:'wx',mode:0o600});
      const overrides=getCatalogOverrides(); const previous=Object.hasOwn(overrides, id) ? overrides[id] : item.trailerUrl;
      const trailerUrl=`/api/trailers/${fileName}`; overrides[id]=trailerUrl; saveJsonAtomically(catalogOverridesFile,overrides);
      removeStoredTrailer(previous);
      if (!previous) {
        try { notifyTrailerFollowers(item, account.id); }
        catch (error) { console.error('Trailer notification creation failed:', error.message); }
      }
      return sendJson(res,201,{trailerUrl,message:'Відео завантажено.'});
    } catch(error){
      if(filePath)try{fs.unlinkSync(filePath);}catch{}
      return sendJson(res,error.message==='FILE_TOO_LARGE'?413:500,{message:error.message==='FILE_TOO_LARGE'?'Файл перевищує ліміт 100 МБ.':'Не вдалося завантажити трейлер.'});
    }
  }
  if (req.method !== 'PUT') return sendJson(res, 405, { message: 'Метод не підтримується.' });
  let payload;
  try { payload = await readJson(req); }
  catch { return sendJson(res, 400, { message: 'Надішліть коректне JSON-посилання на трейлер.' }); }
  try {
    const rawUrl = typeof payload.trailerUrl === 'string' ? payload.trailerUrl.trim() : '';
    let parsedUrl; let savedUrl = '';
    try { parsedUrl = new URL(rawUrl); } catch {}
    if (parsedUrl && rawUrl.length <= 2048 && parsedUrl.protocol === 'https:' && !parsedUrl.username && !parsedUrl.password && /\.(mp4|webm)$/i.test(parsedUrl.pathname)) savedUrl = parsedUrl.href;
    else if (parsedUrl && rawUrl.length <= 2048 && parsedUrl.protocol === 'https:' && !parsedUrl.username && !parsedUrl.password) {
      const host = parsedUrl.hostname.toLowerCase();
      let videoId = '';
      if (host === 'youtu.be') videoId = parsedUrl.pathname.split('/').filter(Boolean)[0] || '';
      else if (['youtube.com','www.youtube.com','m.youtube.com'].includes(host)) {
        if (parsedUrl.pathname === '/watch') videoId = parsedUrl.searchParams.get('v') || '';
        else if (/^\/(shorts|embed|live)\/[\w-]{11}\/?$/.test(parsedUrl.pathname)) videoId = parsedUrl.pathname.split('/')[2];
      }
      if (/^[\w-]{11}$/.test(videoId)) savedUrl = `https://www.youtube.com/embed/${videoId}?controls=1&playsinline=1`;
    }
    if (!savedUrl) return sendJson(res, 400, { message: 'Вставте HTTPS-посилання на YouTube або пряме посилання на MP4/WebM.' });
    const overrides = getCatalogOverrides();
    const previous = Object.hasOwn(overrides, id) ? overrides[id] : item.trailerUrl;
    overrides[id] = savedUrl;
    saveJsonAtomically(catalogOverridesFile, overrides);
    if(previous!==savedUrl)removeStoredTrailer(previous);
    if (!previous) {
      try { notifyTrailerFollowers(item, account.id); }
      catch (error) { console.error('Trailer notification creation failed:', error.message); }
    }
    return sendJson(res, 200, { trailerUrl: savedUrl, message: 'Трейлер збережено.' });
  } catch { return sendJson(res, 500, { message: 'Не вдалося зберегти трейлер.' }); }
}

async function handleAdmin(req, res, pathname) {
  const account = requireRole(req, res, ['admin'], 'Ця дія доступна лише адміністратору.');
  if (!account) return;
  if (pathname === '/api/admin/announcements') {
    if (req.method !== 'POST') return sendJson(res, 405, { message: 'Метод не підтримується.' });
    let payload;
    try { payload = await readJson(req); }
    catch { return sendJson(res, 400, { message: 'Некоректна форма.' }); }
    if (!requireRole(req, res, ['admin'], 'Ця дія доступна лише адміністратору.')) return;
    const { requestId } = payload;
    const fields = [['subject', 100], ['subjectEn', 100], ['message', 600], ['messageEn', 600]];
    if (typeof requestId !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(requestId) ||
        fields.some(([key, max]) => typeof payload[key] !== 'string' || !payload[key].trim() || payload[key].trim().length > max)) {
      return sendJson(res, 400, { message: 'Заповніть заголовок і текст обома мовами. Заголовок — до 100 символів, текст — до 600.' });
    }
    const details = Object.fromEntries(fields.map(([key]) => [key, payload[key].trim()]));
    const eventKey = `site-update:${requestId}`;
    const existing = getNotifications().filter(entry => entry.eventKey === eventKey);
    if (existing.length) {
      if (fields.some(([key]) => existing[0][key] !== details[key])) {
        return sendJson(res, 409, { message: 'Це оголошення вже опубліковано з іншим текстом.' });
      }
      return sendJson(res, 200, { recipientCount: existing.length });
    }
    const recipientCount = addNotifications(getUsers().map(user => user.id), { ...details, eventKey, kind: 'site-update' });
    return sendJson(res, 201, { recipientCount });
  }
  if (req.method === 'GET' && pathname === '/api/admin/users') {
    return sendJson(res, 200, { users: getUsers().map(publicUser).sort((a, b) => a.name.localeCompare(b.name, 'uk')) });
  }
  const match = pathname.match(/^\/api\/admin\/users\/([a-f0-9-]{36})\/role$/i);
  if (!match || req.method !== 'PATCH') return sendJson(res, 404, { message: 'Маршрут не знайдено.' });
  let payload;
  try { payload = await readJson(req); }
  catch { return sendJson(res, 400, { message: 'Надішліть коректні дані ролі.' }); }
  if (!['user', 'producer'].includes(payload.role)) return sendJson(res, 400, { message: 'Можна призначити лише роль користувача або продюсера.' });
  try {
    const users = getUsers();
    const user = users.find(entry => entry.id === match[1]);
    if (!user) return sendJson(res, 404, { message: 'Акаунт не знайдено.' });
    if (roleOf(user) === 'admin') return sendJson(res, 409, { message: 'Роль адміністратора керується налаштуванням ADMIN_EMAIL.' });
    user.role = payload.role;
    saveUsers(users);
    return sendJson(res, 200, { user: publicUser(user), message: 'Роль оновлено.' });
  } catch { return sendJson(res, 500, { message: 'Не вдалося оновити роль.' }); }
}

function refreshSessionUser(req, user) {
  const token = parseCookies(req).cinemaSession;
  const session = sessions.get(token);
  if (session) session.user = publicUser(user);
}

async function handleApi(req, res, pathname) {
  if (req.method === 'POST' && pathname === '/api/auth/password-reset/request') {
    if (!mailConfigured()) return sendJson(res, 503, { message: 'Скидання пароля ще не налаштовано: адміністратору потрібно під’єднати пошту.' });
    let payload;
    try { payload = await readJson(req); } catch { return sendJson(res, 400, { message: 'Некоректний запит.' }); }
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return sendJson(res, 400, { message: 'Вкажіть коректну адресу електронної пошти.' });
    const ip = req.socket.remoteAddress || 'unknown';
    if (!consumeAuthLimit(`reset:${ip}`, 10) || !consumeAuthLimit(`reset-email:${email}`, 3)) return sendJson(res, 429, { message: 'Забагато запитів. Спробуйте пізніше.' });
    const user = getUsers().find(item => item.email === email);
    if (user) {
      try {
        const raw = issueAuthToken({ purpose: 'password-reset', userId: user.id });
        const link = `${appOrigin(req)}/reset-password.html?token=${raw}`;
        await sendMail(email, 'Скидання пароля CinemaRate', `<p>Щоб створити новий пароль, перейдіть за посиланням (діє 30 хвилин):</p><p><a href="${link}">Скинути пароль</a></p><p>Якщо ви не надсилали запит, проігноруйте цей лист.</p>`);
      } catch (error) { console.error('Password reset email delivery failed:', error.message); return sendJson(res, 503, { message: 'Не вдалося надіслати лист. Перевірте налаштування пошти й спробуйте пізніше.' }); }
    }
    return sendJson(res, 200, { message: 'Якщо акаунт із цією поштою існує, ми надіслали інструкцію для скидання пароля.' });
  }
  if (req.method === 'POST' && pathname === '/api/auth/password-reset/complete') {
    let payload;
    try { payload = await readJson(req); } catch { return sendJson(res, 400, { message: 'Некоректний запит.' }); }
    const password = typeof payload.password === 'string' ? payload.password : '';
    if (password.length < 8 || password.length > 20) return sendJson(res, 400, { message: 'Пароль має містити від 8 до 20 символів.' });
    const record = takeAuthToken(payload.token, 'password-reset');
    if (!record) return sendJson(res, 400, { message: 'Посилання недійсне або вже застаріло. Запросіть нове.' });
    const users = getUsers(); const user = users.find(item => item.id === record.userId);
    if (!user) return sendJson(res, 400, { message: 'Акаунт не знайдено. Спробуйте ще раз.' });
    user.passwordHash = hashPassword(password); saveUsers(users); invalidateSessions(user.id);
    return sendJson(res, 200, { message: 'Пароль змінено. Тепер увійдіть із новим паролем.' });
  }
  if (req.method === 'POST' && pathname === '/api/auth/email-change/request') {
    const account = currentUser(req);
    if (!account) return sendJson(res, 401, { message: 'Увійдіть в акаунт.' });
    if (!mailConfigured()) return sendJson(res, 503, { message: 'Зміну пошти ще не налаштовано: адміністратору потрібно під’єднати пошту.' });
    let payload;
    try { payload = await readJson(req); } catch { return sendJson(res, 400, { message: 'Некоректний запит.' }); }
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const password = typeof payload.password === 'string' ? payload.password : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return sendJson(res, 400, { message: 'Вкажіть коректну нову адресу електронної пошти.' });
    if (password.length < 8 || password.length > 128) return sendJson(res, 400, { message: 'Введіть поточний пароль (8–128 символів).' });
    const users = getUsers(); const user = users.find(item => item.id === account.id);
    const ip = req.socket.remoteAddress || 'unknown';
    if (!consumeAuthLimit(`email-change:${ip}`, 5)) return sendJson(res, 429, { message: 'Забагато запитів. Спробуйте пізніше.' });
    if (!user || !passwordMatches(password, user.passwordHash)) return sendJson(res, 401, { message: 'Поточний пароль неправильний.' });
    if (email === user.email) return sendJson(res, 400, { message: 'Це вже адреса вашого акаунта.' });
    if (users.some(item => item.email === email)) return sendJson(res, 409, { message: 'Ця адреса вже використовується.' });
    try {
      const raw = issueAuthToken({ purpose: 'email-change', userId: user.id, newEmail: email, oldEmail: user.email });
      const link = `${appOrigin(req)}/confirm-email.html?token=${raw}`;
      await sendMail(email, 'Підтвердьте нову пошту CinemaRate', `<p>Підтвердьте нову адресу електронної пошти для CinemaRate:</p><p><a href="${link}">Підтвердити пошту</a></p><p>Посилання діє 30 хвилин.</p>`);
    } catch (error) { console.error('Email change message delivery failed:', error.message); return sendJson(res, 503, { message: 'Не вдалося надіслати лист. Перевірте налаштування пошти й спробуйте пізніше.' }); }
    try { await sendMail(user.email, 'Запит на зміну пошти CinemaRate', '<p>Для вашого акаунта запросили зміну адреси електронної пошти. Якщо це були не ви, змініть пароль і зверніться до адміністратора.</p>'); }
    catch (error) { console.error('Old email notification failed:', error.message); }
    return sendJson(res, 200, { message: 'Надіслали лист із посиланням для підтвердження на нову адресу.' });
  }
  if (req.method === 'POST' && pathname === '/api/auth/email-change/confirm') {
    let payload;
    try { payload = await readJson(req); } catch { return sendJson(res, 400, { message: 'Некоректний запит.' }); }
    const record = takeAuthToken(payload.token, 'email-change');
    if (!record) return sendJson(res, 400, { message: 'Посилання недійсне або вже застаріло. Запросіть нове.' });
    const users = getUsers(); const user = users.find(item => item.id === record.userId);
    if (!user) return sendJson(res, 400, { message: 'Акаунт не знайдено.' });
    if (users.some(item => item.id !== user.id && item.email === record.newEmail)) return sendJson(res, 409, { message: 'Ця адреса вже використовується. Запросіть підтвердження іншої пошти.' });
    user.email = record.newEmail; saveUsers(users); invalidateSessions(user.id); clearSession(req, res);
    try { await sendMail(record.oldEmail, 'Пошту CinemaRate змінено', '<p>Адресу електронної пошти вашого акаунта CinemaRate змінено. Якщо це були не ви, зверніться до адміністратора.</p>'); } catch (error) { console.error('Old address notification failed:', error.message); }
    return sendJson(res, 200, { message: 'Пошту підтверджено й оновлено. Увійдіть із новою адресою.' });
  }
  if (req.method === 'PATCH' && pathname === '/api/auth/password') {
    const account = currentUser(req);
    if (!account) return sendJson(res, 401, { message: 'Увійдіть в акаунт.' });
    let payload;
    try { payload = await readJson(req); } catch { return sendJson(res, 400, { message: 'Некоректний запит.' }); }
    const currentPassword = typeof payload.currentPassword === 'string' ? payload.currentPassword : '';
    const password = typeof payload.password === 'string' ? payload.password : '';
    if (currentPassword.length < 8 || currentPassword.length > 128) return sendJson(res, 400, { message: 'Поточний пароль має містити від 8 до 128 символів.' });
    if (password.length < 8 || password.length > 20) return sendJson(res, 400, { message: 'Новий пароль має містити від 8 до 20 символів.' });
    const users = getUsers(); const user = users.find(item => item.id === account.id);
    if (!consumeAuthLimit(`password-change:${account.id}`, 8)) return sendJson(res, 429, { message: 'Забагато спроб. Спробуйте пізніше.' });
    if (!user || !passwordMatches(currentPassword, user.passwordHash)) return sendJson(res, 401, { message: 'Поточний пароль неправильний.' });
    user.passwordHash = hashPassword(password); saveUsers(users); invalidateSessions(user.id); clearSession(req, res);
    return sendJson(res, 200, { message: 'Пароль змінено. Увійдіть із новим паролем.' });
  }
  if (pathname === '/api/auth/avatar') {
    const account = currentUser(req);
    if (!account) return sendJson(res, 401, { message: 'Увійдіть, щоб змінити аватар.' });
    if (!['PUT', 'DELETE'].includes(req.method)) return sendJson(res, 405, { message: 'Метод не підтримується.' });
    try {
      const buffer = req.method === 'PUT' ? await avatarStorage.readImage(req) : null;
      // Load fresh data after upload/decode to preserve simultaneous profile changes.
      const active = currentUser(req);
      if (!active || active.id !== account.id) return sendJson(res, 401, { message: 'Сесія завершилася. Увійдіть знову.' });
      const users = getUsers(); const user = users.find(item => item.id === account.id);
      if (req.method === 'PUT') avatarStorage.saveAvatar(dataDir, user, buffer, saveUsers, users);
      else { const previous = user.avatar; delete user.avatar; saveUsers(users); avatarStorage.removeFile(path.join(dataDir, 'avatars'), previous); }
      return sendJson(res, 200, { user: publicUser(user), message: buffer ? 'Аватар збережено.' : 'Аватар видалено.' });
    } catch (error) { return sendJson(res, error.status || 500, { message: error.status ? error.message : 'Не вдалося зберегти аватар. Спробуйте ще раз.' }); }
  }
  if (req.method === 'GET' && pathname === '/api/auth/me') return sendJson(res, 200, { user: currentUser(req) });
  if (req.method === 'POST' && pathname === '/api/auth/logout') {
    clearSession(req, res);
    return sendJson(res, 200, { message: 'Ви вийшли з акаунта.' });
  }
  if (req.method === 'PATCH' && pathname === '/api/auth/profile') {
    const sessionUser = currentUser(req);
    if (!sessionUser) return sendJson(res, 401, { message: 'Увійдіть в акаунт, щоб редагувати профіль.' });
    try {
      const payload = await readJson(req);
      const nickname = String(payload.nickname ?? payload.name ?? '').trim().replace(/\s+/g, ' ');
      const fullName = typeof payload.fullName === 'string' ? payload.fullName.trim().replace(/\s+/g, ' ') : '';
      const { bio = '' } = payload;
      if (nickname.length < 2 || nickname.length > 40) return sendJson(res, 400, { message: 'Нікнейм має містити від 2 до 40 символів.' });
      if (fullName.length > 100) return sendJson(res, 400, { message: 'ПІБ має містити не більше 100 символів.' });
      if (typeof bio !== 'string' || bio.trim().length > 300) return sendJson(res, 400, { message: 'Опис має містити не більше 300 символів.' });
      const users = getUsers();
      const user = users.find(item => item.id === sessionUser.id);
      if (!user) return sendJson(res, 401, { message: 'Сесію не знайдено. Увійдіть ще раз.' });
      user.name = nickname;
      user.nickname = nickname;
      user.fullName = fullName;
      user.bio = bio.trim();
      saveUsers(users);
      refreshSessionUser(req, user);
      return sendJson(res, 200, { user: publicUser(user), message: 'Профіль оновлено.' });
    } catch (error) {
      return sendJson(res, 400, { message: error.message || 'Не вдалося оновити профіль.' });
    }
  }
  if (req.method === 'PATCH' && pathname === '/api/auth/settings') {
    const account = currentUser(req);
    if (!account) return sendJson(res, 401, { message: 'Увійдіть, щоб зберегти налаштування.' });
    let settings;
    try { settings = await readJson(req); }
    catch { return sendJson(res, 400, { message: 'Надішліть коректні налаштування.' }); }
    if (typeof settings.showRatings !== 'boolean' || typeof settings.reducedMotion !== 'boolean') return sendJson(res, 400, { message: 'Некоректні налаштування.' });
    try {
      const users = getUsers();
      const user = users.find(item => item.id === account.id);
      user.settings = { showRatings: settings.showRatings, reducedMotion: settings.reducedMotion };
      saveUsers(users);
      return sendJson(res, 200, { user: publicUser(user), message: 'Налаштування збережено.' });
    } catch { return sendJson(res, 500, { message: 'Не вдалося зберегти налаштування. Спробуйте ще раз.' }); }
  }
  if (req.method !== 'POST' || !['/api/auth/register', '/api/auth/login'].includes(pathname)) return sendJson(res, 404, { message: 'Маршрут не знайдено.' });

  try {
    const payload = await readJson(req);
    const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const password = typeof payload.password === 'string' ? payload.password : '';
    const users = getUsers();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(res, 400, { message: 'Вкажіть коректну адресу електронної пошти.' });
    const limit = pathname === '/api/auth/register' ? 20 : 128;
    if (password.length < 8 || password.length > limit) return sendJson(res, 400, { message: `Пароль має містити від 8 до ${limit} символів.` });

    if (pathname === '/api/auth/register') {
      const name = String(payload.name || '').trim().replace(/\s+/g, ' ');
      if (name.length < 2 || name.length > 40) return sendJson(res, 400, { message: 'Нікнейм має містити від 2 до 40 символів.' });
      if (users.some(user => user.email === email)) return sendJson(res, 409, { message: 'Цей email уже зареєстрований. Спробуйте увійти.' });
      const user = { id: crypto.randomUUID(), name, nickname: name, fullName: '', email, passwordHash: hashPassword(password), role: 'user', createdAt: new Date().toISOString() };
      users.push(user);
      saveUsers(users);
      const safeUser = publicUser(user);
      createSession(req, res, safeUser);
      return sendJson(res, 201, { user: safeUser, message: 'Акаунт успішно створено.' });
    }

    const user = users.find(item => item.email === email);
    if (!user || !passwordMatches(password, user.passwordHash)) return sendJson(res, 401, { message: 'Неправильний email або пароль.' });
    const safeUser = publicUser(user);
    createSession(req, res, safeUser);
    return sendJson(res, 200, { user: safeUser, message: `Раді знову бачити, ${safeUser.name}!` });
  } catch (error) {
    return sendJson(res, 400, { message: error.message || 'Не вдалося обробити запит.' });
  }
}

const server = http.createServer(async (req, res) => {
  try {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === '/api/support' || url.pathname.startsWith('/api/support/')) {
    return await handleSupport(req, res, url.pathname);
  }
  if (req.method === 'GET' && url.pathname === '/catalog-data.js') {
    const payload = JSON.stringify(getPublicCatalog()).replace(/</g, '\\u003c');
    res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    return res.end(`globalThis.CinemaCatalog=${payload};`);
  }
  if (req.method === 'GET' && url.pathname === '/release-data.js') {
    const payload = JSON.stringify(getPublicReleases()).replace(/</g, '\\u003c');
    res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    return res.end(`globalThis.CinemaReleases=${payload};`);
  }
  if (url.pathname.startsWith('/api/manage/')) return await handleContentManagement(req,res,url.pathname);
  const trailerRoute = url.pathname.match(/^\/api\/titles\/([a-z0-9-]+)\/trailer$/i);
  if (trailerRoute) return await handleTrailer(req, res, trailerRoute[1]);
  const storedTrailer=url.pathname.match(/^\/api\/trailers\/([a-f0-9-]{36}\.(?:mp4|webm))$/i);
  if(storedTrailer){
    if(!['GET','HEAD'].includes(req.method))return sendJson(res,405,{message:'Метод не підтримується.'});
    const file=path.join(videosDir,storedTrailer[1]); if(!fs.existsSync(file))return sendJson(res,404,{message:'Відео не знайдено.'});
    const stat=fs.statSync(file);const type=file.endsWith('.webm')?'video/webm':'video/mp4';const range=req.headers.range;
    if(range){const match=range.match(/^bytes=(\d*)-(\d*)$/);if(!match)return res.writeHead(416,{'Content-Range':`bytes */${stat.size}`}).end();let start=match[1]?Number(match[1]):Math.max(0,stat.size-Number(match[2]));let end=match[2]?Number(match[2]):stat.size-1;if(start>end||end>=stat.size)return res.writeHead(416,{'Content-Range':`bytes */${stat.size}`}).end();res.writeHead(206,{'Content-Type':type,'Content-Length':end-start+1,'Content-Range':`bytes ${start}-${end}/${stat.size}`,'Accept-Ranges':'bytes','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'});return req.method==='HEAD'?res.end():fs.createReadStream(file,{start,end}).pipe(res);}
    res.writeHead(200,{'Content-Type':type,'Content-Length':stat.size,'Accept-Ranges':'bytes','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'});return req.method==='HEAD'?res.end():fs.createReadStream(file).pipe(res);
  }
  const storedCover = url.pathname.match(/^\/api\/title-covers\/([a-f0-9-]{36}\.webp)$/i);
  if (storedCover) {
    if (!['GET','HEAD'].includes(req.method)) return sendJson(res,405,{message:'Метод не підтримується.'});
    const file = path.join(dataDir,'title-covers',storedCover[1]);
    if (!fs.existsSync(file)) return sendJson(res,404,{message:'Обкладинку не знайдено.'});
    const stat = fs.statSync(file);
    res.writeHead(200,{'Content-Type':'image/webp','Content-Length':stat.size,'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'});
    return req.method === 'HEAD' ? res.end() : fs.createReadStream(file).pipe(res);
  }
  const storedStill = url.pathname.match(/^\/api\/title-stills\/([a-f0-9-]{36}\.webp)$/i);
  if (storedStill) {
    if (!['GET','HEAD'].includes(req.method)) return sendJson(res, 405, { message: 'Метод не підтримується.' });
    const file = path.join(dataDir,'title-stills',storedStill[1]);
    if (!fs.existsSync(file)) return sendJson(res,404,{message:'Фото не знайдено.'});
    const stat=fs.statSync(file);
    res.writeHead(200,{'Content-Type':'image/webp','Content-Length':stat.size,'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'});
    return req.method==='HEAD'?res.end():fs.createReadStream(file).pipe(res);
  }
  if (url.pathname === '/api/notifications' || url.pathname === '/api/notifications/read-all' || url.pathname === '/api/notifications/subscriptions' || /^\/api\/notifications\/subscriptions\/[a-z0-9-]{1,80}$/i.test(url.pathname) || /^\/api\/notifications\/[a-f0-9-]{36}\/read$/i.test(url.pathname)) return await handleNotifications(req, res, url.pathname);
  if (url.pathname === '/api/watchlist' || /^\/api\/watchlist\/[a-z0-9-]{1,80}$/i.test(url.pathname)) return await handleWatchlist(req, res, url.pathname);
  if (url.pathname === '/api/admin/announcements' || url.pathname === '/api/admin/users' || /^\/api\/admin\/users\/[a-f0-9-]{36}\/role$/i.test(url.pathname)) return await handleAdmin(req, res, url.pathname);
  if (url.pathname === '/api/title-ratings') return await handleTitleRatings(req, res);
  const publicTitleReviews = url.pathname.match(/^\/api\/titles\/([a-z0-9-]{1,80})\/reviews$/i);
  if (publicTitleReviews) return await handlePublicTitleReviews(req, res, publicTitleReviews[1]);
  const avatarRoute = url.pathname.match(/^\/api\/avatars\/([a-f0-9-]{36})\/([a-f0-9-]{36}\.webp)$/i);
  if (avatarRoute) {
    const account = currentUser(req);
    if (!account) return sendJson(res, 401, { message: 'Потрібен вхід.' });
    if (account.id !== avatarRoute[1]) return sendJson(res, 403, { message: 'Доступ до чужого аватара заборонено.' });
    if (!['GET', 'HEAD'].includes(req.method)) return sendJson(res, 405, { message: 'Метод не підтримується.' });
    const user = getUsers().find(item => item.id === account.id);
    if (user.avatar !== avatarRoute[2]) return sendJson(res, 404, { message: 'Аватар відсутній або замінений.' });
    try {
      const image = fs.readFileSync(path.join(dataDir, 'avatars', user.avatar));
      res.writeHead(200, { 'Content-Type': 'image/webp', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      return res.end(req.method === 'HEAD' ? undefined : image);
    } catch { return sendJson(res, 404, { message: 'Файл аватара недоступний.' }); }
  }
  const reviewItem = url.pathname.match(/^\/api\/reviews\/([a-f0-9-]{36})$/i);
  if (reviewItem) return await handleReviewItem(req, res, reviewItem[1]);
  if (url.pathname === '/api/reviews') return await handleReviews(req, res);
  if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url.pathname);
  const requestedPath = url.pathname === '/' ? '/index.html' : url.pathname;
  const safePath = path.normalize(decodeURIComponent(requestedPath)).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(publicDir, safePath);
  if (!filePath.startsWith(publicDir + path.sep)) return res.writeHead(403).end('Forbidden');
  if (['profile.html', 'review.html', 'admin.html', 'watchlist.html'].some(file => filePath === path.join(publicDir, file))) {
    res.setHeader('Cache-Control', 'no-store');
    const account = currentUser(req);
    if (!account) {
      const next = filePath.endsWith('review.html') ? 'review' : filePath.endsWith('admin.html') ? 'admin' : filePath.endsWith('watchlist.html') ? 'watchlist' : 'profile';
      const query = new URLSearchParams({ auth: 'login', next });
      if (/^[a-f0-9-]{36}$/i.test(url.searchParams.get('edit') || '')) query.set('edit', url.searchParams.get('edit'));
      if (getPublicCatalog().some(item => item.id === url.searchParams.get('item'))) query.set('item', url.searchParams.get('item'));
      return res.writeHead(302, { Location: '/?' + query }).end();
    }
    if (filePath === path.join(publicDir, 'admin.html') && !['admin','producer'].includes(account.role)) {
      res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
      return res.end('<!doctype html><html lang="uk"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Немає доступу — CinemaRate</title><body style="margin:0;padding:12vh 8vw;background:#101012;color:#f5f2ed;font:16px Arial,sans-serif"><p style="color:#d8ff54;letter-spacing:.12em">CINEMARATE</p><h1>Недостатньо прав</h1><p>Керувати ролями може лише адміністратор.</p><a style="color:#d8ff54" href="/profile.html">Повернутися до профілю →</a></body></html>');
    }
  }
  fs.readFile(filePath, (error, data) => {
    if (error) return res.writeHead(error.code === 'ENOENT' ? 404 : 500, { 'Content-Type': 'text/plain; charset=utf-8' }).end(error.code === 'ENOENT' ? 'Сторінку не знайдено' : 'Помилка сервера');
    res.writeHead(200, { 'Content-Type': mimeTypes[path.extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  });
  } catch {
    sendJson(res, 500, { message: 'Сервер не зміг обробити запит. Спробуйте ще раз.' });
  }
});

module.exports = server;

if (require.main === module) server.listen(port, () => {
  const checkReleases = () => {
    try { deliverDueReleaseReminders(); }
    catch (error) { console.error('Could not deliver release reminders:', error.message); }
  };
  checkReleases();
  setInterval(checkReleases, 60_000).unref();
  console.log(`CinemaRate is running at http://localhost:${port}`);
});
