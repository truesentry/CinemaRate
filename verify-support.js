const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { createSupportPayments } = require('./monobank');

function fixture(t, overrides = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cinemarate-support-'));
  t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const invoices = [];
  const bank = { status: 'processing', checkout: 'https://pay.mbnk.biz/' };
  const service = createSupportPayments({
    token: 'test-token', origin: 'https://cinema.example', dataDir,
    saveJsonAtomically: (file, rows) => fs.writeFileSync(file, JSON.stringify(rows)),
    async request(url, options) {
      assert.equal(options.headers['X-Token'], 'test-token');
      assert.equal(options.redirect, 'error');
      const endpoint = new URL(url);
      assert.equal(endpoint.origin, 'https://api.monobank.ua');
      if (endpoint.pathname === '/api/merchant/pubkey') {
        return Response.json({ key: Buffer.from(publicKey.export({ format: 'pem', type: 'spki' })).toString('base64') });
      }
      if (endpoint.pathname === '/api/merchant/invoice/create') {
        const invoiceId = 'test_' + invoices.length;
        invoices.push({ ...JSON.parse(options.body), invoiceId });
        return Response.json({ invoiceId, pageUrl: bank.checkout + invoiceId });
      }
      assert.equal(endpoint.pathname, '/api/merchant/invoice/status');
      const invoice = invoices.find(row => row.invoiceId === endpoint.searchParams.get('invoiceId'));
      return Response.json({
        invoiceId: invoice.invoiceId, amount: invoice.amount, ccy: invoice.ccy, status: bank.status,
        reference: invoice.merchantPaymInfo.reference, paymentInfo: { maskedPan: 'private' }
      });
    },
    ...overrides
  });
  function notify(fields, tamper = false) {
    const invoice = invoices[0];
    const bytes = Buffer.from(JSON.stringify({
      invoiceId: invoice.invoiceId, amount: invoice.amount, ccy: invoice.ccy,
      reference: invoice.merchantPaymInfo.reference, status: 'success',
      modifiedDate: '2026-12-15T11:00:00Z', ...fields
    }));
    const signature = crypto.sign('sha256', bytes, privateKey).toString('base64');
    return service.webhook(tamper ? Buffer.concat([bytes, Buffer.from(' ')]) : bytes, signature);
  }
  return { service, invoices, bank, notify };
}

const input = () => ({ requestId: crypto.randomUUID(), amount: 12345 });
const allow = () => true;

test('invoices require configuration, valid minor units and an approved checkout URL', async t => {
  for (const options of [{ token: '' }, { origin: 'http://cinema.example' }]) {
    const { service } = fixture(t, options);
    assert.equal((await service.start(null, input(), allow)).code, 503);
  }
  const { service, bank, invoices } = fixture(t);
  for (const amount of [0, -1, 99, 1000001, 150.5, '200', null]) {
    assert.equal((await service.start(null, { ...input(), amount }, allow)).code, 400);
  }
  assert.equal((await service.start(null, input(), () => false)).code, 429);
  assert.equal(invoices.length, 0);
  bank.checkout = 'https://pay.mbnk.biz.example/';
  await assert.rejects(service.start(null, input(), allow), /Invalid monobank checkout/);
});

test('concurrent submissions and retries create one invoice, private to its owner', async t => {
  const { service, invoices } = fixture(t);
  const order = input();
  const start = () => service.start('owner', order, allow);
  const [first, second] = await Promise.all([start(), start()]);
  assert.deepEqual(first, second);
  assert.deepEqual(await start(), first);
  assert.equal((await service.start('owner', { ...order, amount: 300 }, allow)).code, 409);
  assert.equal(invoices.length, 1);
  assert.equal(invoices[0].ccy, 980);
  assert.equal(invoices[0].amount, 12345);
  assert.equal(invoices[0].merchantPaymInfo.reference, first.id);
  assert.equal(invoices[0].redirectUrl, 'https://cinema.example/support.html?payment=' + first.id);
  assert.equal(invoices[0].webHookUrl, 'https://cinema.example/api/support/webhook');
  assert.equal(await service.status(first.id, null), null);
  assert.equal(await service.status(first.id, 'other'), null);
  assert.deepEqual(service.history('other'), []);
  assert.deepEqual(Object.keys(service.history('owner')[0]).sort(), ['amount', 'createdAt', 'id', 'status']);
});

test('raw signatures, identity, amount, currency, duplicate and delayed callbacks, reversal', async t => {
  const { service, notify } = fixture(t);
  const order = input();
  const { id } = await service.start('owner', order, allow);
  assert.equal(await notify({}, true), 403);
  assert.equal(await notify({ invoiceId: 'unknown' }), 404);
  for (const fields of [{ amount: 100 }, { ccy: 840 }, { reference: 'different' }, { status: 'paid' }]) {
    assert.equal(await notify(fields), 400);
  }
  assert.equal(service.history('owner')[0].status, 'created');
  assert.equal(await notify({}), 200);
  assert.equal(await notify({}), 200);
  assert.equal(await notify({ status: 'processing', modifiedDate: '2026-12-15T10:00:00Z' }), 200);
  assert.equal((await service.status(id, 'owner')).status, 'success');
  assert.equal((await service.start('owner', order, allow)).pageUrl, undefined);
  assert.equal(await notify({ status: 'reversed', modifiedDate: '2026-12-15T12:00:00Z' }), 200);
  assert.equal(await notify({}), 200);
  assert.equal(service.history('owner')[0].status, 'reversed');
});

test('localhost guest checkout obtains the bank status without a webhook', async t => {
  const { service, bank, invoices } = fixture(t, { origin: 'http://localhost:3000' });
  for (const status of ['processing', 'success', 'failure', 'expired']) {
    bank.status = status;
    const { id } = await service.start(null, input(), allow);
    assert.equal(invoices.at(-1).webHookUrl, undefined);
    const result = await service.status(id, null);
    assert.equal(result.status, status);
    assert.equal(result.paymentInfo, undefined);
  }
  assert.deepEqual(service.history(null), []);
});
