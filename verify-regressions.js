// Run with node --test verify-regressions.js. Uses a disposable local catalog.
const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const search = require('./public/catalog-search');

test('catalog searches both descriptions and sorts by the visible title', () => {
  const items = [
    { id: 'a', title: 'Alpha', ukTitle: 'Яблуко', descriptionEn: 'A summer holiday' },
    { id: 'b', title: 'Beta', ukTitle: 'Абетка', description: 'Зимові канікули' }
  ];
  const ids = (state, locale) => search.select(items, state, locale).map(item => item.id);
  assert.deepEqual(ids({sort:'name-asc'}, 'uk'), ['b', 'a']);
  assert.deepEqual(ids({sort:'name-asc'}, 'en'), ['a', 'b']);
  assert.deepEqual(ids({sort:'name-desc'}, 'en'), ['b', 'a']);
  assert.deepEqual(ids({q:'SUMMER'}, 'en'), ['a']);
  assert.deepEqual(ids({q:'зимові'}, 'uk'), ['b']);
});

test('reviews, ratings and notifications stay linked to the correct accounts and titles', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cinemarate-test-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  Object.assign(process.env, {
    DATA_DIR:dir, ADMIN_EMAIL:'owner@example.test', MONO_TOKEN:'', RESEND_API_KEY:'', MAIL_FROM:''
  });
  const server = require('./server');
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port;
  function client() {
    let cookie = '';
    return async (route, method = 'GET', data, expected = 200) => {
      const res = await fetch(url + '/api/' + route, {
        method, headers:{cookie, 'Content-Type':'application/json'}, body:JSON.stringify(data)
      });
      const body = await res.json();
      assert.equal(res.status, expected, method + ' ' + route + ': ' + body.message);
      if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
      return body;
    };
  }
  const admin = client(), member = client();
  const register = (request, email) => request('auth/register', 'POST',
    {email, name:'Test Viewer', password:randomUUID().slice(0,12) + 'Ab1'}, 201);
  const {user} = await register(admin, 'owner@example.test');
  const {user: viewer} = await register(member, 'viewer@example.test');
  const movie = (await admin('manage/titles')).titles.find(item => item.id === 'dune-2');
  const route = 'manage/titles/' + movie.id;
  await member(route, 'PATCH', movie, 403);
  const legacy = {
    id:randomUUID(), userId:user.id, type:movie.type, title:movie.ukTitle, score:7,
    text:'A review from before the title ID migration.', createdAt:'2025-01-01T00:00:00Z'
  };
  fs.writeFileSync(path.join(dir,'reviews.json'), JSON.stringify([legacy]));
  const entry = {
    requestId:randomUUID(), titleId:movie.id, title:movie.title, type:movie.type,
    text:'A new review from another viewer.', score:9, watchedOn:'', spoilers:false
  };
  await member('reviews', 'POST', entry, 201);
  await member('reviews', 'POST', entry);
  await member('reviews', 'POST', {...entry, titleId:'invalid'}, 400);
  const updated = {...movie, title:'New movie name', ukTitle:'Нова назва'};
  await admin(route, 'PATCH', updated);
  const result = await member('titles/dune-2/reviews');
  assert.equal(result.reviews.length, 2);
  assert.equal(result.ratingCount, 2);
  assert.equal(result.averageScore, 8);
  assert.equal((await admin('reviews')).reviews[0].titleId, movie.id);
  assert.equal((await member('reviews')).reviews[0].title, updated.title);
  assert.equal((await admin('title-ratings')).ratings[movie.id].averageScore, 8);
  const notice = { requestId:randomUUID(), subject:'Новини', subjectEn:'News', message:'Оновлення', messageEn:'Update' };
  await admin('admin/announcements', 'POST', notice, 201);
  await admin('admin/announcements', 'POST', notice);
  assert.equal((await member('notifications')).unreadCount, 1);
  await member('notifications/read-all', 'POST');
  assert.equal((await member('notifications')).unreadCount, 0);
  assert.equal((await admin('notifications')).unreadCount, 1);

  // Simulate a title saved before its premiere. Polling and a separate reminder
  // for the same event must not create another notification.
  const { item } = await admin('manage/titles', 'POST', {
    ...movie, title:'A test premiere', ukTitle:'Тестова прем’єра', year:new Date().getFullYear()
  }, 201);
  const rating = { ...entry, titleId:item.id, title:item.title, requestId:randomUUID() };
  await member('reviews', 'POST', rating, 403);
  const { event } = await admin('manage/releases', 'POST', {
    titleId:item.id, date:new Date(Date.now() - 86400000).toISOString().slice(0,10),
    market:'UA', platform:'Кіно', platformEn:'Cinema', sourceUrl:'https://example.test/',
    eventLabel:'Прем’єра у кіно', eventLabelEn:'Theatrical release'
  }, 201);
  await member('watchlist', 'POST', {titleId:item.id});
  const listFile = path.join(dir, 'watchlists.json');
  const lists = JSON.parse(fs.readFileSync(listFile, 'utf8'));
  lists[viewer.id][0].addedAt = new Date(Date.now() - 3 * 86400000).toISOString();
  fs.writeFileSync(listFile, JSON.stringify(lists));
  const releases = async request => (await request('notifications')).notifications
    .filter(entry => entry.kind === 'release' && entry.titleId === item.id);
  assert.equal((await releases(member)).length, 1);
  await member('notifications/subscriptions/' + event.id, 'PUT');
  assert.equal((await releases(member)).length, 1);
  assert.equal((await releases(admin)).length, 0);
  await member('reviews', 'POST', rating, 201);
});
