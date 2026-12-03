/* Keep the existing EmailJS template and its parameter names backward-compatible. */
(() => {
  'use strict';
  const form = document.getElementById('contactForm');
  if (!form) return;
  const status = document.getElementById('formStatus');
  const button = form.querySelector('button[type="submit"]');
  const field = name => form.elements.namedItem(name);
  let sending = false;

  const boxes = () => [...form.querySelectorAll('input[name="service"]')];
  const chosen = () => boxes().filter(box => box.checked);
  const otherBox = () => boxes().find(box => box.value === 'Other');
  const otherField = document.getElementById('otherField');
  const otherText = document.getElementById('otherText');
  function syncOther() {
    const on = !!(otherBox() && otherBox().checked);
    if (otherField) otherField.hidden = !on;
    if (otherText) { otherText.required = on; if (!on) otherText.value = ''; }
  }
  function selectService(value) {
    const aliases = { 'Leaf Cleanup (next fall)': 'Property Cleanup' };
    String(value || '').split(',').map(v => aliases[v.trim()] || v.trim()).forEach(v => {
      const box = boxes().find(b => b.value === v);
      if (box) box.checked = true;
    });
    syncOther();
  }
  selectService(new URLSearchParams(window.location.search).get('service'));
  boxes().forEach(box => box.addEventListener('change', () => {
    syncOther();
    boxes()[0].setCustomValidity('');
    if (otherBox() && otherBox().checked && otherText && document.activeElement === otherBox()) otherText.focus({ preventScroll: true });
  }));
  // Three steps: service, details, location.
  const steps = [...form.querySelectorAll('.form-step')];
  const crumbs = [...form.querySelectorAll('.form-progress li')];
  let current = 0;
  form.classList.add('is-stepped');
  function serviceReady() {
    return chosen().length > 0 && !(otherBox() && otherBox().checked && !(otherText && otherText.value.trim()));
  }
  function syncNext() {
    const next = steps[0].querySelector('[data-next]');
    if (next) next.disabled = !serviceReady();
  }
  function show(n, focus) {
    current = Math.max(0, Math.min(steps.length - 1, n));
    steps.forEach((s, i) => s.classList.toggle('is-active', i === current));
    crumbs.forEach((c, i) => {
      c.classList.toggle('is-current', i === current);
      c.classList.toggle('is-done', i < current);
      if (i === current) c.setAttribute('aria-current', 'step'); else c.removeAttribute('aria-current');
    });
    if (focus) {
      const title = steps[current].querySelector('.form-step-title');
      form.scrollIntoView({ behavior: 'auto', block: 'start' });
      if (title) title.focus({ preventScroll: true });
    }
  }
  function stepValid(i) {
    if (i === 0) return serviceReady();
    const inputs = [...steps[i].querySelectorAll('input, textarea')];
    inputs.forEach(input => {
      if (input.type !== 'checkbox' && typeof input.value === 'string' && input.type !== 'email') input.value = input.value.trim();
      if (input.required) input.setCustomValidity(input.value.trim() ? '' : 'Please complete this field.');
    });
    return inputs.every(input => input.reportValidity());
  }
  steps.forEach((step, i) => {
    const next = step.querySelector('[data-next]');
    const back = step.querySelector('[data-back]');
    if (next) next.addEventListener('click', () => { if (stepValid(i)) show(i + 1, true); });
    if (back) back.addEventListener('click', () => show(i - 1, true));
  });
  boxes().forEach(box => box.addEventListener('change', syncNext));
  if (otherText) otherText.addEventListener('input', syncNext);
  syncNext();
  show(0, false);
  // Enter should move to the next step, not send the form early.
  form.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.target.tagName === 'TEXTAREA' || event.target.type === 'checkbox' || event.target.tagName === 'BUTTON') return;
    if (current < steps.length - 1) {
      event.preventDefault();
      const next = steps[current].querySelector('[data-next]');
      if (next && !next.disabled) next.click();
    }
  });
  form.addEventListener('input', event => {
    if (typeof event.target.setCustomValidity === 'function') event.target.setCustomValidity('');
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    if (current < steps.length - 1) { const next = steps[current].querySelector('[data-next]'); if (next && !next.disabled) next.click(); return; }
    ['name', 'email', 'phone', 'town', 'address'].forEach(name => {
      const input = field(name);
      input.value = input.value.trim();
      input.setCustomValidity(input.value ? '' : 'Please complete this field.');
    });
    boxes()[0].setCustomValidity(chosen().length ? '' : 'Please choose at least one service.');
    if (otherText) {
      otherText.value = otherText.value.trim();
      otherText.setCustomValidity(otherText.required && !otherText.value ? 'Please tell us what you need.' : '');
    }
    if (!form.reportValidity()) return;
    if (!window.emailjs) {
      status.textContent = 'The form could not load. Please call or email us using the links below.';
      status.dataset.state = 'error';
      return;
    }
    sending = true;
    button.disabled = true;
    form.setAttribute('aria-busy', 'true');
    const original = button.textContent;
    button.textContent = 'Sending…';
    status.textContent = 'Sending your quote request…';
    status.dataset.state = 'sending';
    const service = chosen().map(box => box.value === 'Other' ? `Other: ${otherText.value}` : box.value).join(', ');
    const town = field('town').value;
    const email = field('email').value;
    const name = field('name').value;
    const params = {
      name, from_name: name, from_email: email, email, reply_to: email,
      phone: field('phone').value.trim(),
      address: [field('address').value.trim(), town].filter(Boolean).join(', '),
      service, town,
      // Include service and town in the message for older templates too.
      message: `Service: ${service}\nTown or ZIP: ${town}\n\n${field('message').value.trim()}`,
      time: new Date().toLocaleString('en-US', {
        timeZone: 'America/Chicago', dateStyle: 'medium', timeStyle: 'short'
      }) + ' Central',
    };
    try {
      window.emailjs.init('p7J8HXntEE-QVw-_u');
      await window.emailjs.send('service_obqb3f8', 'template_02argah', params);
      window.location.assign(new URL('thank-you.html', document.baseURI).href);
    } catch (_) {
      status.textContent = 'Your request was not sent. Please try again, or call or email us below. Your details are still here.';
      status.dataset.state = 'error';
      sending = false;
      button.disabled = false;
      button.textContent = original;
      form.removeAttribute('aria-busy');
    }
  });
})();
