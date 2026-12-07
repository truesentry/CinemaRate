(() => {
  const host = document.querySelector('#news-grid');
  if (!host || !Array.isArray(window.CinemaNews)) return;
  const dateFormat = () => new Intl.DateTimeFormat(window.CinemaI18n?.locale||'uk-UA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  function render() {
    host.replaceChildren();
    const english = window.CinemaI18n?.language === 'en';
    for (const item of window.CinemaNews) {
    const article = document.createElement('article');
    article.className = 'news-card';
    const header = document.createElement('div');
    header.className = 'news-card-meta';
    const category = document.createElement('span');
    category.className = 'news-card-category';
    category.textContent = window.CinemaI18n?.translate(item.category) || item.category;
    const time = document.createElement('time');
    time.dateTime = item.date;
    time.textContent = dateFormat().format(new Date(`${item.date}T00:00:00Z`));
    header.append(category, time);
    const title = document.createElement('h3');
    title.textContent = english ? (item.titleEn || item.title) : item.title;
    const summary = document.createElement('p');
    summary.textContent = english ? (item.summaryEn || item.summary) : item.summary;
    const link = document.createElement('a');
    link.href = item.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = `${window.CinemaI18n?.translate(item.sourceName) || item.sourceName} ↗`;
    article.append(header, title, summary, link);
    host.append(article);
    }
  }
  document.addEventListener('cinemarate:language',render);
  render();
})();
