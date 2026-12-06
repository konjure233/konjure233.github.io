(() => {
  'use strict';
  const root = document.documentElement;
  const key = 'norse-mythology-atlas-theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let preference = null;
  try { preference = localStorage.getItem(key); } catch (_) { /* File previews may restrict storage. */ }
  if (!['light', 'dark'].includes(preference)) preference = null;

  function apply(theme) {
    root.dataset.theme = theme;
    const dark = theme === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', dark ? '切换为日间模式' : '切换为夜间模式');
      button.title = dark ? '日间模式' : '夜间模式';
      const label = button.querySelector('[data-theme-label]');
      if (label) label.textContent = dark ? '日间模式' : '夜间模式';
    });
    const color = document.querySelector('meta[name="theme-color"]');
    if (color) color.content = dark ? '#0b1c29' : '#163548';
  }

  apply(preference || root.dataset.theme || (system.matches ? 'dark' : 'light'));
  window.atlasTheme = {
    set(theme, persist = true) {
      if (!['light', 'dark'].includes(theme)) return;
      apply(theme);
      if (!persist) return;
      preference = theme;
      try { localStorage.setItem(key, theme); } catch (_) { /* Storage may be unavailable. */ }
    }
  };
  function bind() {
    apply(root.dataset.theme);
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      button.addEventListener('click', () => {
        preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
        apply(preference);
        try { localStorage.setItem(key, preference); } catch (_) { /* The toggle still works without storage. */ }
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind, { once: true });
  else bind();
  system.addEventListener('change', event => { if (!preference) apply(event.matches ? 'dark' : 'light'); });
  window.addEventListener('storage', event => {
    if (event.key !== key) return;
    preference = ['light', 'dark'].includes(event.newValue) ? event.newValue : null;
    apply(preference || root.dataset.theme || (system.matches ? 'dark' : 'light'));
  });
})();
