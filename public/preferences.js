// Preferences come from the authenticated account, never from another user's browser cache.
window.applyPreferences = (settings = {}) => {
  document.documentElement.classList.toggle('hide-ratings', settings.showRatings === false);
  document.documentElement.classList.toggle('reduced-motion', settings.reducedMotion === true);
  document.querySelectorAll('.title-personal-score:not(.title-community-score)').forEach(element => { element.hidden = settings.showRatings === false; });
  window.dispatchEvent(new CustomEvent('cinemarate:preferences', { detail: settings }));
};
