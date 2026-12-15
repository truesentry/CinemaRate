const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const UAH = 980;
const pending = new Set(['created', 'processing', 'hold']);
const statuses = new Set([...pending, 'success', 'failure', 'expired', 'reversed']);
const checkoutHosts = new Set(['pay.mbnk.biz', 'pay.monobank.ua', 'pay.mono.bank']);
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

function paymentOrigin(value) {
  try {
    const url = new URL(value);
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) return null;
    return { origin: url.origin, local };
  } catch {
    return null;
  }
}

function receipt({ id, amount, status, createdAt }) {
  return { id, amount, status, createdAt };
}

function createSupportPayments({ dataDir, saveJsonAtomically, origin, token, request = fetch }) {
  const site = paymentOrigin(origin);
  const enabled = Boolean(token && site);
  const file = path.join(dataDir, 'support-payments.json');
  const creating = new Map();
  const checking = new Map();
  let publicKey;
  let keyRequest;
  let lastKeyRequest = 0;

  function payments() {
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
  }

  function history(userId) {
    if (!userId) return [];
    return payments().filter(row => row.userId === userId).slice(-10).reverse().map(receipt);
  }

  async function mono(endpoint, body) {
    const response = await request('https://api.monobank.ua/api/merchant/' + endpoint, {
      method: body ? 'POST' : 'GET',
      headers: { 'X-Token': token, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error('Monobank HTTP ' + response.status);
    return response.json();
  }

  async function createInvoice(userId, requestId, amount) {
    const id = crypto.randomUUID();
    const invoice = await mono('invoice/create', {
      amount, ccy: UAH, paymentType: 'debit', validity: 3600,
      merchantPaymInfo: { reference: id, destination: 'Підтримка CinemaRate' },
      redirectUrl: site.origin + '/support.html?payment=' + id,
      webHookUrl: site.local ? undefined : site.origin + '/api/support/webhook'
    });
    const url = new URL(invoice.pageUrl);
    if (url.protocol !== 'https:' || !checkoutHosts.has(url.host) || url.username || url.password ||
        typeof invoice.invoiceId !== 'string' || !invoice.invoiceId) {
      throw new Error('Invalid monobank checkout');
    }
    const row = {
      id, userId, requestId, amount, invoiceId: invoice.invoiceId, pageUrl: url.href,
      status: 'created', createdAt: new Date().toISOString()
    };
    // Read only after the bank responds so concurrent checkouts and callbacks are retained.
    const rows = payments();
    if (rows.some(item => item.invoiceId === row.invoiceId)) throw new Error('Duplicate invoice');
    saveJsonAtomically(file, [...rows, row]);
    return row;
  }

  async function start(userId, input, allowCreate) {
    if (!enabled) return { code: 503, error: 'unavailable' };
    const { requestId, amount } = input;
    if (typeof requestId !== 'string' || !uuid.test(requestId) ||
        !Number.isInteger(amount) || amount < 100 || amount > 1000000) {
      return { code: 400, error: 'invalid' };
    }
    let row = payments().find(item => item.requestId === requestId && item.userId === userId);
    if (!row) {
      const key = userId + '/' + requestId;
      if (!creating.has(key)) {
        if (!allowCreate()) return { code: 429, error: 'limit' };
        const creation = createInvoice(userId, requestId, amount).finally(() => creating.delete(key));
        creating.set(key, creation);
      }
      row = await creating.get(key);
    }
    if (row.amount !== amount) return { code: 409, error: 'conflict' };
    return { code: 200, id: row.id, pageUrl: row.status === 'created' ? row.pageUrl : undefined };
  }

  // Webhooks can be retried and arrive out of order, even during a status request.
  function update(id, data, fromStatus = false) {
    const rows = payments();
    const row = rows.find(item => item.id === id);
    const modified = Date.parse(data.modifiedDate);
    if (!row || row.invoiceId !== data.invoiceId || (data.reference != null && data.reference !== id) ||
        data.ccy !== UAH || data.amount !== row.amount || !statuses.has(data.status) ||
        (!Number.isFinite(modified) && !fromStatus)) return null;
    if (modified < row.modified || row.status === 'reversed' ||
        (row.status === 'success' && data.status !== 'reversed') ||
        (!pending.has(row.status) && pending.has(data.status)) ||
        (modified === row.modified && row.status === data.status)) return row;
    if (Number.isFinite(modified)) row.modified = modified;
    row.status = data.status;
    if (row.status !== 'created') delete row.pageUrl;
    saveJsonAtomically(file, rows);
    return row;
  }

  async function status(id, userId) {
    const row = payments().find(item => item.id === id && (!item.userId || item.userId === userId));
    if (!row) return null;
    if (!pending.has(row.status)) return receipt(row);
    if (!enabled) throw new Error('Monobank unavailable');
    if (!checking.has(id)) {
      const check = mono('invoice/status?invoiceId=' + encodeURIComponent(row.invoiceId))
        .then(data => {
          const result = update(id, data, true);
          if (!result) throw new Error('Invalid monobank status');
          return receipt(result);
        })
        .finally(() => {
          // Coalesce refreshes from simultaneous tabs and repeated status checks.
          setTimeout(() => checking.delete(id), 3000).unref();
        });
      checking.set(id, check);
    }
    return checking.get(id);
  }

  async function verifySignature(raw, signature) {
    if (!signature || signature.length > 256) return false;
    const bytes = Buffer.from(signature, 'base64');
    const valid = () => publicKey && crypto.verify('sha256', raw, publicKey, bytes);
    if (valid()) return true;
    // Refresh on key rotation, limiting downloads caused by invalid signatures.
    if (!keyRequest && Date.now() - lastKeyRequest > 30000) {
      lastKeyRequest = Date.now();
      keyRequest = mono('pubkey').then(({ key }) => {
        publicKey = crypto.createPublicKey(Buffer.from(key, 'base64'));
      }).catch(error => {
        lastKeyRequest = 0;
        throw error;
      }).finally(() => { keyRequest = null; });
    }
    await keyRequest;
    return Boolean(valid());
  }

  async function webhook(raw, signature) {
    if (!enabled) return 503;
    if (!await verifySignature(raw, signature)) return 403;
    let data;
    try { data = JSON.parse(raw.toString('utf8')); } catch { return 400; }
    if (!data?.invoiceId) return 400;
    const row = payments().find(item => item.invoiceId === data.invoiceId);
    if (!row) return 404;
    return update(row.id, data) ? 200 : 400;
  }

  return { enabled, history, start, status, webhook };
}

module.exports = { createSupportPayments };
