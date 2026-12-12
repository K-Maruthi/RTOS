(() => {
  'use strict';

  // Mobile navigation
  const toggle = document.getElementById('nav-toggle');
  const panel = document.getElementById('mobile-nav');
  const icon = document.getElementById('nav-toggle-icon');

  if (toggle && panel && icon) {
    const setOpen = (open) => {
      panel.classList.toggle('hidden', !open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      icon.textContent = open ? 'close' : 'menu';
    };

    toggle.addEventListener('click', () => setOpen(panel.classList.contains('hidden')));

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !panel.classList.contains('hidden')) {
        setOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 768) setOpen(false);
    });
  }

  // Small toast for notices that only apply to the local, account-free build.
  let toastTimer = null;

  function showToast(message) {
    let toast = document.getElementById('site-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'site-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      toast.className =
        'pointer-events-none fixed bottom-gutter-lg left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-32px)] rounded-md bg-light-inverse-surface px-gutter-md py-gutter-sm font-mono text-label-sm text-light-inverse-on-surface shadow-lg transition-opacity duration-surface-enter';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.remove('opacity-0');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add('opacity-0'), 3800);
  }

  document.querySelectorAll('[data-local-notice]').forEach((el) => {
    el.addEventListener('click', () => showToast(el.getAttribute('data-local-notice')));
  });

  // ------------------------------------------------------------------
  // Theme picker. The saved theme is applied before first paint by a
  // small inline script in each page's <head>.
  // ------------------------------------------------------------------
  const THEME_KEY = 'tickzero.theme';
  const THEME_META = {
    default: '#005C55',
    editorial: '#1E3A8A',
    terminal: '#0B0B0C',
    oscilloscope: '#0E1318',
    pcb: '#0A2E24',
  };

  const root = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  const themeMenu = document.getElementById('theme-menu');
  const themeChoices = [...document.querySelectorAll('[data-theme-choice]')];
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function activeTheme() {
    return root.getAttribute('data-theme') || 'default';
  }

  function syncThemeUI() {
    const current = activeTheme();
    themeChoices.forEach((choice) => {
      const selected = choice.dataset.themeChoice === current;
      choice.setAttribute('aria-pressed', String(selected));
      const check = choice.querySelector('.theme-check');
      if (check) check.classList.toggle('hidden', !selected);
    });
    if (themeMeta && THEME_META[current]) themeMeta.setAttribute('content', THEME_META[current]);
  }

  function applyTheme(theme) {
    if (theme === 'default') root.removeAttribute('data-theme');
    else root.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* storage can be unavailable (private mode, file://, embedded views) */
    }
    syncThemeUI();
  }

  if (themeToggle && themeMenu) {
    const setMenuOpen = (open) => {
      themeMenu.classList.toggle('hidden', !open);
      themeToggle.setAttribute('aria-expanded', String(open));
    };

    themeToggle.addEventListener('click', () => setMenuOpen(themeMenu.classList.contains('hidden')));

    document.addEventListener('click', (event) => {
      if (themeMenu.classList.contains('hidden')) return;
      if (!themeMenu.contains(event.target) && !themeToggle.contains(event.target)) setMenuOpen(false);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !themeMenu.classList.contains('hidden')) {
        setMenuOpen(false);
        themeToggle.focus();
      }
    });

    themeChoices.forEach((choice) => {
      choice.addEventListener('click', () => {
        applyTheme(choice.dataset.themeChoice);
        setMenuOpen(false);
        themeToggle.focus();
      });
    });

    window.addEventListener('storage', (event) => {
      if (event.key !== THEME_KEY) return;
      const theme = event.newValue || 'default';
      if (theme === 'default') root.removeAttribute('data-theme');
      else root.setAttribute('data-theme', theme);
      syncThemeUI();
    });
  }

  syncThemeUI();
})();
