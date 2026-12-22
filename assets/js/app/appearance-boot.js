/* Apply only the public appearance preference before the first styled paint.
   This deliberately does not inspect any saved studies or provider settings. */
(() => {
  // Nothing saved: the site is a printed book, so it opens on paper everywhere.
  let theme = 'parchment';
  try {
    const value = JSON.parse(localStorage.getItem('wb:appearance:v1'));
    if (value && ['parchment', 'midnight', 'mineral'].includes(value.theme)) theme = value.theme;
  } catch { /* Storage unavailable or malformed: paper. */ }
  document.documentElement.dataset.uiTheme = theme;
})();
