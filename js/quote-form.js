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
  const townOther = document.getElementById('townOther');
  const townOtherField = document.getElementById('townOtherField');
  const loadedAt = Date.now();
  const townValue = () => (field('town').value === 'Other' ? (townOther ? townOther.value.trim() : '') : field('town').value);
  function syncTown() {
    const on = field('town').value === 'Other';
    if (townOtherField) townOtherField.hidden = !on;
    if (townOther) { townOther.required = on; if (!on) townOther.value = ''; }
  }
  field('town').addEventListener('change', syncTown);
  syncTown();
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
  // Size questions show only for the services picked in step 1. Answers go into the notes text, so the
  // email template and its parameter names stay exactly as they were.
  const sizeBlock = document.getElementById('sizeBlock');
  const sizeFields = [...form.querySelectorAll('.size-field')];
  function syncSizes() {
    const picked = chosen().map(box => box.value);
    let any = false;
    sizeFields.forEach(f => { const on = picked.includes(f.dataset.for); f.hidden = !on; if (on) any = true; });
    if (sizeBlock) sizeBlock.hidden = !any;
  }
  const SIZE_LABELS = {
    'Lawn Maintenance': ['size_lawn', 'Lawn care, lawn size'],
    'Snow Removal': ['size_snow', 'Snow removal, driveway'],
    'Property Cleanup': ['size_cleanup', 'Property cleanup, property size'],
    'Hardscape': ['size_hardscape', 'Hardscape, project size'],
    'Garden Bed Care': ['size_garden', 'Garden bed care, bed length'],
    'Mulching': ['size_mulch', 'Mulching, bed size'],
  };
  function sizeLines() {
    const lines = [];
    chosen().forEach(box => {
      const entry = SIZE_LABELS[box.value];
      if (!entry) return;
      const r = form.querySelector(`input[name="${entry[0]}"]:checked`);
      const label = propType() === 'Commercial' ? entry[1].replace('driveway', 'parking lot').replace('lawn size', 'grounds').replace('property size', 'grounds') : entry[1];
      if (r && r.value) lines.push(`${label}: ${r.value}`);
    });
    return lines;
  }
  // Home vs commercial: swaps the size pictures, ranges and wording.
  const typeRadios = [...form.querySelectorAll('input[name="ptype"]')];
  const propType = () => { const r = typeRadios.find(x => x.checked); return r ? r.value : 'Residential'; };
  function applyType() {
    const com = propType() === 'Commercial';
    form.querySelectorAll('.size-card').forEach(card => {
      const range = com ? card.dataset.comRange : card.dataset.resRange;
      const img = card.querySelector('img'); const small = card.querySelector('small'); const input = card.querySelector('input');
      img.src = com ? card.dataset.comImg : card.dataset.resImg;
      small.textContent = `(${range})`;
      input.value = `${card.dataset.name} (${range})`;
    });
    form.querySelectorAll('.size-field legend').forEach(l => { l.textContent = com ? l.dataset.com : l.dataset.res; });
  }
  typeRadios.forEach(r => r.addEventListener('change', applyType));
  const typeParam = (new URLSearchParams(window.location.search).get('type') || '').toLowerCase();
  if (typeParam === 'commercial') { const c = typeRadios.find(x => x.value === 'Commercial'); if (c) c.checked = true; }
  applyType();
  boxes().forEach(box => box.addEventListener('change', syncSizes));
  syncSizes();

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
    const inputs = [...steps[i].querySelectorAll('input, select, textarea')];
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
    if (townOther) {
      townOther.value = townOther.value.trim();
      townOther.setCustomValidity(townOther.required && !townOther.value ? 'Please tell us your town or ZIP.' : '');
    }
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
    // Bot check: a hidden field people never see, and nobody fills three steps in a few seconds.
    // Bots get the normal thank-you page, and nothing is sent.
    if (field('company_site').value || Date.now() - loadedAt < 4000) {
      window.location.assign(new URL('thank-you.html', document.baseURI).href);
      return;
    }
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
    const town = townValue();
    const email = field('email').value;
    const name = field('name').value;
    const params = {
      name, from_name: name, from_email: email, email, reply_to: email,
      phone: field('phone').value.trim(),
      address: [field('address').value.trim(), town].filter(Boolean).join(', '),
      service, town,
      // Include service and town in the message for older templates too.
      message: `Service: ${service}\nProperty type: ${propType()}\nTown or ZIP: ${town}\n\n${sizeLines().length ? 'Size details:\n- ' + sizeLines().join('\n- ') + '\n\n' : ''}${field('message').value.trim()}`,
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
