(() => {
  const dialog = document.querySelector('#logout-dialog');
  if (!dialog) return;
  window.confirmCinemaLogout = ({ hasUnsavedChanges = false } = {}) => new Promise(resolve => {
    const copy = document.querySelector('#logout-dialog-copy');
    copy.textContent = hasUnsavedChanges
      ? 'Ви впевнені, що хочете вийти? Незбережені зміни профілю буде втрачено.'
      : 'Ви впевнені, що хочете вийти з акаунта?';
    dialog.returnValue = '';
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'confirm'), { once: true });
    dialog.showModal();
    dialog.querySelector('[value="cancel"]').focus();
  });
})();
