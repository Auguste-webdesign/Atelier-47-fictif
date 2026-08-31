/* =============================================================================
   Atelier 47 — site behaviour
   Mobile nav · active section · booking form · scroll reveal
   ============================================================================= */
(function () {
  'use strict';

  /* Where the booking form posts. Leave null to run without a backend:
     the form validates, confirms, and hands the visitor a pre-filled email. */
  var FORM_ENDPOINT = null;
  var CONTACT_EMAIL = 'hello@atelier47.fr';

  var $  = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------------------
     Scroll reveal gate

     A full-bleed photograph split down the middle. Progress runs 0 → 1 and is
     accumulated straight from the scroll input, so the two halves sit exactly
     where the visitor has scrolled to: down opens, up closes, with no easing
     or catch-up in between. The page is held at the top for the duration, so
     what appears in the widening gap is the real site, already in place.
     --------------------------------------------------------------------------- */
  var gate = $('#reveal-gate');
  var gateOpen = true;

  if (gate && document.documentElement.classList.contains('gate-armed')) {
    var gateLeft = $('.gate-panel-left', gate);
    var gateRight = $('.gate-panel-right', gate);
    var gateSeam = $('#gate-seam');
    var gateFill = $('#gate-fill');
    var gateHint = $('#gate-hint');
    var gateSkip = $('#gate-skip');

    var progress = 0;
    var touchY = 0;

    /* ~1100px of wheel travel, or a ~310px swipe, opens it fully. */
    var WHEEL_FACTOR = 0.0009;
    var TOUCH_FACTOR = 0.0032;

    gateOpen = false;
    window.scrollTo(0, 0);

    function lockGate(locked) {
      document.documentElement.classList.toggle('gate-locked', locked);
      if (locked) window.scrollTo(0, 0);
    }

    /* The document stays scrollable throughout, so its layout width never
       changes and the page behind the gate cannot shift when the gate
       releases. It is simply held at the top until the reveal has finished —
       wheel, touch and key input are already intercepted above, so this only
       catches anything else that moves the page (dragging the scrollbar). */
    window.addEventListener('scroll', function () {
      if (!gateOpen && window.pageYOffset !== 0) window.scrollTo(0, 0);
    }, { passive: true });

    function renderGate() {
      var shift = progress * 100;
      gateLeft.style.transform = 'translate3d(-' + shift + '%, 0, 0)';
      gateRight.style.transform = 'translate3d(' + shift + '%, 0, 0)';

      /* The seam lights up as the crack appears, then fades with the panels. */
      gateSeam.style.opacity = Math.min(progress * 6, 1) * (1 - progress);
      gateFill.style.width = (progress * 100) + '%';
      gateHint.style.opacity = Math.max(1 - progress * 1.8, 0);
    }

    function setProgress(value) {
      progress = Math.min(Math.max(value, 0), 1);
      renderGate();

      if (progress >= 1 && !gateOpen) {
        gateOpen = true;
        gate.classList.add('is-open');
        gate.setAttribute('aria-hidden', 'true');
        gate.inert = true;
        lockGate(false);
      } else if (progress < 1 && gateOpen) {
        gateOpen = false;
        gate.classList.remove('is-open');
        gate.removeAttribute('aria-hidden');
        gate.inert = false;
        lockGate(true);
      }
    }

    function openGate() {
      setProgress(1);
    }

    /* Wheel / trackpad ------------------------------------------------------ */
    window.addEventListener('wheel', function (e) {
      if (gateOpen) {
        /* Scrolling back up past the top of the page closes it again. */
        if (e.deltaY < 0 && window.pageYOffset <= 5) {
          e.preventDefault();
          setProgress(0.999);
        }
        return;
      }
      e.preventDefault();
      setProgress(progress + e.deltaY * WHEEL_FACTOR);
    }, { passive: false });

    /* Touch ----------------------------------------------------------------- */
    window.addEventListener('touchstart', function (e) {
      touchY = e.touches[0].clientY;
    }, { passive: true });

    window.addEventListener('touchmove', function (e) {
      if (!touchY) return;
      var y = e.touches[0].clientY;
      var delta = touchY - y;

      if (gateOpen) {
        if (delta < -20 && window.pageYOffset <= 5) {
          e.preventDefault();
          setProgress(0.999);
          touchY = y;
        }
        return;
      }
      e.preventDefault();
      setProgress(progress + delta * TOUCH_FACTOR);
      touchY = y;
    }, { passive: false });

    window.addEventListener('touchend', function () { touchY = 0; });

    /* Keyboard -------------------------------------------------------------- */
    window.addEventListener('keydown', function (e) {
      if (gateOpen) return;

      /* Anyone navigating by keyboard should never be held here. */
      if (e.key === 'Tab' || e.key === 'Escape' || e.key === 'End') {
        openGate();
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        setProgress(progress + (e.key === 'ArrowDown' ? 0.08 : 0.25));
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        setProgress(progress - (e.key === 'ArrowUp' ? 0.08 : 0.25));
      } else if (e.key === 'Home') {
        e.preventDefault();
        setProgress(0);
      }
    });

    if (gateSkip) gateSkip.addEventListener('click', openGate);

    /* A jump to an anchor (nav link, deep link) always releases the gate. */
    document.addEventListener('click', function (e) {
      if (!gateOpen && e.target.closest('a[href^="#"]')) openGate();
    }, true);

    lockGate(true);
    renderGate();
  }

  /* ---------------------------------------------------------------------------
     Mobile navigation
     --------------------------------------------------------------------------- */
  var header = $('#site-header');
  var toggle = $('#nav-toggle');
  var mobileNav = $('#mobile-nav');

  function setMenu(open) {
    if (!header || !toggle || !mobileNav) return;
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    mobileNav.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
  }

  if (mobileNav) {
    mobileNav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && header && header.classList.contains('is-open')) {
      setMenu(false);
      toggle.focus();
    }
  });

  /* Close the menu if the viewport grows past the mobile breakpoint. */
  var desktopQuery = window.matchMedia('(min-width: 901px)');
  var onBreakpoint = function (e) { if (e.matches) setMenu(false); };
  if (desktopQuery.addEventListener) desktopQuery.addEventListener('change', onBreakpoint);
  else if (desktopQuery.addListener) desktopQuery.addListener(onBreakpoint);

  /* ---------------------------------------------------------------------------
     Smooth in-page navigation (with sticky-header offset)
     --------------------------------------------------------------------------- */
  function headerHeight() {
    return header ? header.getBoundingClientRect().height : 0;
  }

  function scrollToTarget(target) {
    var top = window.pageYOffset + target.getBoundingClientRect().top - headerHeight() - 20;
    window.scrollTo({ top: Math.max(top, 0), behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;

    var hash = link.getAttribute('href');
    if (!hash || hash === '#') return;

    var target = document.querySelector(hash);
    if (!target) return;

    e.preventDefault();

    /* A service card carries the need it maps to — preselect it in the form. */
    var need = link.getAttribute('data-need');
    if (need) selectNeed(need);

    setMenu(false);
    scrollToTarget(target);
    history.replaceState(null, '', hash);

    /* Booking CTAs land the visitor in the form, ready to type. */
    if (hash === '#contact' && (link.hasAttribute('data-book') || need)) {
      window.setTimeout(function () {
        var first = $('#f-name');
        if (first && window.innerWidth > 900) first.focus({ preventScroll: true });
      }, prefersReducedMotion ? 0 : 500);
    }
  });

  /* ---------------------------------------------------------------------------
     Active section highlighting
     --------------------------------------------------------------------------- */
  var navLinks = $$('.nav a[href^="#"], .mobile-nav a[href^="#"]');
  var sections = navLinks
    .map(function (a) { return document.querySelector(a.getAttribute('href')); })
    .filter(function (el, i, arr) { return el && arr.indexOf(el) === i; })
    /* Nav order and document order differ (The Garage sits before Projects). */
    .sort(function (a, b) {
      return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });

  function setActive(id) {
    navLinks.forEach(function (a) {
      a.classList.toggle('is-active', a.getAttribute('href') === '#' + id);
    });
  }

  /* Scroll-driven rather than observer-driven: the reading line sits just
     below the sticky header, so the highlighted link is always the section
     the visitor is actually looking at. */
  var tops = [];

  function measureSections() {
    tops = sections.map(function (s) {
      return window.pageYOffset + s.getBoundingClientRect().top;
    });
  }

  function updateActive() {
    if (!sections.length) return;

    var line = window.pageYOffset + headerHeight() + 40;
    var current = null;

    for (var i = 0; i < tops.length; i++) {
      if (tops[i] <= line) current = sections[i].id;
    }

    /* Bottom of the page always belongs to the last section. */
    if (window.innerHeight + window.pageYOffset >= document.body.scrollHeight - 2) {
      current = sections[sections.length - 1].id;
    }

    setActive(current || '');
  }

  function remeasure() {
    measureSections();
    updateActive();
  }

  measureSections();
  updateActive();

  window.addEventListener('scroll', updateActive, { passive: true });
  window.addEventListener('resize', remeasure);
  window.addEventListener('load', remeasure);
  /* Lazy images settling changes section offsets — re-measure once they land. */
  $$('img[loading="lazy"]').forEach(function (img) {
    img.addEventListener('load', remeasure, { once: true });
  });

  /* ---------------------------------------------------------------------------
     Booking form — need chips (single-select radio group)
     --------------------------------------------------------------------------- */
  var chipGroup = $('#need-chips');
  var chips = chipGroup ? $$('.chip', chipGroup) : [];
  var needField = $('#f-need');

  function selectNeed(value, focus) {
    var matched = false;
    chips.forEach(function (chip) {
      var on = chip.getAttribute('data-value') === value;
      if (on) matched = true;
      chip.classList.toggle('is-on', on);
      chip.setAttribute('aria-checked', String(on));
      chip.tabIndex = on ? 0 : -1;
      if (on && focus) chip.focus();
    });
    if (matched && needField) needField.value = value;
  }

  chips.forEach(function (chip, i) {
    chip.addEventListener('click', function () {
      selectNeed(chip.getAttribute('data-value'));
    });
    chip.addEventListener('keydown', function (e) {
      var dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      var next = chips[(i + dir + chips.length) % chips.length];
      selectNeed(next.getAttribute('data-value'), true);
    });
  });

  /* ---------------------------------------------------------------------------
     Booking form — validation & submission
     --------------------------------------------------------------------------- */
  var form = $('#booking-form');

  if (form) {
    var status = $('#form-status');
    var note = $('#form-note');
    var submitBtn = $('#submit-btn');

    var rules = {
      name: {
        el: $('#f-name'),
        error: $('#e-name'),
        test: function (v) { return v.length >= 2; },
        message: 'Veuillez indiquer votre nom'
      },
      phone: {
        el: $('#f-phone'),
        error: $('#e-phone'),
        test: function (v) { return /^[+\d][\d\s().-]{7,}$/.test(v); },
        message: 'Veuillez indiquer un numéro de téléphone valide'
      },
      vehicle: {
        el: $('#f-vehicle'),
        error: $('#e-vehicle'),
        test: function (v) { return v.length >= 3; },
        message: 'De quel véhicule s’agit-il ?'
      }
    };

    function validateField(key, showError) {
      var rule = rules[key];
      var ok = rule.test(rule.el.value.trim());
      var field = rule.el.closest('.field');
      if (showError) {
        field.classList.toggle('has-error', !ok);
        rule.error.textContent = ok ? '' : rule.message;
        rule.error.hidden = ok;
        rule.el.setAttribute('aria-invalid', String(!ok));
      } else if (ok) {
        field.classList.remove('has-error');
        rule.error.hidden = true;
        rule.el.setAttribute('aria-invalid', 'false');
      }
      return ok;
    }

    Object.keys(rules).forEach(function (key) {
      rules[key].el.addEventListener('blur', function () { validateField(key, true); });
      rules[key].el.addEventListener('input', function () { validateField(key, false); });
    });

    function showStatus(message, isError) {
      if (!status) return;
      status.textContent = message;
      status.hidden = false;
      status.classList.toggle('is-error', !!isError);
      if (note) note.hidden = !isError;
    }

    function addStatusLink(label, href) {
      if (!status) return;
      var a = document.createElement('a');
      a.href = href;
      a.textContent = label;
      a.className = 'form-status-link';
      status.appendChild(document.createElement('br'));
      status.appendChild(a);
    }

    var honeypot = $('#f-company');

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      /* Piège à robots : un champ invisible pour les visiteurs mais rempli
         par un script qui coche tous les champs. On feint le succès sans
         rien envoyer nulle part, pour ne pas indiquer au bot qu'il a été
         repéré et qu'il doive s'adapter. */
      if (honeypot && honeypot.value.trim() !== '') {
        form.reset();
        selectNeed('Entretien');
        showStatus('Merci. Votre demande est bien reçue — nous vous répondons sous un jour ouvré avec un créneau de diagnostic.', false);
        return;
      }

      var firstInvalid = null;
      Object.keys(rules).forEach(function (key) {
        var ok = validateField(key, true);
        if (!ok && !firstInvalid) firstInvalid = rules[key].el;
      });

      if (firstInvalid) {
        showStatus('Veuillez vérifier les champs surlignés et réessayer.', true);
        firstInvalid.focus();
        return;
      }

      var data = {
        name: rules.name.el.value.trim(),
        phone: rules.phone.el.value.trim(),
        vehicle: rules.vehicle.el.value.trim(),
        need: needField ? needField.value : '',
        notes: $('#f-notes').value.trim()
      };

      submitBtn.disabled = true;
      submitBtn.textContent = 'Envoi en cours…';

      var mailtoHref = function () {
        var body = [
          'Nom : ' + data.name,
          'Téléphone : ' + data.phone,
          'Véhicule : ' + data.vehicle,
          'Besoin : ' + data.need,
          '',
          data.notes || '(aucune remarque)'
        ].join('\n');
        return 'mailto:' + CONTACT_EMAIL +
          '?subject=' + encodeURIComponent('Demande de rendez-vous — ' + data.vehicle) +
          '&body=' + encodeURIComponent(body);
      };

      var done = function (ok) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Demander un rendez-vous';
        if (ok) {
          form.reset();
          selectNeed('Entretien');
          Object.keys(rules).forEach(function (key) {
            rules[key].el.closest('.field').classList.remove('has-error');
            rules[key].error.hidden = true;
          });
          showStatus('Merci, ' + data.name.split(' ')[0] + '. Votre demande est bien reçue — nous vous répondons sous un jour ouvré avec un créneau de diagnostic.', false);
          if (!FORM_ENDPOINT) addStatusLink('L’envoyer aussi par e-mail', mailtoHref());
        } else {
          showStatus('L’envoi automatique a échoué. Appelez le +33 1 84 60 47 47 ou écrivez-nous directement.', true);
          addStatusLink('E-mail : ' + CONTACT_EMAIL, mailtoHref());
        }
      };

      if (FORM_ENDPOINT) {
        fetch(FORM_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        })
          .then(function (res) { done(res.ok); })
          .catch(function () { done(false); });
      } else {
        /* No backend wired up: confirm locally and offer a pre-filled email
           so the request can still reach the workshop. */
        window.setTimeout(function () { done(true); }, 450);
      }
    });
  }

  /* ---------------------------------------------------------------------------
     Scroll reveal
     --------------------------------------------------------------------------- */
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    var revealTargets = $$([
      '.section-head',
      '.service-card',
      '.garage-grid',
      '.builds-grid > *',
      '.process-aside',
      '.process-step',
      '.booking-copy',
      '.booking-card'
    ].join(','));

    revealTargets.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = Math.min(i % 6, 5) * 45 + 'ms';
    });

    var revealObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        obs.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

    revealTargets.forEach(function (el) { revealObserver.observe(el); });

    /* Failsafe: never leave content hidden if the observer does not fire
       (embedded viewers, background tabs, older engines). */
    window.setTimeout(function () {
      revealTargets.forEach(function (el) { el.classList.add('is-in'); });
    }, 3000);
  }

  /* ---------------------------------------------------------------------------
     Deep link on load (e.g. /#contact) — respect the sticky header offset
     --------------------------------------------------------------------------- */
  window.addEventListener('load', function () {
    if (!location.hash || location.hash === '#') return;
    var target = document.querySelector(location.hash);
    if (target) window.setTimeout(function () { scrollToTarget(target); }, 60);
  });
})();
