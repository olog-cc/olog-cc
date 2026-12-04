// olog.cc — the small things: the nav toggle and the theme toggle.

(function () {
  'use strict';

  // ── nav toggle (small screens) ──────────────────────────────────────
  var toggle = document.querySelector('[data-nav-toggle]');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // ── theme toggle ───────────────────────────────────────────────────
  // Follows the system by default; the choice, once made, is remembered.
  var KEY = 'olog-theme';
  var root = document.documentElement;

  function apply(mode) {
    root.dataset.theme = mode;
    if (mode === 'light') root.style.colorScheme = 'light';
    else if (mode === 'dark') root.style.colorScheme = 'dark';
    else root.style.removeProperty('color-scheme');
  }

  var stored = null;
  try {
    stored = localStorage.getItem(KEY);
  } catch (e) {
    /* private mode — fall back to the system */
  }
  if (stored === 'light' || stored === 'dark') apply(stored);

  var theme = document.querySelector('[data-theme-toggle]');
  if (theme) {
    theme.addEventListener('click', function () {
      var current = root.dataset.theme;
      if (!current) {
        current = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
      }
      var next = current === 'light' ? 'dark' : 'light';
      apply(next);
      try {
        localStorage.setItem(KEY, next);
      } catch (e) {
        /* nothing to do */
      }
    });
  }
})();
