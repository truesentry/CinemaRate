(function (root) {
  const maxYear = () => new Date().getFullYear() + 10;
  const cleanName = value => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';

  function validEmail(value) {
    if (typeof value !== 'string' || value.length > 254 || /[\s\u0000-\u001f\u007f]/u.test(value)) return false;
    const parts = value.split('@');
    if (parts.length !== 2) return false;
    const [local, domain] = parts;
    if (!local || local.length > 64 || /(^\.|\.$|\.\.|[()<>,:;"\\[\]])/.test(local)) return false;
    const labels = domain.split('.');
    return labels.length > 1 && labels.every(label => label.length <= 63 &&
      /^[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?$/u.test(label));
  }

  function passwordError(password, current) {
    if (typeof password !== 'string' || password.length < 8 || password.length > 20)
      return 'Пароль має містити від 8 до 20 символів.';
    if (!password.trim()) return 'Пароль не може складатися лише з пробілів.';
    if (password === current) return 'Новий пароль має відрізнятися від поточного.';
    return '';
  }

  function validLink(value, secureOnly = false) {
    if (typeof value !== 'string' || value.length > 2048 || !/^https?:\/\/[^/?#]/i.test(value) || /[\s\\]/.test(value)) return false;
    try {
      const url = new URL(value);
      return Boolean(url.hostname && !url.username && !url.password && (!secureOnly || url.protocol === 'https:'));
    } catch { return false; }
  }

  function normalizeTrailer(value) {
    if (typeof value !== 'string' || !validLink(value.trim(), true)) return '';
    const url = new URL(value.trim());
    const host = url.hostname;
    const path = url.pathname;
    let id;
    if (host === 'youtu.be') id = path.match(/^\/([\w-]{11})\/?$/)?.[1];
    else if (['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(host)) {
      id = path === '/watch' ? url.searchParams.get('v') : path.match(/^\/(?:shorts|embed|live)\/([\w-]{11})\/?$/)?.[1];
    } else if (/\.(mp4|webm)$/i.test(path)) return url.href;
    return /^[\w-]{11}$/.test(id || '') ? 'https://www.youtube.com/embed/' + id + '?controls=1&playsinline=1' : '';
  }

  function isRealReleaseDate(value) {
    if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
    const [year,month,day]=value.split('-').map(Number);const date=new Date(Date.UTC(year,month-1,day));
    return date.getUTCFullYear()===year&&date.getUTCMonth()===month-1&&date.getUTCDate()===day;
  }

  function validateManagedTitle(input) {
    const value = {
      title: typeof input.title === 'string' ? input.title.trim() : '',
      ukTitle: typeof input.ukTitle === 'string' ? input.ukTitle.trim() : '',
      type: input.type,
      year: typeof input.year === 'number' || (typeof input.year === 'string' && /^\d{4}$/.test(input.year)) ? Number(input.year) : NaN,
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
    if (!Number.isInteger(value.year) || value.year < 1888 || value.year > maxYear()) errors.year = 'Перевірте рік.';
    if (value.genre.length < 2 || value.genre.length > 60) errors.genre = 'Жанр: 2–60 символів.';
    if (value.description.length < 20 || value.description.length > 1200) errors.description = 'Опис: 20–1200 символів.';
    if (value.descriptionEn.length < 20 || value.descriptionEn.length > 1200) errors.descriptionEn = 'Англійський опис: 20–1200 символів.';
    if ((input.source !== undefined && typeof input.source !== 'string') || (value.source && !validLink(value.source, true))) errors.source = 'Джерело має бути посиланням HTTPS.';
    if ((input.creditsLabel !== undefined && typeof input.creditsLabel !== 'string') || value.creditsLabel.length > 80) errors.creditsLabel = 'Підпис учасників: до 80 символів.';
    if ((input.credits !== undefined && !Array.isArray(input.credits)) || value.credits.length > 30 || value.credits.some(name => name.length < 1 || name.length > 100)) errors.credits = 'Додайте до 30 імен, кожне до 100 символів.';
    return {value,errors};
  }

  function validateRelease(input) {
    const errors = {};
    const value = {};
    const text = key => typeof input[key] === 'string' ? input[key].trim() : '';
    if (!text('titleId')) errors.titleId = 'Оберіть тайтл.';
    for (const key of ['eventLabel', 'eventLabelEn', 'platform', 'platformEn']) {
      value[key] = text(key);
      const label = key.startsWith('eventLabel');
      if (value[key].length < (label ? 3 : 1) || value[key].length > (label ? 80 : 100))
        errors[key] = label ? 'Назва події має містити від 3 до 80 символів.' : 'Вкажіть платформу або кінотеатр (до 100 символів).';
    }
    const { date = '', month = '' } = input;
    if (typeof date !== 'string' || typeof month !== 'string' || Boolean(date) === Boolean(month))
      errors.date = 'Вкажіть точну дату або місяць, але не обидва поля.';
    else if (date && !isRealReleaseDate(date)) errors.date = 'Вкажіть дійсну дату.';
    else if (month && !/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/.test(month)) errors.month = 'Вкажіть місяць у форматі РРРР-ММ.';
    if (!['UA','WORLDWIDE','JP','UNSPECIFIED'].includes(input.market)) errors.market = 'Оберіть регіон.';
    value.sourceUrl = text('sourceUrl');
    if (!validLink(value.sourceUrl)) errors.sourceUrl = 'Вкажіть повне посилання HTTP або HTTPS до 2048 символів.';
    Object.assign(value, { titleId:text('titleId'), market:input.market }, date ? {date} : {month});
    return { value, errors };
  }

  const api = { cleanName, maxYear, validEmail, passwordError, validLink, normalizeTrailer, isRealReleaseDate, validateManagedTitle, validateRelease };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CinemaValidation = api;
})(globalThis);
