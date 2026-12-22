/* Apply only the public appearance preference before the first styled paint.
   This deliberately does not inspect any saved studies or provider settings. */
(() => {
  // Nothing saved: follow the light or dark setting of the phone or computer.
  let theme = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'midnight' : 'parchment';
  try {
    const value = JSON.parse(localStorage.getItem('wb:appearance:v1'));
    if (value && ['parchment', 'midnight', 'mineral'].includes(value.theme)) theme = value.theme;
  } catch { /* Storage unavailable or malformed: the device's own setting. */ }
  document.documentElement.dataset.uiTheme = theme;
})();
