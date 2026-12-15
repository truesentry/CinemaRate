(() => {
  const find = selector => document.querySelector(selector);
  const form = find('#support-form');
  const amount = find('#amount');
  const presets = [...form.querySelectorAll('[data-amount]')];
  const submit = form.querySelector('[type=submit]');
  const message = find('#support-error');
  const paymentId = new URLSearchParams(location.search).get('payment');
  const i18n = window.CinemaI18n;
  const statusText = {
    success: 'Оплату підтверджено',
    failure: 'Оплату відхилено',
    reversed: 'Платіж повернено',
    expired: 'Час на оплату минув'
  };
  const waiting = 'Очікуємо на підтвердження банку';
  const unavailable = 'Оплата тимчасово недоступна. Спробуй пізніше.';
  let requestId;
  let currentPayment;
  let payments = [];
  let attempts = 0;
  let timer;

  function formatAmount(value) {
    return new Intl.NumberFormat(i18n.locale, {
      style: 'currency', currency: 'UAH', minimumFractionDigits: 0, maximumFractionDigits: 2
    }).format(value / 100);
  }

  function kopecks() {
    const parts = /^(\d{1,5})(?:[.,](\d{1,2}))?$/.exec(amount.value.trim());
    if (!parts) return null;
    const value = Number(parts[1]) * 100 + Number((parts[2] || '').padEnd(2, '0'));
    return value >= 100 && value <= 1000000 ? value : null;
  }

  function updateAmount() {
    requestId = null;
    amount.removeAttribute('aria-invalid');
    if (!submit.disabled) message.textContent = '';
    const value = kopecks();
    for (const preset of presets) {
      preset.setAttribute('aria-pressed', String(value === Number(preset.dataset.amount) * 100));
    }
  }

  for (const preset of presets) {
    preset.addEventListener('click', () => {
      amount.value = preset.dataset.amount;
      updateAmount();
    });
  }
  amount.addEventListener('input', updateAmount);

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || form.hidden || form.querySelector('fieldset').disabled) return;
    const value = kopecks();
    if (!value) {
      message.textContent = i18n.translate('Введи суму від 1 до 10 000 грн, до двох цифр після коми.');
      amount.setAttribute('aria-invalid', 'true');
      amount.focus();
      return;
    }
    message.textContent = '';
    form.querySelector('fieldset').disabled = true;
    find('#submit-label').textContent = i18n.translate('Створюємо рахунок…');
    let failure = 'Не вдалося створити рахунок. Спробуй ще раз.';
    try {
      requestId ||= crypto.randomUUID();
      const response = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: value, requestId })
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 503) failure = unavailable;
        if (response.status === 429) failure = 'Забагато спроб. Спробуй за 15 хвилин.';
        throw new Error();
      }
      const receipt = '/support.html?payment=' + encodeURIComponent(data.id);
      // A browser Back action from checkout should open this invoice's status.
      history.replaceState(null, '', receipt);
      if (data.pageUrl) location.assign(data.pageUrl);
      else location.reload();
    } catch {
      message.textContent = i18n.translate(failure);
      form.querySelector('fieldset').disabled = false;
      find('#submit-label').textContent = i18n.translate('Перейти до оплати');
    }
  });

  function renderHistory() {
    find('#history').hidden = !payments.length && location.hash !== '#history';
    find('#no-payments').hidden = payments.length > 0;
    const dates = new Intl.DateTimeFormat(i18n.locale, { dateStyle: 'medium', timeStyle: 'short' });
    const rows = payments.map(payment => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = 'support.html?payment=' + encodeURIComponent(payment.id);
      link.dataset.status = payment.status;
      const sum = document.createElement('strong');
      sum.textContent = formatAmount(payment.amount);
      const state = document.createElement('span');
      state.textContent = i18n.translate(statusText[payment.status] || waiting);
      const date = document.createElement('time');
      date.dateTime = payment.createdAt;
      date.textContent = dates.format(new Date(payment.createdAt));
      link.append(sum, state, date);
      item.append(link);
      return item;
    });
    find('#payments').replaceChildren(...rows);
  }

  function renderPayment() {
    if (currentPayment) {
      find('#receipt-amount').textContent = formatAmount(currentPayment.amount);
      const index = payments.findIndex(row => row.id === currentPayment.id);
      if (index !== -1) payments[index] = currentPayment;
    }
    renderHistory();
  }

  // A user can close the bank tab before returning, especially on localhost.
  async function refreshHistory() {
    for (const [index, payment] of payments.entries()) {
      if (statusText[payment.status] || payment.id === paymentId) continue;
      try {
        const response = await fetch('/api/support/' + payment.id, { cache: 'no-store' });
        if (!response.ok) break;
        payments[index] = await response.json();
        renderHistory();
      } catch {
        break;
      }
    }
  }

  async function checkPayment() {
    clearTimeout(timer);
    find('#recheck').hidden = true;
    let text = 'Не вдалося перевірити платіж. Перевір статус перед повторною оплатою.';
    try {
      const response = await fetch('/api/support/' + encodeURIComponent(paymentId), { cache: 'no-store' });
      if (response.status === 404) text = 'Рахунок недоступний. Перевір, чи ти у своєму акаунті.';
      if (!response.ok) throw new Error();
      currentPayment = await response.json();
      const status = currentPayment.status;
      text = statusText[status] || waiting;
      find('#receipt-thanks').hidden = status !== 'success';
      find('#back-to-form').hidden = !['failure', 'expired', 'reversed', 'created'].includes(status);
      renderPayment();
      if (!statusText[status]) {
        if (++attempts < 5) timer = setTimeout(checkPayment, 5000);
        else find('#recheck').hidden = false;
      }
    } catch {
      find('#recheck').hidden = false;
    }
    find('#receipt-status').textContent = i18n.translate(text);
  }

  async function load() {
    form.hidden = Boolean(paymentId);
    find('#receipt').hidden = !paymentId;
    if (paymentId) checkPayment();
    try {
      const response = await fetch('/api/support', { cache: 'no-store' });
      if (!response.ok) throw new Error();
      const data = await response.json();
      payments = data.payments;
      renderPayment();
      if (location.hash === '#history') find('#history').scrollIntoView();
      submit.disabled = !data.enabled;
      if (data.enabled) refreshHistory();
    } catch {
      submit.disabled = true;
    }
    if (submit.disabled) message.textContent = i18n.translate(unavailable);
  }

  find('#recheck').addEventListener('click', checkPayment);
  document.addEventListener('cinemarate:language', renderPayment);
  window.addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
  });
  load();
})();
