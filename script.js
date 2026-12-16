// Befristete Angebote nach Ablauf entfernen (data-until="JJJJ-MM-TT", gilt bis einschließlich diesem Tag)
document.querySelectorAll('[data-until]').forEach((el) => {
  if (Date.now() > new Date(`${el.dataset.until}T23:59:59`).getTime()) el.remove();
});

// Mobile Navigation
const navToggle = document.getElementById('navToggle');
const mobileNav = document.getElementById('mobileNav');

if (navToggle && mobileNav) {
  const setOpen = (open) => {
    mobileNav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
  };
  navToggle.addEventListener('click', () => setOpen(!mobileNav.classList.contains('is-open')));
  mobileNav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
}

// Header-Schatten beim Scrollen
const header = document.getElementById('siteHeader');
if (header) {
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

// Aktiven Abschnitt in der Navigation markieren
const navLinks = document.querySelectorAll('.main-nav a[href^="#"]');
if (navLinks.length && 'IntersectionObserver' in window) {
  const byId = {};
  navLinks.forEach((a) => { byId[a.getAttribute('href').slice(1)] = a; });
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((a) => a.classList.remove('is-active'));
      const link = byId[entry.target.id];
      if (link) link.classList.add('is-active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  Object.keys(byId).forEach((id) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });
  // Ganz unten angekommen: letzten Abschnitt (Kontakt) markieren
  window.addEventListener('scroll', () => {
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) {
      navLinks.forEach((a) => a.classList.remove('is-active'));
      navLinks[navLinks.length - 1].classList.add('is-active');
    }
  }, { passive: true });
}

// Jahr im Footer
document.querySelectorAll('.year').forEach((el) => { el.textContent = new Date().getFullYear(); });

// Sanftes Einblenden beim Scrollen
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if ('IntersectionObserver' in window && !reduceMotion) {
  document.documentElement.classList.add('js');
  const targets = document.querySelectorAll(
    '.section-head, .service, .plan, .steps li, .gallery figure, .about > *, .faq details, .contact > *, .fact'
  );
  targets.forEach((el) => {
    el.classList.add('reveal');
    const siblings = Array.from(el.parentElement.children).filter((c) => c.matches(el.tagName));
    el.style.transitionDelay = `${Math.min(siblings.indexOf(el), 5) * 80}ms`;
  });
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  targets.forEach((el) => revealObserver.observe(el));
}

// Mobile Kontaktleiste: oben (Hero-Buttons sichtbar) und im Kontaktbereich ausblenden
const mobileBar = document.querySelector('.mobile-bar');
const contactSection = document.getElementById('kontakt');
if (mobileBar && contactSection) {
  const updateBar = () => {
    const rect = contactSection.getBoundingClientRect();
    const inContact = rect.top < window.innerHeight && rect.bottom > 0;
    mobileBar.classList.toggle('is-hidden', window.scrollY < 500 || inContact);
  };
  updateBar();
  window.addEventListener('scroll', updateBar, { passive: true });
}

// Kontaktformular
const form = document.getElementById('contactForm');
if (form) {
  const started = document.getElementById('cf-started');
  const statusEl = document.getElementById('cf-status');
  const submitBtn = document.getElementById('cf-submit');
  started.value = String(Date.now());

  const FALLBACK = 'Bitte schreib mir stattdessen per <a href="https://wa.me/4915120069255" target="_blank" rel="noopener">WhatsApp</a> '
    + 'oder an <a href="mailto:CarDetailingKlein@outlook.com">CarDetailingKlein@outlook.com</a>.';

  const setStatus = (type, html) => {
    statusEl.className = 'form-status' + (type ? ` is-${type}` : '');
    statusEl.innerHTML = html;
  };

  const setErrors = (errors) => {
    form.querySelectorAll('.field').forEach((f) => f.classList.remove('has-error'));
    form.querySelectorAll('.field-error').forEach((p) => { p.textContent = ''; });
    Object.entries(errors).forEach(([name, msg]) => {
      const p = document.getElementById(`err-${name}`);
      if (p) { p.textContent = msg; p.closest('.field').classList.add('has-error'); }
    });
    const first = Object.keys(errors)[0];
    if (first) form.elements[first]?.focus();
  };

  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE = /^\+?[0-9 ()/\-]{6,25}$/;

  const check = (data) => {
    const errors = {};
    if ((data.name || '').trim().length < 2) errors.name = 'Bitte gib deinen Namen an.';
    const contact = (data.contact || '').trim();
    if (!EMAIL.test(contact) && !PHONE.test(contact)) errors.contact = 'Bitte gib eine gültige Telefonnummer oder E-Mail-Adresse an.';
    if (!data.service) errors.service = 'Bitte wähle eine Leistung aus.';
    if ((data.message || '').trim().length < 10) errors.message = 'Bitte beschreib dein Anliegen kurz (mindestens 10 Zeichen).';
    return errors;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const errors = check(data);
    setErrors(errors);
    if (Object.keys(errors).length) { setStatus('', ''); return; }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Wird gesendet …';
    setStatus('', '');
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        form.reset();
        started.value = String(Date.now());
        setStatus('success', 'Danke für deine Anfrage! Ich melde mich so schnell wie möglich bei dir.');
      } else if (body.errors) {
        setErrors(body.errors);
      } else {
        setStatus('error', `${body.error || 'Die Anfrage konnte gerade nicht gesendet werden.'} ${FALLBACK}`);
      }
    } catch {
      setStatus('error', `Die Anfrage konnte gerade nicht gesendet werden. ${FALLBACK}`);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Anfrage senden';
    }
  });

  // Ohne JavaScript abgeschickt: Ergebnis aus der Adresse anzeigen
  const result = new URLSearchParams(location.search).get('anfrage');
  if (result === 'gesendet') setStatus('success', 'Danke für deine Anfrage! Ich melde mich so schnell wie möglich bei dir.');
  if (result === 'fehler') setStatus('error', `Die Anfrage konnte nicht gesendet werden. ${FALLBACK}`);
}

// Preise nach Fahrzeugklasse
const picker = document.querySelector('.class-picker');
let currentClass = null;
if (picker) {
  const options = Array.from(picker.querySelectorAll('.class-option'));
  const priceEls = document.querySelectorAll('.js-price');
  const format = (n) => Number(n).toLocaleString('de-DE');

  const select = (option, focus = false) => {
    const index = Number(option.dataset.class);
    options.forEach((o) => {
      const active = o === option;
      o.setAttribute('aria-checked', String(active));
      o.tabIndex = active ? 0 : -1;
    });
    if (focus) option.focus();
    currentClass = option.dataset.label.replace('&amp;', '&');
    priceEls.forEach((el) => {
      const value = el.dataset.prices.split(',')[index];
      if (el.textContent === format(value)) return;
      el.textContent = format(value);
      el.classList.remove('is-changing');
      void el.offsetWidth; // Animation neu starten
      el.classList.add('is-changing');
    });
  };

  options.forEach((o) => o.addEventListener('click', () => select(o)));

  // Pfeiltasten wie bei Radio-Buttons
  picker.addEventListener('keydown', (e) => {
    const i = options.indexOf(document.activeElement);
    if (i < 0) return;
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    select(options[(i + step + options.length) % options.length], true);
  });

  const initial = options.find((o) => o.getAttribute('aria-checked') === 'true');
  if (initial) currentClass = initial.dataset.label.replace('&amp;', '&');
}

// „Anfragen“ bei einem Paket: Formular schon passend vorausfüllen
document.querySelectorAll('[data-service]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const service = document.getElementById('cf-service');
    const message = document.getElementById('cf-message');
    if (service) service.value = btn.dataset.service;
    if (message && !message.value.trim() && currentClass) {
      message.value = `Fahrzeugklasse: ${currentClass}\n`;
    }
  });
});
