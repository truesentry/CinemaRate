const statusLine = document.querySelector('#admin-status');
const usersHost = document.querySelector('#admin-users');
const roleNames = { user: 'Користувач', producer: 'Продюсер', admin: 'Адміністратор' };

async function api(url, options) {
  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.message || 'Запит не виконано.'), { status: response.status });
  return result;
}

function renderUser(user, currentUserId) {
  const card = document.createElement('article');
  card.className = 'admin-user-card';
  const identity = document.createElement('div');
  identity.className = 'admin-user-identity';
  const name = document.createElement('strong');
  name.textContent = user.name;
  const email = document.createElement('span');
  email.textContent = user.email;
  identity.append(name, email);
  card.append(identity);

  if (user.role === 'admin') {
    const badge = document.createElement('span');
    badge.className = 'role-badge role-admin';
    badge.textContent = roleNames.admin;
    card.append(badge);
  } else {
    const form = document.createElement('form');
    form.className = 'admin-role-form';
    const select = document.createElement('select');
    select.setAttribute('aria-label', `Роль користувача ${user.name}`);
    for (const role of ['user', 'producer']) {
      const option = document.createElement('option');
      option.value = role;
      option.textContent = roleNames[role];
      option.selected = user.role === role;
      select.append(option);
    }
    const save = document.createElement('button');
    save.type = 'submit';
    save.className = 'primary-button';
    save.textContent = 'Зберегти';
    save.disabled = user.id === currentUserId;
    if (user.id === currentUserId) select.disabled = true;
    const feedback = document.createElement('span');
    feedback.className = 'admin-role-feedback';
    feedback.setAttribute('role', 'status');
    form.append(select, save, feedback);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (select.value === user.role) { feedback.textContent = 'Роль не змінена.'; return; }
      select.disabled = true;
      save.disabled = true;
      feedback.textContent = 'Зберігаємо…';
      try {
        const result = await api(`/api/admin/users/${encodeURIComponent(user.id)}/role`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ role: select.value })
        });
        user.role = result.user.role;
        feedback.textContent = 'Роль оновлено.';
      } catch (error) {
        feedback.textContent = error.message;
        select.value = user.role;
      } finally { select.disabled = false; save.disabled = false; }
    });
    card.append(form);
  }
  return card;
}

async function loadAdmin() {
  try {
    const { user } = await api('/api/auth/me');
    if (!user) { location.replace('/?auth=login&next=admin'); return; }
    if (user.role !== 'admin') {
      statusLine.hidden = true;
      document.querySelector('#admin-denied').hidden = false;
      return;
    }
    const { users } = await api('/api/admin/users');
    usersHost.replaceChildren(...users.map(entry => renderUser(entry, user.id)));
    statusLine.textContent = `Акаунтів у CinemaRate: ${users.length}.`;
  } catch (error) {
    statusLine.textContent = error.message || 'Не вдалося завантажити акаунти.';
  }
}

loadAdmin();
