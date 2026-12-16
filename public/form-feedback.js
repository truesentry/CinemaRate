(() => {
  const errors = new WeakMap();

  function clearField(field) {
    const error = errors.get(field);
    if (!error) return;
    const ids = field.getAttribute('aria-describedby')?.split(' ').filter(id => id !== error.id);
    if (ids?.length) field.setAttribute('aria-describedby', ids.join(' '));
    else field.removeAttribute('aria-describedby');
    field.removeAttribute('aria-invalid');
    error.remove();
    errors.delete(field);
  }

  function clear(form) {
    for (const field of form.elements) clearField(field);
  }

  // Accept field names for management forms and element IDs for account forms.
  function show(form, messages) {
    clear(form);
    let first;
    for (const field of form.elements) {
      const key = field.name || field.id;
      const message = messages[key];
      if (!message || field.disabled || !field.matches('input,select,textarea')) continue;
      const error = document.createElement('span');
      error.id = form.id + '-error-' + key;
      error.className = 'input-feedback';
      error.textContent = window.CinemaI18n?.translate(message) || message;
      (field.closest('.password-control') || field).after(error);
      errors.set(field, error);
      field.setAttribute('aria-invalid','true');
      field.setAttribute('aria-describedby', [field.getAttribute('aria-describedby'), error.id].filter(Boolean).join(' '));
      first ||= field;
    }
    first?.focus();
    return Boolean(first);
  }

  function pending(form, busy) {
    if (busy) {
      form.setAttribute('aria-busy','true');
      for (const field of form.elements) {
        if (field.disabled) continue;
        field.dataset.pending = '';
        field.disabled = true;
      }
    } else {
      form.removeAttribute('aria-busy');
      for (const field of form.querySelectorAll('[data-pending]')) {
        field.disabled = false;
        delete field.dataset.pending;
      }
    }
  }

  document.addEventListener('reset', event => clear(event.target));
  document.addEventListener('input', event => clearField(event.target));
  window.FormFeedback = { clear, clearField, show, pending };
})();
