/* Portafolio de Leonardo Alvarez · comportamiento y animaciones. JS plano, sin dependencias.
   Todo se detiene con "Pausar animaciones" y bajo prefers-reduced-motion.
   El diagrama de Lia lo dibuja assets/diagrams (kit de design-taste-frontend). */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let paused = false;

  /* ---------- scroll reveal (IntersectionObserver, never a scroll listener) ---------- */
  const revealEls = $$('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => io.observe(el));
  }

  /* ---------- nav island: burger morph + full-screen overlay ---------- */
  const burger = $('[data-burger]');
  const overlay = $('[data-overlay]');
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      overlay.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => overlay.classList.add('open')));
    } else {
      overlay.classList.remove('open');
      setTimeout(() => { if (!overlay.classList.contains('open')) overlay.hidden = true; }, reduce ? 0 : 500);
    }
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('a', overlay).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') { setMenu(false); burger.focus(); }
  });
  matchMedia('(min-width: 901px)').addEventListener('change', (m) => { if (m.matches) setMenu(false); });

  // current section in the island
  const navLinks = $$('.island__links a');
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        navLinks.forEach((a) => {
          if (a.getAttribute('href') === '#' + e.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach((s) => spy.observe(s));
  }

  /* ---------- magnetic buttons (transform only, rAF) ---------- */
  if (fine && !reduce) {
    $$('[data-magnetic]').forEach((btn) => {
      let raf = 0;
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.22;
        const y = (e.clientY - r.top - r.height / 2) * 0.32;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => { btn.style.transform = `translate(${x}px, ${y}px)`; });
      });
      btn.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); btn.style.transform = ''; });
    });
  }

  /* ---------- spotlight borders ---------- */
  if (fine) {
    $$('[data-spot]').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  // under reduced motion the finished terminal stays as written: no typing, no scramble
  if (!reduce) {
    /* ---------- hero: scramble the name, then type the terminal ---------- */
    const name = $('[data-scramble]');
    if (name) {
      const final = name.textContent;
      const chars = 'abcdefghijklmnopqrstuvwxyz0123456789/_-';
      const start = performance.now();
      const dur = 900;
      const tick = (now) => {
        const p = Math.min(1, (now - start) / dur);
        const fixed = Math.floor(final.length * p);
        name.textContent = final.split('').map((c, i) =>
          i < fixed || c === ' ' ? c : chars[(Math.random() * chars.length) | 0]).join('');
        if (p < 1) requestAnimationFrame(tick); else name.textContent = final;
      };
      requestAnimationFrame(tick);
    }

    const term = $('[data-term]');
    if (term) {
      const lines = $$('p', term);
      const cmds = lines.map((p) => (p.classList.contains('t-cmd') ? p.lastChild.textContent : null));
      lines.forEach((p, i) => {
        if (cmds[i] !== null) p.lastChild.textContent = '';
        p.style.visibility = 'hidden';
      });
      const caret = $('.t-caret', term);
      (async () => {
        await wait(700);
        for (let i = 0; i < lines.length; i++) {
          const p = lines[i];
          p.style.visibility = '';
          if (cmds[i] !== null && cmds[i].trim()) {
            p.appendChild(caret);
            const node = document.createTextNode('');
            p.insertBefore(node, caret);
            for (const ch of cmds[i]) { node.textContent += ch; await wait(38 + Math.random() * 50); }
            await wait(260);
            node.textContent = cmds[i];
            p.removeChild(caret);
          } else if (cmds[i] === null) {
            await wait(140);
          }
        }
        lines[lines.length - 1].appendChild(caret);
      })();
    }

  }

  /* ---------- stack marquee: duplicate each track for a seamless loop ---------- */
  $$('.marquee__row').forEach((row) => {
    const track = $('.marquee__track', row);
    row.appendChild(track.cloneNode(true));
  });

  /* ---------- the kit diagram's pause disc, in Spanish ---------- */
  const esLabel = (b) => {
    const want = b.getAttribute('aria-pressed') === 'true' ? 'Reanudar animación' : 'Pausar animación';
    if (b.getAttribute('aria-label') !== want) b.setAttribute('aria-label', want);
  };
  new MutationObserver(() => $$('.dg-pause').forEach(esLabel)).observe(document.body, {
    subtree: true, childList: true, attributes: true, attributeFilter: ['aria-label', 'aria-pressed'],
  });

  /* ---------- app recordings: the JPG shows first; the GIF replaces it near the screen ---------- */
  const syncGif = (img) => {
    const { gif, still } = img.dataset;
    if (paused || reduce) { img.src = still; return; }
    if (!('near' in img.dataset)) return;
    const pre = new Image();
    pre.onload = () => { if (!paused) img.src = gif; };
    pre.src = gif;
  };
  const gifs = $$('[data-gif]');
  gifs.forEach((img) => { img.dataset.still = img.getAttribute('src'); });
  if (!reduce && 'IntersectionObserver' in window) {
    const gio = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      gio.unobserve(e.target);
      e.target.dataset.near = '';
      syncGif(e.target);
    }), { rootMargin: '300px 0px' });
    gifs.forEach((img) => gio.observe(img));
  }

  /* ---------- pause every loop (WCAG 2.2.2) ---------- */
  const toggle = $('[data-motion-toggle]');
  if (toggle) {
    if (reduce) toggle.hidden = true;
    toggle.addEventListener('click', () => {
      paused = !paused;
      root.classList.toggle('paused', paused);
      toggle.setAttribute('aria-pressed', String(paused));
      $('[data-motion-label]', toggle).textContent = paused ? 'Reanudar animaciones' : 'Pausar animaciones';
      gifs.forEach(syncGif);
      // the Lia diagram has its own pause disc: press it so both agree
      $$('.dg-pause').forEach((b) => { if ((b.getAttribute('aria-pressed') === 'true') !== paused) b.click(); });
    });
  }

  /* ---------- contact form → Web3Forms ---------- */
  const form = $('[data-form]');
  if (form) {
    const status = $('[data-status]');
    const done = $('[data-done]');
    const submit = $('button[type="submit"]', form);
    const label = $('[data-btn-label]', form);
    const fields = [
      { el: $('#f-name'), ok: (v) => v.trim().length > 1 },
      { el: $('#f-email'), ok: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) },
      { el: $('#f-msg'), ok: (v) => v.trim().length >= 10 },
    ];
    const check = (f) => {
      const good = f.ok(f.el.value);
      const wrap = f.el.closest('.field');
      const err = $('.field__err', wrap);
      wrap.toggleAttribute('data-invalid', !good);
      f.el.setAttribute('aria-invalid', String(!good));
      err.hidden = good;
      return good;
    };
    fields.forEach((f) => f.el.addEventListener('blur', () => { if (f.el.value) check(f); }));
    fields.forEach((f) => f.el.addEventListener('input', () => { if (f.el.closest('.field').hasAttribute('data-invalid')) check(f); }));

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      status.classList.remove('err');
      const bad = fields.filter((f) => !check(f));
      if (bad.length) {
        status.textContent = bad.length === 1 ? 'Revisa 1 campo.' : `Revisa ${bad.length} campos.`;
        status.classList.add('err');
        bad[0].el.focus();
        return;
      }
      const key = form.access_key.value;
      if (!key || key.startsWith('PEGA-AQUI')) {
        status.textContent = 'El formulario aún no tiene su llave de Web3Forms.';
        status.classList.add('err');
        return;
      }
      submit.disabled = true;
      submit.classList.add('is-loading');
      label.textContent = 'Enviando';
      status.textContent = '';
      try {
        const res = await fetch(form.action, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new FormData(form),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.success === false) throw new Error(data.message || 'error');
        form.hidden = true;
        done.hidden = false;
        $('h3', done).setAttribute('tabindex', '-1');
        $('h3', done).focus();
      } catch {
        status.textContent = 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.';
        status.classList.add('err');
      } finally {
        submit.disabled = false;
        submit.classList.remove('is-loading');
        label.textContent = 'Enviar mensaje';
      }
    });
    $('[data-again]').addEventListener('click', () => {
      form.reset();
      done.hidden = true;
      form.hidden = false;
      $('#f-name').focus();
    });
  }
})();
