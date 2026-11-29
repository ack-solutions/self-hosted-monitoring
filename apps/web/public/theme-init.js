(function () {
  try {
    var mode = localStorage.getItem('shm-theme-mode') || 'system';
    var dark =
      mode === 'dark' ||
      (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    var root = document.documentElement;
    root.removeAttribute('data-light');
    root.removeAttribute('data-dark');
    root.setAttribute(dark ? 'data-dark' : 'data-light', '');
  } catch {
    return;
  }
})();
