(function () {
  var appearance = new URLSearchParams(location.search).get('appearance');
  if (!appearance) {
    try {
      appearance = localStorage.getItem('editor-window-appearance');
    } catch {
      // Storage can be unavailable in restricted contexts.
    }
  }
  var dark =
    appearance === 'dark' ||
    (appearance !== 'light' &&
      matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.style.background = dark ? '#000' : '#fff';
  document
    .querySelector('meta[name="color-scheme"]')
    .setAttribute('content', dark ? 'dark' : 'light');
})();
