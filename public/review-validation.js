(function (root) {
  function today() {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const part = type => parts.find(item => item.type === type).value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  }
  function validate(input) {
    const value = {
      title: typeof input.title === 'string' ? input.title.trim().replace(/\s+/g, ' ') : '',
      type: input.type,
      score: typeof input.score === 'number' ? input.score : NaN,
      text: typeof input.text === 'string' ? input.text.trim() : '',
      watchedOn: typeof input.watchedOn === 'string' ? input.watchedOn : '',
      spoilers: input.spoilers,
      season: input.type === 'movie' ? null : input.season
    };
    const errors = {};
    if (value.title.length < 2 || value.title.length > 120) errors.title = 'Назва має містити від 2 до 120 символів.';
    if (!['movie', 'series', 'anime'].includes(value.type)) errors.type = 'Оберіть фільм, серіал або аніме.';
    if (!Number.isInteger(value.score) || value.score < 1 || value.score > 10) errors.score = 'Оцінка — ціле число від 1 до 10.';
    if ((input.text !== undefined && typeof input.text !== 'string') || (value.text && value.text.length < 20) || value.text.length > 2000) errors.text = 'Якщо додаєш текст, він має містити від 20 до 2000 символів.';
    if (typeof input.watchedOn !== 'string' || (value.watchedOn && (!/^\d{4}-\d{2}-\d{2}$/.test(value.watchedOn) || Number.isNaN(Date.parse(value.watchedOn)) || new Date(value.watchedOn).toISOString().slice(0, 10) !== value.watchedOn || value.watchedOn < '1900-01-01' || value.watchedOn > today()))) errors.watchedOn = 'Вкажіть справжню дату від 1900 року до сьогодні.';
    if (typeof value.spoilers !== 'boolean') errors.spoilers = 'Некоректна позначка спойлерів.';
    if (['series', 'anime'].includes(value.type) && (!Number.isInteger(value.season) || value.season < 1 || value.season > 100)) errors.season = 'Вкажіть сезон: ціле число від 1 до 100.';
    if (value.type === 'movie' && input.season != null) errors.season = 'Фільм не може мати сезон.';
    return { value, errors };
  }
  const api = { validate, today };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ReviewValidation = api;
})(globalThis);
