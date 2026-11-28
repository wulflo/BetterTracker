/* Aplica el tema guardado antes del primer pintado. Va como archivo externo
   porque la CSP de Tauri no permite scripts en línea. */
(function () {
  try {
    var mode = localStorage.getItem('bt.theme');
    var accent = localStorage.getItem('bt.accent');
    var scale = Number(localStorage.getItem('bt.font.scale'));
    var root = document.documentElement;
    // Los mismos nueve identificadores que src/theme.tsx; un valor ajeno
    // dejaría el documento sin variables de acento definidas.
    var accents = ['violet', 'blue', 'teal', 'green', 'amber', 'orange', 'red', 'pink', 'indigo'];
    if (mode === 'light' || mode === 'dark') root.dataset.theme = mode;
    if (accents.indexOf(accent) !== -1) root.dataset.accent = accent;
    if (scale === 1.1 || scale === 1.2 || scale === 1.3 || scale === 1.5) {
      root.style.setProperty('--font-scale', String(scale));
    }
  } catch (error) {
    /* Sin almacenamiento se usa el tema oscuro por defecto. */
  }
})();
