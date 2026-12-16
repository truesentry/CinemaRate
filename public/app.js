function closeQuickSearch() { window.closeSearchSuggestions?.(); }

const authModal = document.querySelector('.auth-modal');
const authForm = document.querySelector('#auth-form');
const nameField = document.querySelector('.name-field');
const nameInput = document.querySelector('#auth-name');
const passwordInput = document.querySelector('#auth-password');
const message = document.querySelector('.form-message');
const authTitle = document.querySelector('#auth-title');
const authSubtitle = document.querySelector('#auth-subtitle');
const authKicker = document.querySelector('#auth-kicker');
const authSubmit = document.querySelector('.auth-submit');
const authSwitch = document.querySelector('[data-auth-switch]');
const loginButton = document.querySelector('.login');
const userMenu = document.querySelector('.user-menu');
const logoutButton = document.querySelector('.logout-button');
const passwordToggle = document.querySelector('.password-toggle');
const passwordField = passwordInput.closest('.form-field');
const forgotPassword = document.querySelector('#forgot-password');
const menuToggle = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('#main-nav');
const authQuery = new URLSearchParams(window.location.search);
const guestToast = document.querySelector('#guest-toast');
let guestToastTimer;
let guestToastHideTimer;
let nextPage = ['profile', 'review', 'title', 'admin', 'calendar', 'news', 'watchlist'].includes(authQuery.get('next')) ? `/${authQuery.get('next')}.html` : null;
const destination = new URL(nextPage || '/', location.origin);
if (nextPage === '/review.html' || nextPage === '/title.html') {
  if (/^[a-f0-9-]{36}$/i.test(authQuery.get('edit') || '')) destination.searchParams.set('edit', authQuery.get('edit'));
  if (Array.isArray(window.CinemaCatalog) && window.CinemaCatalog.some(item => item.id === authQuery.get('item'))) destination.searchParams.set('item', authQuery.get('item'));
}
passwordInput.maxLength = 128;
passwordInput.setAttribute('aria-describedby', 'password-rule');
let authMode = 'login';
let authPending = false;
let authTrigger;

function setAuthMode(mode) {
  authMode = mode;
  authForm.dataset.mode = mode;
  const registering = mode === 'register';
  const resetting = mode === 'reset';
  nameField.hidden = !registering;
  nameInput.required = registering;
  nameInput.disabled = !registering;
  passwordField.hidden = resetting;
  passwordInput.required = !resetting;
  passwordInput.disabled = resetting;
  passwordToggle.hidden = resetting;
  forgotPassword.hidden = registering || resetting;
  authSwitch.parentElement.hidden = false;
  passwordInput.autocomplete = registering ? 'new-password' : 'current-password';
  passwordInput.maxLength = registering ? 20 : 128;
  passwordInput.type = 'password';
  passwordToggle.textContent = 'Показати';
  passwordToggle.setAttribute('aria-label', 'Показати пароль');
  passwordToggle.setAttribute('aria-pressed', 'false');
  document.querySelector('#password-rule').textContent = registering ? 'Пароль: від 8 до 20 символів.' : '';
  authKicker.textContent = resetting ? 'ВІДНОВЛЕННЯ ДОСТУПУ' : registering ? 'ПРИЄДНУЙСЯ ДО СПІЛЬНОТИ' : 'ЛАСКАВО ПРОСИМО';
  authTitle.textContent = resetting ? 'Скинь пароль' : registering ? 'Створи свій акаунт' : 'З поверненням';
  authSubtitle.textContent = resetting ? 'Вкажи пошту акаунта — надішлемо посилання для створення нового пароля.' : registering ? 'Ведіть свій кінощоденник та діліться враженнями.' : 'Увійдіть, щоб оцінювати та зберігати улюблене кіно.';
  authSubmit.innerHTML = `${resetting ? 'Надіслати посилання' : registering ? 'Створити акаунт' : 'Увійти'} <span>→</span>`;
  authSwitch.previousElementSibling.textContent = resetting ? '' : registering ? 'Вже маєте акаунт?' : 'Ще не з нами?';
  authSwitch.textContent = resetting ? 'Повернутися до входу' : registering ? 'Увійти' : 'Створити акаунт';
  message.textContent = '';
  message.classList.remove('success');
  authSubmit.disabled = false;
  authForm.setAttribute('aria-busy', 'false');
}

function openAuth(mode) {
  if (authPending) return;
  dismissGuestToast(false);
  closeQuickSearch();
  authTrigger = document.activeElement;
  setAuthMode(mode);
  authForm.reset();
  passwordInput.type = 'password';
  passwordToggle.textContent = 'Показати';
  passwordToggle.setAttribute('aria-label', 'Показати пароль');
  passwordToggle.setAttribute('aria-pressed', 'false');
  authModal.classList.add('open');
  authModal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('auth-open');
  authModal.scrollTop = 0;
  authModal.querySelector('.auth-dialog').scrollTop = 0;
  (authMode === 'register' ? nameInput : document.querySelector('#auth-email')).focus();
}

function closeAuth(completed = false) {
  if (authPending) return;
  if (authQuery.has('auth') && (completed !== true || !nextPage)) {
    nextPage = null;
    const url = new URL(location.href);
    for (const key of ['auth','next','edit','item']) {
      authQuery.delete(key);
      url.searchParams.delete(key);
    }
    history.replaceState(history.state, '', url);
  }
  if (authModal.contains(document.activeElement)) document.activeElement.blur();
  authModal.classList.remove('open');
  authModal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('auth-open');
  if (authTrigger && !authTrigger.hidden) authTrigger.focus();
  passwordInput.value = '';
}

let sessionRevision = 0;
function showUser(user, authChecked = false) {
  sessionRevision++;
  window.applyPreferences(user?.settings);
  document.querySelector('.community').hidden = Boolean(user);
  if (user) dismissGuestToast(false);
  else if (authChecked) showGuestToast();
  else guestToast.hidden = true;
  loginButton.hidden = Boolean(user);
  const hasSharedAccountMenu=Boolean(document.querySelector('.account-menu'));
  userMenu.hidden = hasSharedAccountMenu || !user;
  logoutButton.hidden = hasSharedAccountMenu || !user;
  if (user) {
    const nickname = user.nickname || user.name;
    document.querySelector('.user-initial').textContent = nickname.slice(0, 1).toUpperCase();
    if (user.avatarUrl) {
      const image = document.createElement('img'); image.src = user.avatarUrl; image.alt = '';
      image.onerror = () => { document.querySelector('.user-initial').textContent = nickname.slice(0, 1).toUpperCase(); };
      document.querySelector('.user-initial').replaceChildren(image);
    }
    document.querySelector('.user-name').textContent = nickname;
  }
  window.dispatchEvent(new CustomEvent('cinemarate:user', { detail: { user: user || null } }));
}

function showGuestToast() {
  clearTimeout(guestToastTimer);
  clearTimeout(guestToastHideTimer);
  let dismissed = false;
  try { dismissed = sessionStorage.getItem('cinemarate-guest-toast-dismissed') === '1'; } catch {}
  if (dismissed) { guestToast.hidden = true; return; }
  guestToast.hidden = false;
  requestAnimationFrame(() => guestToast.classList.add('is-visible'));
  guestToastTimer = setTimeout(() => dismissGuestToast(true), 8000);
}

function dismissGuestToast(remember = true) {
  if (!guestToast || guestToast.hidden) return;
  clearTimeout(guestToastTimer);
  guestToast.classList.remove('is-visible');
  if (remember) {
    try { sessionStorage.setItem('cinemarate-guest-toast-dismissed', '1'); } catch {}
  }
  guestToastHideTimer = setTimeout(() => {
    guestToast.hidden = true;
    guestToast.classList.remove('is-visible');
  }, 240);
}

document.querySelector('.guest-toast-close').addEventListener('click', () => dismissGuestToast(true));

document.querySelectorAll('[data-open-auth]').forEach(button => button.addEventListener('click', () => openAuth(button.dataset.openAuth)));
document.querySelector('.close-auth').addEventListener('click', closeAuth);
forgotPassword.addEventListener('click', () => {
  if (authPending) return;
  const email = document.querySelector('#auth-email').value;
  setAuthMode('reset'); authForm.reset(); document.querySelector('#auth-email').value = email; document.querySelector('#auth-email').focus();
});
authSwitch.addEventListener('click', () => {
  if (authPending) return;
  const email = document.querySelector('#auth-email').value;
  const nickname = nameInput.value;
  setAuthMode(authMode === 'reset' ? 'login' : authMode === 'login' ? 'register' : 'login');
  authForm.reset();
  document.querySelector('#auth-email').value = email;
  if (authMode === 'register') nameInput.value = nickname;
  document.querySelector(authMode === 'register' ? '#auth-name' : '#auth-email').focus();
});
authModal.addEventListener('click', event => { if (event.target === authModal) closeAuth(); });
document.addEventListener('keydown', event => {
  if (!authModal.classList.contains('open')) return;
  if (event.key === 'Escape') closeAuth();
  if (event.key !== 'Tab') return;
  const controls = [...authModal.querySelectorAll('input:enabled, button:enabled, a[href]')]
    .filter(el => el.getClientRects().length);
  const first = controls[0], last = controls.at(-1);
  if (!authModal.contains(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
});
passwordToggle.addEventListener('click', () => {
  const showPassword = passwordInput.type === 'password';
  passwordInput.type = showPassword ? 'text' : 'password';
  passwordToggle.textContent = showPassword ? 'Сховати' : 'Показати';
  passwordToggle.setAttribute('aria-label', showPassword ? 'Сховати пароль' : 'Показати пароль');
  passwordToggle.setAttribute('aria-pressed', String(showPassword));
});
function setCatalogOpen(open) {
  mainNav.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
}
menuToggle.addEventListener('click', () => setCatalogOpen(!mainNav.classList.contains('open')));
mainNav.addEventListener('click', event => {
  if (event.target.closest('a')) setCatalogOpen(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mainNav.classList.contains('open')) {
    setCatalogOpen(false);
    menuToggle.focus();
  }
});
document.addEventListener('pointerdown', event => {
  if (mainNav.classList.contains('open') && !mainNav.contains(event.target) && !menuToggle.contains(event.target)) setCatalogOpen(false);
});

authForm.addEventListener('submit', async event => {
  event.preventDefault();
  if (authPending) return;
  message.textContent = '';
  message.classList.remove('success');
  if (window.location.protocol === 'file:') {
    message.textContent = 'Відкрийте сайт через http://localhost:3000, запустивши команду npm start.';
    return;
  }
  const emailInput = document.querySelector('#auth-email');
  emailInput.value = emailInput.value.trim();
  const errors = {};
  const registering = authMode === 'register';
  const nickname = CinemaValidation.cleanName(nameInput.value);
  if (registering && (nickname.length < 2 || nickname.length > 40))
    errors.name = 'Нікнейм має містити від 2 до 40 символів.';
  // Existing accounts may use a legacy email or password accepted at registration.
  const validEmail = authMode === 'login'
    ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value) && emailInput.value.length <= 254
    : CinemaValidation.validEmail(emailInput.value);
  if (!validEmail) errors.email = 'Вкажіть коректну адресу електронної пошти.';
  if (registering) errors.password = CinemaValidation.passwordError(passwordInput.value);
  if (authMode === 'login' && (passwordInput.value.length < 8 || passwordInput.value.length > 128))
    errors.password = 'Пароль має містити від 8 до 128 символів.';
  if (FormFeedback.show(authForm, errors)) return;
  const payload = {
    email: document.querySelector('#auth-email').value,
    password: passwordInput.value
  };
  if (authMode === 'register') payload.name = nickname;
  const submittedMode = authMode;
  authPending = true;
  FormFeedback.pending(authForm, true);
  authSwitch.disabled = true;
  authForm.setAttribute('aria-busy', 'true');
  authSubmit.textContent = submittedMode === 'register' ? 'Створюємо акаунт…' : submittedMode === 'reset' ? 'Надсилаємо…' : 'Входимо…';
  message.textContent = 'Зачекайте, перевіряємо дані…';
  try {
    const endpoint = submittedMode === 'reset' ? '/api/auth/password-reset/request' : `/api/auth/${submittedMode}`;
    const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(submittedMode === 'reset' ? { email: payload.email } : payload) });
    if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Сервер авторизації недоступний. Відкрийте сайт через Node.js сервер.');
    const result = await response.json();
    if (!response.ok) throw new Error(result.message);
    message.textContent = result.message;
    message.classList.add('success');
    if (submittedMode === 'reset') { passwordInput.value = ''; return; }
    showUser(result.user);
    authPending = false;
    closeAuth(true);
    if (nextPage) window.location.replace(destination.href);
  } catch (error) {
    message.textContent = error.message === 'Failed to fetch'
      ? 'Не вдалося з’єднатися із сервером. Запустіть сайт командою npm start і відкрийте http://localhost:3000.'
      : (error.message || 'Щось пішло не так. Спробуйте ще раз.');
  } finally {
    authPending = false;
    FormFeedback.pending(authForm, false);
    authSwitch.disabled = false;
    authForm.setAttribute('aria-busy', 'false');
    authSubmit.innerHTML = `${authMode === 'register' ? 'Створити акаунт' : authMode === 'reset' ? 'Надіслати посилання' : 'Увійти'} <span>→</span>`;
  }
});

logoutButton.addEventListener('click', async () => {
  if (!await window.confirmCinemaLogout()) return;
  logoutButton.disabled = true;
  try {
    const response = await fetch('/api/auth/logout', { method: 'POST' });
    if (!response.ok) throw new Error('Не вдалося вийти. Спробуйте ще раз.');
    showUser(null, true);
  } catch (error) { window.alert(error.message); }
  finally { logoutButton.disabled = false; }
});

authModal.addEventListener('keydown', event => {
  if (event.key !== 'Tab') return;
  const controls = [...authModal.querySelectorAll('button,input')].filter(element => !element.disabled && element.getClientRects().length);
  const first = controls[0];
  const last = controls[controls.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
});

setAuthMode('login');
guestToast.hidden = true;
showUser(null);

userMenu.addEventListener('click', () => { window.location.href = 'profile.html'; });

async function syncSignedInUser() {
  const revision = ++sessionRevision;
  try {
    const response = await fetch('/api/auth/me', { cache: 'no-store' });
    if (!response.ok) throw new Error('auth');
    const result = await response.json();
    if (revision !== sessionRevision) return;
    showUser(result.user, true);
    if (result.user && nextPage) window.location.replace(destination.href);
    else if (!result.user && ['login', 'register'].includes(authQuery.get('auth'))) openAuth(authQuery.get('auth'));
  } catch {
    if (revision !== sessionRevision) return;
    showUser(null, true);
    if (['login', 'register'].includes(authQuery.get('auth'))) openAuth(authQuery.get('auth'));
  }
}
if (window.location.protocol !== 'file:') syncSignedInUser();
window.addEventListener('pageshow', event => { if (event.persisted && window.location.protocol !== 'file:') syncSignedInUser(); });
