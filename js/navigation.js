(() => {
  'use strict';
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
  const toggle = document.getElementById('navToggle');
  const menu = document.getElementById('navMenu');
  if (!toggle || !menu) return;
  const close = () => {
    menu.classList.remove('open');
    toggle.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  };
  toggle.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    toggle.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
  });
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', close));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('open')) {
      close();
      toggle.focus();
    }
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', close);

  // Services dropdown: the caret button opens it on touch devices and for keyboard users.
  const dd = menu.querySelector('.nav-dd');
  if (dd) {
    const btn = dd.querySelector('.nav-dd-btn');
    const setDd = open => { dd.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); };
    btn.addEventListener('click', event => { event.stopPropagation(); setDd(!dd.classList.contains('open')); });
    document.addEventListener('click', event => { if (!dd.contains(event.target)) setDd(false); });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && (dd.classList.contains('open') || dd.matches(':hover, :focus-within'))) {
        setDd(false); dd.classList.add('dismissed'); btn.focus();
      }
    });
    ['mouseleave', 'focusout'].forEach(type => dd.addEventListener(type, () => dd.classList.remove('dismissed')));
    window.matchMedia('(min-width: 961px)').addEventListener('change', () => setDd(false));
  }
})();
