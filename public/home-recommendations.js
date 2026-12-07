(() => {
  const carousel = document.querySelector('#watch-carousel');
  if (!carousel || !Array.isArray(window.CinemaCatalog) || !CinemaCatalog.length) return;
  const titles = [...CinemaCatalog].sort((a, b) => b.year - a.year || a.ukTitle.localeCompare(b.ukTitle, 'uk'));
  const typeNames = { movie: 'ФІЛЬМ', series: 'СЕРІАЛ', anime: 'АНІМЕ' };
  const posterLink = document.querySelector('#watch-poster');
  const posterArt = document.querySelector('#watch-poster-art');
  const video = document.querySelector('#watch-trailer-video');
  const embed = document.querySelector('#watch-trailer-embed');
  const trailerEmpty = document.querySelector('#watch-trailer-empty');
  let index = 0;
  let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let hovering = false;
  let focusing = false;
  const displayTitle = item => window.CinemaI18n?.titleName(item) || item.ukTitle;

  function render(updateTrailer = true) {
    const item = titles[index];
    const url = `title.html?item=${encodeURIComponent(item.id)}`;
    posterLink.href = url;
    posterLink.setAttribute('aria-label', window.CinemaI18n?.language==='en'?`Open title: ${displayTitle(item)}`:`Відкрити тайтл: ${displayTitle(item)}`);
    posterArt.className = `watch-poster-art palette-${item.palette}`;
    if (typeof item.posterUrl === 'string' && /^\/api\/title-covers\/[a-f0-9-]{36}\.webp$/i.test(item.posterUrl)) posterArt.style.backgroundImage=`linear-gradient(0deg,#09090cf2 0%,#09090c12 72%),url("${item.posterUrl}")`;else posterArt.style.removeProperty('background-image');
    document.querySelector('#watch-poster-title').textContent = displayTitle(item);
    document.querySelector('#watch-type').textContent = typeNames[item.type] || 'ТАЙТЛ';
    document.querySelector('#watch-title').textContent = displayTitle(item);
    document.querySelector('#watch-meta').textContent = `${item.year} · ${window.CinemaI18n?.translate(item.genre)||item.genre}`;
    document.querySelector('#watch-open-title').href = url;
    trailerEmpty.querySelector('p').textContent = window.CinemaI18n?.language==='en'?'No trailer has been added to this title yet.':'Поки його не додано до цього тайтлу.';
    if (updateTrailer) {
      video.pause();
      video.removeAttribute('src');
      video.load();
      embed.removeAttribute('src'); embed.hidden = true;
      if (item.trailerUrl) {
        if (/^https:\/\/www\.youtube(?:-nocookie)?\.com\/embed\/[\w-]{11}(?:\?(?:controls=1&)?playsinline=1)?$/.test(item.trailerUrl)) { embed.src=item.trailerUrl;embed.hidden=false;video.hidden=true; }
        else { video.src = item.trailerUrl; video.hidden = false; }
        trailerEmpty.hidden = true;
      } else {
        video.hidden = true;
        trailerEmpty.hidden = false;
      }
    }
  }

  function move(amount) {
    index = (index + amount + titles.length) % titles.length;
    render();
  }

  function syncPauseButton() {
    const button = document.querySelector('#watch-pause');
    button.setAttribute('aria-pressed', String(paused));
    button.textContent = paused ? 'Відновити' : 'Пауза';
  }

  document.querySelector('#watch-previous').addEventListener('click', () => move(-1));
  document.querySelector('#watch-next-button').addEventListener('click', () => move(1));
  document.querySelector('#watch-pause').addEventListener('click', () => { paused = !paused; syncPauseButton(); });
  carousel.addEventListener('pointerenter', () => { hovering = true; });
  carousel.addEventListener('pointerleave', () => { hovering = false; });
  carousel.addEventListener('focusin', () => { focusing = true; });
  carousel.addEventListener('focusout', event => { if (!carousel.contains(event.relatedTarget)) focusing = false; });
  video.addEventListener('error', () => {
    video.hidden = true;
    trailerEmpty.hidden = false;
    trailerEmpty.querySelector('p').textContent = window.CinemaI18n?.language==='en'?'Could not load the video.':'Не вдалося завантажити відео.';
  });
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', event => {
    if (event.matches) { paused = true; syncPauseButton(); }
  });
  window.addEventListener('cinemarate:preferences', event => {
    paused = Boolean(event.detail?.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    syncPauseButton();
  });

  render();
  syncPauseButton();
  document.addEventListener('cinemarate:language',()=>render(false));
  window.setInterval(() => {
    if (!paused && !hovering && !focusing && !document.hidden) move(1);
  }, 9000);
})();
