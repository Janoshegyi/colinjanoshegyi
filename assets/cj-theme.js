/* Shared, session-scoped portfolio colour theme. */
(() => {
  'use strict';
  const root = document.documentElement;
  const key = 'cj-theme';
  const toggle = document.getElementById('themeToggle');
  if (!toggle) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 760px), (pointer: coarse)');
  let revealing = false;
  let cleanupTimer = 0;
  let choice = root.dataset.theme === 'dark' ? 'dark' : 'light';
  function readChoice() {
    try { return sessionStorage.getItem(key) === 'dark' ? 'dark' : 'light'; }
    catch (_) { return choice; }
  }
  function apply(theme, remember = false) {
    choice = theme === 'dark' ? 'dark' : 'light';
    root.dataset.theme = choice;
    if (remember) { try { sessionStorage.setItem(key, choice); } catch (_) {} }
    const label = choice === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    toggle.setAttribute('aria-label', label);
    toggle.setAttribute('aria-pressed', String(choice === 'dark'));
    toggle.title = label;
  }
  function clearAnimation() {
    clearTimeout(cleanupTimer);
    root.classList.remove('theme-animated','theme-reveal');
  }
  apply(readChoice());
  // A browser back/forward-cache restoration must follow the latest choice in this tab.
  window.addEventListener('pageshow', () => {
    clearAnimation();
    revealing = false;
    apply(readChoice());
  });
  toggle.addEventListener('click', async () => {
    if (revealing) return;
    const next = choice === 'dark' ? 'light' : 'dark';
    const changeTheme = () => apply(next, true);
    clearAnimation();
    if (reduced.matches) { changeTheme(); return; }
    // Touch/mobile devices avoid expensive full-viewport snapshot capture and clip-path rasterization.
    if (mobile.matches || typeof document.startViewTransition !== 'function' || typeof root.animate !== 'function') {
      root.classList.add('theme-animated');
      // Resolve the previous transition style before the new palette is applied.
      void getComputedStyle(document.body).backgroundColor;
      changeTheme();
      cleanupTimer = setTimeout(() => root.classList.remove('theme-animated'), 270);
      return;
    }
    const rect = toggle.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth-x), Math.max(y, innerHeight-y))+1;
    revealing = true;
    root.classList.add('theme-reveal');
    let transition;
    try {
      transition = document.startViewTransition(changeTheme);
      await transition.ready;
      const animation = root.animate(
        {clipPath:[`circle(0px at ${x}px ${y}px)`,`circle(${radius}px at ${x}px ${y}px)`]},
        {duration:550,easing:'cubic-bezier(0.22, 1, 0.36, 1)',fill:'both',pseudoElement:'::view-transition-new(root)'}
      );
      await animation.finished;
      await transition.finished;
    } catch (_) {
      if (choice !== next) changeTheme();
      if (transition) { try { transition.skipTransition(); } catch (_) {} }
    } finally {
      clearAnimation();
      revealing = false;
    }
  });
})();
