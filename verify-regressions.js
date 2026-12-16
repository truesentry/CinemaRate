// Run with node --test verify-regressions.js. Uses a disposable local catalog.
const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const search = require('./public/catalog-search');
const forms = require('./public/form-validation');
const reviews = require('./public/review-validation');

test('account inputs reject malformed addresses and blank or repeated passwords', () => {
  assert.equal(forms.cleanName('   Ліна    К.  '), 'Ліна К.');
  assert.equal(forms.validEmail('first.last+cinema@example.test'), true);
  for (const email of ['bad..alias@test.org','a@a..org','a@-host.net','a@host-.net','a @b.org','a@b','a@b.org.',null])
    assert.equal(forms.validEmail(email), false);
  for (const password of ['a'.repeat(7),'a'.repeat(21),' '.repeat(10),null]) assert.ok(forms.passwordError(password));
  for (const n of [8,20]) assert.equal(forms.passwordError('a'.repeat(n)), '');
  assert.ok(forms.passwordError('Example1', 'Example1'));
});

test('trailer input accepts supported video links and rejects incomplete ones', () => {
  const expected = 'https://www.youtube.com/embed/abcdefghijk?controls=1&playsinline=1';
  for (const url of [expected,'https://youtu.be/abcdefghijk?t=2','https://youtube.com/watch?v=abcdefghijk',
    'https://m.youtube.com/shorts/abcdefghijk','https://www.youtube-nocookie.com/embed/abcdefghijk'])
    assert.equal(forms.normalizeTrailer(url), expected);
  for (const url of ['https://cdn.example.test/clip.mp4?t=2','https://cdn.example.test/movie.webm'])
    assert.equal(forms.normalizeTrailer(url),url);
  for (const url of ['https://youtu.be/abc','https://youtu.be/abcdefghijk/other','http://example.org/test.mp4',
    'https://example.test/watch?v=abcdefghijk','https://','https:///test.mp4',''])
    assert.equal(forms.normalizeTrailer(url),'');
});

test('premieres require one real date or month and a complete source', () => {
  const data = {titleId:'dune-2',date:'2028-02-29',market:'UA',platform:'Кіно',platformEn:'Cinema',
    eventLabel:'Прем’єра', eventLabelEn:'Premiere',sourceUrl:'https://example.test/'};
  assert.deepEqual(forms.validateRelease(data).errors, {});
  for (const date of ['2027-02-29','2027-04-31','2027-13-01','']) assert.ok(forms.validateRelease({...data,date}).errors.date);
  assert.ok(forms.validateRelease({...data,month:'2028-02'}).errors.date);
  assert.ok(forms.validateRelease({...data,date:'',month:'2028-13'}).errors.month);
  assert.deepEqual(forms.validateRelease({...data,date:'',month:'2028-12'}).errors, {});
  for (const sourceUrl of ['https://','http:///example.test','https://user@example.test','/test',' '])
    assert.ok(forms.validateRelease({...data,sourceUrl}).errors.sourceUrl);
});

test('rating only, review length, season and viewing dates respect boundaries', () => {
  const data = {title:'Series',type:'series',score:1,season:1,text:'',watchedOn:'',spoilers:false};
  assert.deepEqual(reviews.validate(data).errors, {});
  assert.deepEqual(reviews.validate({...data,score:10,season:100,text:'я'.repeat(2000),watchedOn:reviews.today()}).errors,{});
  for (const [key, values] of Object.entries({
    score:[0,11,2.5,'3'],season:[0,101,1.5],watchedOn:['1899-12-31','2024-02-31','2999-12-31'],
    text:[{},'a'.repeat(19),'a'.repeat(2001)],spoilers:['yes']
  })) for (const value of values) assert.ok(reviews.validate({...data,[key]:value}).errors[key]);
});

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
  const signup = {name:'Viewer',email:'test@example.test',password:'Example1'};
  for (const bad of [{name:'    '},{email:'a..b@example.test'},{password:'        '}])
    await client()('auth/register','POST',{...signup,...bad},400);
  const register = (request, email) => request('auth/register', 'POST',
    {email, name:'Test Viewer', password:randomUUID().slice(0,12) + 'Ab1'}, 201);
  const {user} = await register(admin, 'owner@example.test');
  const {user: viewer} = await register(member, 'viewer@example.test');
  const movie = (await admin('manage/titles')).titles.find(item => item.id === 'dune-2');
  const route = 'manage/titles/' + movie.id;
  await member(route, 'PATCH', movie, 403);
  await member('auth/profile','PATCH',{nickname:{},bio:''},400);
  await member('auth/profile','PATCH',{nickname:'Editor',fullName:[]},400);
  await member('auth/settings','PATCH',{showRatings:'yes',reducedMotion:false},400);
  for (const bad of [{source:'https://'},{year:'2e3'},{credits:[false]},{ukTitle:'   '}])
    await admin(route,'PATCH',{...movie,...bad},400);
  const badRelease = await admin('manage/releases','POST',{titleId:movie.id,date:'2027-02-29'},400);
  assert.ok(badRelease.errors.date);
  assert.ok(badRelease.errors.platform);
  const legacy = {
    id:randomUUID(), userId:user.id, type:movie.type, title:movie.ukTitle, score:7,
    text:'A review from before the title ID migration.', createdAt:'2025-01-01T00:00:00Z'
  };
  fs.writeFileSync(path.join(dir,'reviews.json'), JSON.stringify([legacy]));
  const entry = {
    requestId:randomUUID(), titleId:movie.id, title:movie.title, type:movie.type,
    text:'A new review from another viewer.', score:9, watchedOn:'', spoilers:false
  };
  for (const bad of [{score:11},{text:[]},{season:1},{watchedOn:'2025-02-29'}])
    await member('reviews','POST',{...entry,...bad},400);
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

  await t.test('account changes expire old links and sessions, invalid inputs allow retry', async t => {
    // Only the disposable server can receive requests. Capture mail in memory.
    const send = global.fetch;
    const tokens = [];
    process.env.RESEND_API_KEY = 'local-test';
    process.env.MAIL_FROM = 'noreply@example.test';
    t.after(() => { process.env.RESEND_API_KEY = ''; process.env.MAIL_FROM = ''; });
    t.mock.method(global, 'fetch', async (endpoint, init) => {
      if (endpoint.startsWith(url + '/')) return send(endpoint, init);
      assert.equal(endpoint, 'https://api.resend.com/emails');
      const match = JSON.parse(init.body).html.match(/token=([a-f0-9]{64})/);
      if (match) tokens.push(match[1]);
      return new Response('{}');
    });
    const account = client();
    const email = 'account@example.test', password = 'Example1';
    await account('auth/register', 'POST', {name:'Test Account',email,password}, 201);
    const changePassword = 'auth/password', reset = 'auth/password-reset/', change = 'auth/email-change/';
    await account(changePassword, 'PATCH', {currentPassword:password,password},400);
    await account(reset + 'request','POST',{email});
    await account(changePassword,'PATCH',{currentPassword:password,password:'Example2'});
    await account('auth/settings','PATCH',{showRatings:true,reducedMotion:false},401);
    await account(reset + 'complete','POST',{token:tokens[0],password:'Example3'},400);
    await account('auth/login','POST',{email,password:'Example2'});
    const updated = 'updated@example.test';
    await account(change + 'request','POST',{email:updated,password:'Example2'});
    await account(reset + 'request','POST',{email});
    assert.equal(tokens.length,3);
    await account(change + 'confirm','POST',{token:tokens[1]});
    await account(change + 'confirm','POST',{token:tokens[1]},400);
    await account(reset + 'complete','POST',{token:tokens[2],password:'Example3'},400);
    await account(reset + 'request','POST',{email:updated});
    const token = tokens[3];
    await account(reset + 'complete','POST',{token,password:'        '},400);
    await account(reset + 'complete','POST',{token,password:'Example3'});
    await account(reset + 'complete','POST',{token,password:'Example4'},400);
    await account('auth/login','POST',{email:updated,password:'Example3'});
  });
});
