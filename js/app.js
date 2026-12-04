/* ==========================================================================
   خلف | KHALAF — Interactive menu app (vanilla JS, no dependencies)
   ========================================================================== */
(function () {
  'use strict';
  const C = window.SHAGHAF_CONFIG;
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.22,1,.36,1)';
  const CUR = C.brand.currency; // plain text: aria-labels + WhatsApp message
  // on-screen riyal symbol — inlined SVG (official glyph), coloured by the surrounding text
  const SAR = '<svg class="sar" viewBox="0 0 1124.14 1256.39" role="img" aria-label="ريال" focusable="false"><path d="M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z"/><path d="M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z"/></svg>';
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
  };

  /* ---------------- helpers ---------------- */
  const fmt = (n) => { const v = Math.round(n * 100) / 100; return Number.isInteger(v) ? String(v) : String(v); };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const products = C.products;
  const byId = Object.fromEntries(products.map((p) => [p.id, p]));
  const cats = C.categories.map((c) => ({ ...c, items: products.filter((p) => p.cat === c.id) }));
  const catById = Object.fromEntries(cats.map((c) => [c.id, c]));
  const SIZE_KEYS = ['s', 'm', 'l'];
  const minPrice = (p) => p.price != null ? p.price : Math.min(...SIZE_KEYS.map((k) => p.sizes[k]).filter((v) => v != null));
  const defaultSize = (p) => p.sizes ? SIZE_KEYS.find((k) => p.sizes[k] != null) : null;
  const plus = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  const priceHTML = (v) => `<span class="price"><span class="num">${fmt(v)}</span>${SAR}</span>`;
  const countWord = (n) => n === 1 ? 'منتج' : n === 2 ? 'منتجان' : n >= 3 && n <= 10 ? 'منتجات' : 'منتجًا';

  /* ---------------- images ---------------- */
  const CUTOUT = /pizza-|shawarma-cut|\/drinks\//;
  const isPhoto = (src) => !!src && !CUTOUT.test(src);
  const POS = {
    'grill-chicken': '50% 55%', kebab: '50% 50%', 'kebab-pie': '50% 50%', 'wraps-board': '58% 62%',
    'shawarma-dark': '28% 64%', 'broasted-photo': '50% 62%', 'tikka-fries': '50% 52%', manakish: '50% 50%',
    'fatayer-meat': '50% 60%', 'fatayer-cheese': '50% 56%', box: '50% 56%',
    'pizza-1': '50% 58%', 'pizza-2': '50% 58%', 'pizza-3': '50% 62%', 'shawarma-2': '50% 62%',
    'broasted-2': '50% 45%', 'broasted-3': '50% 50%', 'tikka-1': '55% 68%', 'tikka-2': '45% 62%',
    'shawarma-slice': '42% 50%', burger: '74% 56%', wrap: '62% 60%',
    'manakish-2': '50% 72%', 'manakish-3': '55% 55%', 'pie-1': '50% 62%', 'pie-2': '55% 56%',
  };
  const base = (src) => (src || '').split('/').pop().replace('.webp', '');
  const posOf = (src) => POS[base(src)] || '50% 50%';
  const srcset = (src) => /\/drinks\//.test(src) ? '' : `srcset="${src.replace('.webp', '-m.webp')} 720w, ${src} 1280w" sizes="(max-width: 899px) 100vw, 50vw"`;
  const imgTag = (src, alt, cls = '', lazy = true) =>
    `<img class="${cls}" src="${src}" ${srcset(src)} alt="${esc(alt)}" ${lazy ? 'loading="lazy"' : ''} decoding="async" style="object-position:${posOf(src)}">`;

  const catThumb = (p) => { const g = catById[p.cat].gallery; return g ? imgTag(g[0], catById[p.cat].name) : artFor(p); };
  // product visual for sheet + cart (photos where available; no illustrations)
  function artFor(p) {
    if (p.image) return imgTag(p.image, p.name, p.small ? 'is-small' : '');
    return `<span class="noimg" aria-hidden="true"><i></i><b>${esc(p.name)}</b></span>`;
  }

  /* ==========================================================================
     RENDER — one visual language, alternating composition
     media side ⇄ info side, flipping section by section
     ========================================================================== */
  const head = (c, i) => `
    <header class="cat-head">
      <span class="cat-head__no">${String(i + 1).padStart(2, '0')}</span>
      <span class="cat-head__en">${c.en}</span>
      <h2 class="cat-head__title">${c.name}</h2>
      <span class="cat-head__meta">${c.items.length === 1 ? 'ثلاثة أحجام' : `${c.items.length} ${c.items.length <= 10 ? 'أصناف' : 'صنفًا'}`}${c.id === 'pizza' ? ' · ثلاثة أحجام' : ''}</span>
    </header>`;
  const openAttrs = (p, ref) => `data-open="${p.id}" ${ref ? `data-ref="${ref}"` : ''} role="button" tabindex="0" aria-label="${esc(p.name)} — ${fmt(minPrice(p))} ${CUR}"`;
  const addBtn = `<span class="add" aria-hidden="true">${plus}</span>`;

  // the shared price row (shawarma-style: name · leader · price · add)
  const row = (p, ref, k, tags = '') => `
    <div class="row tap rv" style="--i:${Math.min(k, 9)}" ${openAttrs(p, ref)} data-img="${p.image || ''}">
      <span class="row__name">${esc(p.short || p.name)}${tags}</span><span class="row__lead" aria-hidden="true"></span>
      ${priceHTML(p.price)}${addBtn}
    </div>`;

  // media frame: crossfading photo stack + glass label
  const media = (c, src, label, extra = '') => `
    <div class="media" id="media-${c.id}" data-media>
      <div class="media__stack">${imgTag(src, c.name, 'xf is-on')}</div>
      ${extra}
      <span class="media__label glass"><span class="swap" data-media-label>${esc(label)}</span></span>
    </div>`;

  // category gallery: automatic slideshow that represents the whole category
  const gallery = (c, extra = '', mod = '') => `
    <div class="media media--gallery ${mod}" id="media-${c.id}" data-gallery>
      <div class="media__stack">${c.gallery.map((src, k) => imgTag(src, c.name, k === 0 ? 'xf is-on' : 'xf').replace('style="', `style="--px:${k % 2 ? '1.6%' : '-1.6%'};--py:${k % 3 ? '-1.2%' : '1.2%'};`)).join('')}</div>
      <span class="ember" aria-hidden="true"></span><span class="sheen" aria-hidden="true"></span>
      ${extra}
      <span class="media__label glass">${esc(c.name)}</span>
    </div>`;

  function split(c, i, flip, mediaHTML, infoHTML, mod = '') {
    return `<div class="cat__inner split ${flip ? 'split--flip' : ''} ${mod}">
      <div class="split__media reveal ${mediaHTML.includes('data-gallery') ? 'reveal--frame' : ''}">${mediaHTML}</div>
      <div class="split__info">${head(c, i)}${infoHTML}</div>
    </div>`;
  }

  // groups: [{ title, items }] — rows only; the category gallery is never driven by products
  function groupsHTML(c, groups) {
    return groups.map((g) => {
      return `<div class="grp stagger">
        ${g.title ? `<h3 class="grp__title">${esc(g.title)}<small>${g.items.length} ${g.items.length <= 10 ? 'أصناف' : 'صنفًا'}</small></h3>` : ''}
        ${g.items.map((p, k) => row(p, `media-${c.id}`, k, p.signature ? '<span class="tag">توقيع خلف</span>' : p.hot ? '<span class="tag tag--hot">حراق</span>' : '')).join('')}
      </div>`;
    }).join('');
  }

  const R = {
    pizza(c, i) {
      const stage = gallery(c, '', 'media--pizza');
      const rows = c.items.map((p, k) => `
        <div class="row row--pz tap rv ${p.signature ? 'is-sig' : ''}" style="--i:${Math.min(k, 9)}" data-pz="${p.id}" ${openAttrs(p, 'media-pizza')}>
          <span class="row__name">${esc(p.name)}${p.signature ? '<span class="tag">كبير فقط</span>' : ''}</span>
          <span class="row__prices">${SIZE_KEYS.map((s) => p.sizes[s] != null
            ? `<button type="button" class="pill" data-open="${p.id}" data-ref="media-pizza" data-size="${s}" aria-label="${esc(p.name)} ${C.sizeLabels[s]} ${fmt(p.sizes[s])} ${CUR}"><span class="num">${fmt(p.sizes[s])}</span>${SAR}</button>`
            : '<span class="pill na" aria-hidden="true">–</span>').join('')}</span>
        </div>`).join('');
      const info = `<div class="pz-legend" aria-hidden="true"><span></span>${SIZE_KEYS.map((s) => `<span>${C.sizeLabels[s]}</span>`).join('')}</div>
        <div class="grp stagger">${rows}</div>`;
      return split(c, i, false, stage, info, 'split--pizza');
    },

    grill(c, i) {
      const k = (kind) => c.items.filter((p) => p.kind === kind);
      const groups = [
        { title: 'الساندويتشات', items: k('sand') },
        { title: 'صحون المشاوي والأوصال', items: k('plate') },
        { title: 'العربي', items: k('arabi') },
        { title: 'فطائر المشاوي', items: k('pie') },
        { title: 'الفروج', items: k('chicken') },
      ];
      return split(c, i, true, gallery(c), groupsHTML(c, groups));
    },

    shawarma(c, i) {
      const groups = [
        { title: 'الخبز الأبيض', items: c.items.filter((p) => p.bread === 'white') },
        { title: 'الخبز الأحمر', items: c.items.filter((p) => p.bread === 'red') },
      ];
      return split(c, i, false, gallery(c), groupsHTML(c, groups));
    },

    burger(c, i) {
      return split(c, i, true, gallery(c), groupsHTML(c, [{ items: c.items }]));
    },

    broasted(c, i) {
      return split(c, i, true, gallery(c), groupsHTML(c, [{ items: c.items }]));
    },

    tikka(c, i) {
      return split(c, i, false, gallery(c), groupsHTML(c, [{ items: c.items }]));
    },

    manakish(c, i) {
      const items = c.items;
      return split(c, i, true, gallery(c), groupsHTML(c, [{ items }]), 'split--long');
    },

    fatayer(c, i) {
      return split(c, i, false, gallery(c), groupsHTML(c, [{ items: c.items }]));
    },

    box(c, i) {
      const p = c.items[0];
      const rows = SIZE_KEYS.map((s) => `
        <div class="row tap" data-open="${p.id}" data-ref="media-box" data-size="${s}" data-img="${p.image}" role="button" tabindex="0" aria-label="${p.name} ${C.sizeLabels[s]} ${fmt(p.sizes[s])} ${CUR}">
          <span class="row__name">${C.sizeLabels[s]}</span><span class="row__lead" aria-hidden="true"></span>${priceHTML(p.sizes[s])}${addBtn}
        </div>`).join('');
      const info = `<p class="cat-note">تشكيلة معجنات في بوكس واحد — اختر الحجم.</p><div class="grp reveal">${rows}</div>`;
      return split(c, i, true, media(c, c.image, c.name), info);
    },

    drinks(c, i) {
      const rows = c.items.map((p, k) => `
        <div class="row row--drink rv" style="--i:${k}" data-drink="${p.id}">
          <span class="row__thumb ${p.small ? 'is-small' : ''}">${imgTag(p.image, p.name)}</span>
          <span class="row__name">${esc(p.name)}</span><span class="row__lead" aria-hidden="true"></span>${priceHTML(p.price)}
          <span class="row__ctl" data-ctl="${p.id}"></span>
        </div>`).join('');
      return `<div class="cat__inner drinks-list">${head(c, i)}<div class="grp stagger">${rows}</div></div>`;
    },
  };

  function pzSizes(p) {
    return SIZE_KEYS.map((s) => p.sizes[s] != null
      ? `<button type="button" class="pz-size" data-open="${p.id}" data-ref="media-pizza" data-size="${s}" aria-label="${esc(p.name)} ${C.sizeLabels[s]} ${fmt(p.sizes[s])} ${CUR}"><span>${C.sizeLabels[s]}</span><b class="num">${fmt(p.sizes[s])}</b></button>`
      : `<span class="pz-size na" aria-hidden="true"><span>${C.sizeLabels[s]}</span><b>—</b></span>`).join('');
  }

  function render() {
    $('#menu').innerHTML = cats.map((c, i) => `<section class="cat l-${c.layout}" id="cat-${c.id}" data-cat="${c.id}" aria-label="${c.name}">${R[c.layout](c, i)}</section>`).join('');
    $('#catnavTrack').innerHTML = cats.map((c) => `<button type="button" class="catnav__chip" data-go="${c.id}">${c.name}</button>`).join('') + '<span class="catnav__pill" aria-hidden="true"></span>';
    $('[data-brand-statement]').textContent = C.brand.statement;
    $('[data-product-count]').textContent = products.length;
    $$('[data-phone]').forEach((a) => (a.textContent = C.brand.phoneDisplay));
    $$('[data-wa-link]').forEach((a) => (a.href = C.brand.whatsappLink));
  }

  /* ---------------- media crossfade (no rotation, no spin) ---------------- */
  function swapText(el, html) {
    if (!el || el.innerHTML === html) return;
    if (reduced) { el.innerHTML = html; return; }
    el.classList.add('is-out');
    clearTimeout(el._t);
    el._t = setTimeout(() => { el.innerHTML = html; el.classList.remove('is-out'); el.classList.add('is-in'); void el.offsetWidth; el.classList.remove('is-in'); }, 150);
  }
  function setMedia(mediaEl, src, label, force) {
    if (!mediaEl || !src) return;
    const stack = mediaEl.querySelector('.media__stack');
    const cur = stack.querySelector('.xf.is-on');
    if (label != null) swapText(mediaEl.querySelector('[data-media-label]'), esc(label));
    if (cur && cur.getAttribute('src') === src && !force) return;
    const next = document.createElement('div');
    next.innerHTML = imgTag(src, label || '', 'xf', false);
    const img = next.firstElementChild;
    stack.appendChild(img);
    const go = () => requestAnimationFrame(() => {
      stack.querySelectorAll('.xf.is-on').forEach((o) => { o.classList.remove('is-on'); o.classList.add('is-off'); setTimeout(() => o.remove(), 650); });
      img.classList.add('is-on');
    });
    (img.decode ? img.decode() : Promise.resolve()).then(go, go);
  }

  /* ---------------- category slideshows ----------------
     Each [data-gallery] cycles its own photos on its own timer.
     Nothing in the product UI reads or writes these — selection never touches them. */
  function initGalleries() {
    const shows = $$('[data-gallery]').map((el, k) => ({
      el, slides: $$('.xf', el), idx: 0, timer: null, visible: false,
      interval: Number(el.dataset.interval) || 3800, offset: (k % 4) * 600, kicked: false,
    })).filter((g) => g.slides.length > 1);
    const advance = (g) => {
      const cur = g.slides[g.idx];
      g.idx = (g.idx + 1) % g.slides.length;
      const next = g.slides[g.idx];
      if (next.loading === 'lazy') next.loading = 'eager';
      const show = () => {
        cur.classList.remove('is-on'); cur.classList.add('is-off');
        next.classList.remove('is-off'); void next.offsetWidth; next.classList.add('is-on');
        setTimeout(() => cur.classList.remove('is-off'), 2200);
        g.el.dispatchEvent(new CustomEvent('slide', { detail: g.idx }));
        const sh = g.el.querySelector('.sheen') || (g.el.closest('.hero') && $('.hero .ember'));
        if (sh) { sh.classList.remove('go'); void sh.offsetWidth; sh.classList.add('go'); }
      };
      (next.decode ? next.decode() : Promise.resolve()).then(show, show);
    };
    const start = (g) => {
      if (g.timer || !g.visible || document.hidden) return;
      g.timer = setTimeout(function tick() { advance(g); g.timer = setTimeout(tick, g.interval); }, g.interval + g.offset);
    };
    const stop = (g) => { clearTimeout(g.timer); g.timer = null; };
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      const g = shows.find((x) => x.el === en.target); if (!g) return;
      g.visible = en.isIntersecting;
      if (g.visible) {
        g.slides.forEach((im) => { if (im.loading === 'lazy') im.loading = 'eager'; });
        if (!g.kicked) { // start the first slide's drift the moment it is seen
          g.kicked = true; const f = g.slides[0];
          f.classList.remove('is-on'); f.classList.add('is-kick'); void f.offsetWidth;
          requestAnimationFrame(() => { f.classList.remove('is-kick'); f.classList.add('is-on'); });
        }
        start(g);
      } else stop(g);
    }), { rootMargin: '200px 0px' });
    shows.forEach((g) => io.observe(g.el));
    const hero = $('[data-hero]');
    if (hero) {
      const segs = $$('.hero__seg'), label = $('[data-hero-label]');
      const iv = Number(hero.dataset.interval) || 4200;
      $('.hero').style.setProperty('--seg', iv + 'ms');
      hero.addEventListener('slide', (e) => {
        const n = e.detail;
        segs.forEach((sg, k) => { sg.classList.toggle('is-done', k < n); sg.classList.remove('is-on'); });
        void segs[n].offsetWidth; segs[n].classList.add('is-on');
        swapText(label, esc($$('.xf', hero)[n].dataset.label || ''));
      });
    }
    document.addEventListener('visibilitychange', () => shows.forEach((g) => (document.hidden ? stop(g) : start(g))));
  }

  /* ==========================================================================
     CART STATE
     ========================================================================== */
  let cart = [];
  try { cart = JSON.parse(store.get('khalaf-cart') || '[]').filter((l) => byId[l.pid]); } catch (e) { cart = []; }
  const saveCart = () => store.set('khalaf-cart', JSON.stringify(cart));
  const optOf = (gid, oid) => (C.optionGroups[gid].options.find((o) => o.id === oid) || null);

  function lineKey(l) {
    const sel = Object.keys(l.sel || {}).sort().map((g) => g + ':' + [].concat(l.sel[g]).sort().join(',')).join('|');
    return [l.pid, l.size || '', sel, (l.notes || '').trim()].join('#');
  }
  function unitPrice(l) {
    const p = byId[l.pid];
    let v = p.sizes ? (p.sizes[l.size] || 0) : p.price;
    let unpriced = false;
    for (const g in l.sel || {}) for (const oid of [].concat(l.sel[g])) {
      const o = optOf(g, oid); if (!o) continue;
      if (o.price == null) unpriced = true; else v += o.price;
    }
    return { v, unpriced };
  }
  function totals() {
    let sub = 0, count = 0, unpriced = false;
    for (const l of cart) { const u = unitPrice(l); sub += u.v * l.qty; count += l.qty; unpriced = unpriced || u.unpriced; }
    return { sub, count, unpriced };
  }
  function addLine(line, replaceKey) {
    line.key = lineKey(line);
    if (replaceKey) {
      const idx = cart.findIndex((l) => l.key === replaceKey);
      if (idx > -1) cart.splice(idx, 1);
      const same = cart.find((l) => l.key === line.key);
      if (same) same.qty += line.qty; else cart.splice(idx > -1 ? idx : cart.length, 0, line);
    } else {
      const same = cart.find((l) => l.key === line.key);
      if (same) same.qty += line.qty; else cart.push(line);
    }
    saveCart(); updateCartUI();
  }
  function setQty(key, q) {
    const l = cart.find((x) => x.key === key); if (!l) return;
    if (q <= 0) cart = cart.filter((x) => x.key !== key); else l.qty = Math.min(q, 99);
    saveCart(); updateCartUI();
  }

  function describe(l) {
    const p = byId[l.pid], out = [];
    if (p.sizes) out.push(['الحجم', C.sizeLabels[l.size]]);
    const extras = [];
    let spice = null;
    for (const g of p.opts) {
      const ids = [].concat((l.sel || {})[g] || []);
      if (!ids.length) continue;
      if (g === 'spice') { spice = optOf(g, ids[0])?.label; continue; }
      for (const id of ids) { const o = optOf(g, id); if (o) extras.push(o); }
    }
    return { size: p.sizes ? C.sizeLabels[l.size] : null, extras, spice, hasSpice: p.opts.includes('spice') };
  }
  const extraLabel = (o) => o.label + (o.price == null ? ' (يُحدَّد سعره عند التأكيد)' : o.price > 0 ? ` (+${fmt(o.price)})` : '');

  /* ---------------- cart UI ---------------- */
  function updateCartUI() {
    const t = totals();
    $$('[data-cart-count]').forEach((e) => (e.textContent = t.count));
    $$('[data-cart-word]').forEach((e) => (e.textContent = countWord(t.count)));
    $$('[data-cart-total]').forEach((e) => (e.textContent = fmt(t.sub)));
    $('#cartBar').classList.toggle('show', t.count > 0);
    $('#cartSubtotal').textContent = fmt(t.sub);
    $('#cartTotal').textContent = fmt(t.sub);
    $('#cartUnpriced').hidden = !t.unpriced;
    $('#cartFoot').classList.toggle('is-empty', !cart.length);
    renderCartList();
    renderDrinkControls();
    if (cart.length) { $('#checkoutBtn').href = waURL(); $('#waReopen').href = waURL(); }
  }
  function renderCartList() {
    const list = $('#cartList');
    if (!cart.length) {
      list.innerHTML = `<div class="cart__empty"><span class="cart__empty-mark"></span><b>سلتك فارغة</b><span>ابدأ باختيار أطباقك المفضلة من المنيو.</span>
        <button class="btn btn--primary" type="button" data-close data-goto-menu>تصفّح المنيو</button></div>`;
      return;
    }
    list.innerHTML = cart.map((l) => {
      const p = byId[l.pid], d = describe(l), u = unitPrice(l);
      const meta = [];
      if (d.size) meta.push(`<li>الحجم: <b>${d.size}</b></li>`);
      if (d.extras.length) meta.push(`<li>الإضافات: <b>${d.extras.map((o) => esc(o.label) + (o.price == null ? ' *' : '')).join('، ')}</b></li>`);
      if (d.spice) meta.push(`<li>الحرارة: <b>${d.spice}</b></li>`);
      if (l.notes) meta.push(`<li>ملاحظات: <b>${esc(l.notes)}</b></li>`);
      meta.push(`<li>سعر الوحدة: <b class="num">${fmt(u.v)}</b> ${SAR}</li>`);
      const editable = p.opts.length || p.sizes;
      return `<article class="cl" data-key="${esc(l.key)}">
        <div class="cl__art ${isPhoto(p.image) || !p.image ? 'photo' : ''}">${p.image ? artFor(p) : catThumb(p)}</div>
        <div><div class="cl__top"><span class="cl__name">${esc(p.name)}</span><span class="cl__total"><span class="num">${fmt(u.v * l.qty)}</span> ${SAR}</span></div>
          <ul class="cl__meta">${meta.join('')}</ul>
          <div class="cl__actions">
            <div class="mini-step" role="group" aria-label="كمية ${esc(p.name)}"><button type="button" data-cq="1" aria-label="زيادة">+</button><output>${l.qty}</output><button type="button" data-cq="-1" aria-label="${l.qty === 1 ? 'حذف' : 'نقصان'}">${l.qty === 1 ? '×' : '−'}</button></div>
            ${editable ? '<button type="button" class="link-btn" data-edit>تعديل</button>' : ''}
            <button type="button" class="link-btn link-btn--muted" data-remove>حذف</button>
          </div></div></article>`;
    }).join('');
  }
  function renderDrinkControls() {
    $$('[data-ctl]').forEach((el) => {
      const pid = el.dataset.ctl;
      const plain = cart.find((l) => l.pid === pid && !l.notes);
      el.innerHTML = plain
        ? `<div class="mini-step"><button type="button" data-dq="1" aria-label="زيادة">+</button><output>${plain.qty}</output><button type="button" data-dq="-1" aria-label="نقصان">−</button></div>`
        : `<button type="button" class="mini-add" data-dadd>${plus.replace('<svg', '<svg style="width:18px;height:18px;stroke:currentColor;stroke-width:2.6;fill:none"')} أضف</button>`;
    });
  }

  /* ==========================================================================
     LAYERS + history (back button closes sheets on mobile)
     ========================================================================== */
  const stack = [];
  let lastFocus = null, ignorePop = 0;
  function openLayer(id) {
    const l = $('#' + id);
    if (stack.includes(l)) return;
    lastFocus = document.activeElement;
    l.style.zIndex = 60 + stack.length * 2;
    l.classList.add('open'); l.setAttribute('aria-hidden', 'false');
    stack.push(l); document.body.classList.add('locked');
    try { history.pushState({ khalaf: stack.length }, ''); } catch (e) { /* ignore */ }
    setTimeout(() => { const f = l.querySelector('[data-close].icon-btn, .icon-btn, button'); f && f.focus({ preventScroll: true }); }, 60);
  }
  function closeTop(fromPop) {
    const l = stack.pop(); if (!l) return;
    l.classList.remove('open'); l.setAttribute('aria-hidden', 'true');
    if (!stack.length) document.body.classList.remove('locked');
    if (!fromPop) { ignorePop++; try { history.back(); } catch (e) { ignorePop--; } }
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  window.addEventListener('popstate', () => { if (ignorePop) { ignorePop--; return; } if (stack.length) closeTop(true); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && stack.length) closeTop(); });
  $$('.layer').forEach((l) => l.addEventListener('click', (e) => {
    const c = e.target.closest('[data-close]');
    if (!c) return;
    const goMenu = c.hasAttribute('data-goto-menu');
    while (stack.length && stack[stack.length - 1] !== l) closeTop();
    closeTop();
    if (goMenu) setTimeout(() => $('#menu').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }), 120);
  }));

  /* ==========================================================================
     PRODUCT DETAIL
     ========================================================================== */
  const pd = { p: null, qty: 1, editKey: null };
  const pdEl = $('#pd');

  function buildForm(p, line) {
    const sel = line ? line.sel : {};
    const size = line ? line.size : pd.presetSize || defaultSize(p);
    let h = '';
    if (p.sizes) {
      h += `<fieldset class="og" style="border:0;margin:0;padding:0"><legend class="og__title">الحجم <small>اختيار واحد</small></legend><div class="og__opts">
        ${SIZE_KEYS.map((s) => `<label class="opt opt--size"><input type="radio" name="size" value="${s}" ${p.sizes[s] == null ? 'disabled' : ''} ${s === size ? 'checked' : ''}>
          <span>${C.sizeLabels[s]}<b class="num">${p.sizes[s] == null ? '—' : fmt(p.sizes[s])}</b></span></label>`).join('')}</div></fieldset>`;
    }
    for (const gid of p.opts) {
      const g = C.optionGroups[gid];
      const chosen = [].concat(sel[gid] || (g.type === 'single' && g.default ? [g.default] : []));
      const hint = g.type === 'single' ? 'اختيار واحد' : 'اختياري';
      h += `<fieldset class="og" style="border:0;margin:0;padding:0"><legend class="og__title">${g.title} <small>${hint}</small></legend><div class="og__opts">
        ${g.options.map((o) => `<label class="opt"><input type="${g.type === 'single' ? 'radio' : 'checkbox'}" name="g-${gid}" value="${o.id}" ${chosen.includes(o.id) ? 'checked' : ''}>
          <span>${o.label}${o.price == null ? '<em class="tbd">· السعر عند التأكيد</em>' : o.price > 0 ? `<em>+<span class="num">${fmt(o.price)}</span></em>` : ''}</span></label>`).join('')}</div></fieldset>`;
    }
    h += `<label class="og"><span class="og__title">ملاحظات <small>اختياري</small></span>
      <textarea name="notes" maxlength="200" placeholder="مثال: بدون بصل، تقطيع إضافي…">${line ? esc(line.notes || '') : ''}</textarea></label>`;
    $('#pdForm').innerHTML = h;
  }
  function readForm() {
    const f = $('#pdForm'), p = pd.p, sel = {};
    for (const gid of p.opts) {
      const vals = $$(`[name="g-${gid}"]:checked`, f).map((i) => i.value);
      if (vals.length) sel[gid] = C.optionGroups[gid].type === 'single' ? vals[0] : vals;
    }
    const size = p.sizes ? ($('[name="size"]:checked', f) || {}).value : null;
    return { pid: p.id, size, sel, notes: ($('[name="notes"]', f).value || '').trim(), qty: pd.qty };
  }
  function refreshPD() {
    const l = readForm(), u = unitPrice(l);
    $('#pdUnit').innerHTML = `<span class="num">${fmt(u.v)}</span>`;
    const tot = $('#pdTotal');
    const next = fmt(u.v * pd.qty);
    if (tot.textContent !== next) { tot.textContent = next; tot.classList.remove('tick'); void tot.offsetWidth; tot.classList.add('tick'); }
    $('#pdQty').textContent = pd.qty;
  }

  function openProduct(pid, srcEl, opts = {}) {
    const p = byId[pid]; if (!p) return;
    pd.p = p; pd.qty = opts.line ? opts.line.qty : 1; pd.editKey = opts.line ? opts.line.key : null; pd.presetSize = opts.size || null;
    const vis = $('#pdVisual');
    vis.className = 'pd__visual' + (isPhoto(p.image) ? ' photo' : '') + (p.packshot ? ' packshot' : '') + (!p.image ? ' empty' : '');
    pdEl.classList.toggle('pd--noimg', !p.image);
    vis.innerHTML = artFor(p).replace('loading="lazy"', '');
    $('#pdCat').textContent = catById[p.cat].name;
    $('#pdName').textContent = p.name;
    $('#pdAddLabel').textContent = pd.editKey ? 'تحديث الطلب' : 'أضف للسلة';
    buildForm(p, opts.line);
    refreshPD();
    $('#pdScroll').scrollTop = 0;

    // open + animate (connected transition)
    pdEl.style.transition = 'none';
    openLayer('productLayer');
    void pdEl.offsetWidth;
    const mobile = innerWidth < 900;
    if (!reduced) {
      if (srcEl) flyImage(srcEl, vis, p);
      pdEl.animate(mobile
        ? [{ transform: 'translateY(100%)' }, { transform: 'none' }]
        : [{ transform: 'translateY(30px) scale(.97)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: mobile ? 560 : 520, easing: EASE });
    }
    requestAnimationFrame(() => (pdEl.style.transition = ''));
  }

  function flyImage(srcEl, target, p) {
    const a = srcEl.getBoundingClientRect();
    if (a.bottom < 0 || a.top > innerHeight || a.width < 4) return;
    const b = target.getBoundingClientRect();
    const photo = isPhoto(p.image);
    const clone = document.createElement('div');
    clone.className = 'fly' + (photo ? ' photo' : '');
    clone.innerHTML = srcEl.tagName === 'IMG' ? `<img src="${srcEl.currentSrc || srcEl.src}" alt="" style="object-position:${srcEl.style.objectPosition || '50% 50%'};object-fit:${getComputedStyle(srcEl).objectFit}">` : srcEl.innerHTML;
    const st = getComputedStyle(srcEl).transform;
    const srcRot = st && st !== 'none' ? st : 'none';
    document.body.appendChild(clone);
    target.style.opacity = '0';
    srcEl.style.visibility = 'hidden';
    const anim = clone.animate([
      { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', borderRadius: photo ? '28px' : '0px', transform: srcRot },
      { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px', borderRadius: '0px', transform: 'none' },
    ], { duration: 520, easing: EASE, fill: 'forwards' });
    anim.onfinish = () => { target.style.opacity = ''; clone.remove(); srcEl.style.visibility = ''; };
  }

  function closeProduct() { if (stack[stack.length - 1] === $('#productLayer')) closeTop(); }

  $('#pdForm').addEventListener('change', refreshPD);
  $('#pdForm').addEventListener('input', (e) => { if (e.target.name === 'notes') refreshPD(); });
  $$('#pd [data-qty]').forEach((b) => b.addEventListener('click', () => { pd.qty = Math.max(1, Math.min(99, pd.qty + Number(b.dataset.qty))); refreshPD(); }));
  $('#pdAdd').addEventListener('click', (e) => {
    const l = readForm();
    if (pd.p.sizes && !l.size) { toast('اختر الحجم أولًا'); return; }
    const editing = pd.editKey;
    addLine(l, editing);
    flyDot(e.currentTarget);
    toast(editing ? 'تم تحديث الطلب' : `أُضيف ${pd.p.name} إلى السلة`);
    closeProduct();
  });

  // swipe-down to close (mobile)
  (function swipe() {
    let y0 = null, dy = 0;
    const zone = $('.pd__stage');
    const grab = $('.pd__grab');
    const start = (e) => { if (innerWidth >= 900) return; y0 = e.touches[0].clientY; dy = 0; pdEl.style.transition = 'none'; };
    const move = (e) => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); pdEl.style.transform = `translateY(${dy}px)`; };
    const end = () => {
      if (y0 == null) return; y0 = null; pdEl.style.transition = ''; pdEl.style.transform = '';
      if (dy > 110) closeProduct();
    };
    [zone, grab].forEach((z) => { z.addEventListener('touchstart', start, { passive: true }); z.addEventListener('touchmove', move, { passive: true }); z.addEventListener('touchend', end); });
  })();

  /* ==========================================================================
     CART interactions
     ========================================================================== */
  function openCart() { openLayer('cartLayer'); }
  $('#cartBar').addEventListener('click', openCart);
  $('#cartBtnTop').addEventListener('click', openCart);
  $('#cartList').addEventListener('click', (e) => {
    const art = e.target.closest('.cl'); if (!art) return;
    const key = art.dataset.key, l = cart.find((x) => x.key === key); if (!l) return;
    const q = e.target.closest('[data-cq]');
    if (q) { setQty(key, l.qty + Number(q.dataset.cq)); return; }
    if (e.target.closest('[data-remove]')) {
      art.classList.add('out');
      setTimeout(() => setQty(key, 0), reduced ? 0 : 320);
      return;
    }
    if (e.target.closest('[data-edit]')) openProduct(l.pid, null, { line: { ...l } });
  });

  /* ---------------- drinks quick add ---------------- */
  $('#menu').addEventListener('click', (e) => {
    const card = e.target.closest('[data-drink]');
    if (!card) return;
    const pid = card.dataset.drink;
    if (e.target.closest('[data-dadd]')) { addLine({ pid, size: null, sel: {}, notes: '', qty: 1 }); flyDot(e.target.closest('[data-dadd]')); toast(`أُضيف ${byId[pid].name}`); }
    const dq = e.target.closest('[data-dq]');
    if (dq) { const l = cart.find((x) => x.pid === pid && !x.notes); if (l) { setQty(l.key, l.qty + Number(dq.dataset.dq)); if (Number(dq.dataset.dq) > 0) bump(); } }
  });

  /* ---------------- WhatsApp ---------------- */
  function buildMessage() {
    const lines = [`مرحبًا، أرغب في الطلب من ${C.brand.name}:`, ''];
    cart.forEach((l, i) => {
      const p = byId[l.pid], d = describe(l), u = unitPrice(l);
      lines.push(`${i + 1}) ${p.name}`);
      if (d.size) lines.push(`- الحجم: ${d.size}`);
      lines.push(`- الكمية: ${l.qty}`);
      if (p.opts.some((g) => g !== 'spice')) lines.push(`- الإضافات: ${d.extras.length ? d.extras.map(extraLabel).join('، ') : 'بدون'}`);
      if (d.hasSpice) lines.push(`- الحرارة: ${d.spice || 'عادي'}`);
      if (l.notes) lines.push(`- ملاحظات: ${l.notes}`);
      lines.push(`- السعر: ${fmt(u.v * l.qty)} ${CUR}`);
      lines.push('');
    });
    const t = totals();
    lines.push(`الإجمالي: ${fmt(t.sub)} ${CUR}`);
    if (t.unpriced) lines.push('(بعض الإضافات يُحدَّد سعرها عند التأكيد)');
    return lines.join('\n');
  }
  const waURL = () => `https://wa.me/${C.brand.whatsappNumber || ''}?text=${encodeURIComponent(buildMessage())}`;
  $('#checkoutBtn').addEventListener('click', (e) => {
    if (!cart.length) { e.preventDefault(); toast('السلة فارغة — أضف منتجًا أولًا'); return; }
    const url = waURL();
    e.currentTarget.href = url; $('#waReopen').href = url; // plain link: works in every browser & in-app viewer
    setTimeout(() => openLayer('waLayer'), 250);
  });
  $('#waClear').addEventListener('click', () => {
    cart = []; saveCart(); updateCartUI();
    while (stack.length) closeTop();
    toast('تم تفريغ السلة');
  });
  window.SHAGHAF_buildMessage = buildMessage; // exposed for testing

  /* ==========================================================================
     MENU interactions
     ========================================================================== */
  function trigger(el, e) {
    const pid = el.dataset.open, p = byId[pid];
    const ref = el.dataset.ref ? document.getElementById(el.dataset.ref) : null;
    if (ref && ref.id === 'media-pizza') selectPizza(pid);
    // connected transition only when the visible photo is this product's photo
    let src = null;
    if (ref) {
      const cur = ref.querySelector('.xf.is-on');
      if (cur && p.image && cur.getAttribute('src') === p.image) src = cur;
    }
    openProduct(pid, src, { size: el.dataset.size });
    e && e.stopPropagation();
  }
  $('#menu').addEventListener('click', (e) => {
    const el = e.target.closest('[data-open]');
    if (el) trigger(el, e);
  });
  $('#menu').addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-open][role="button"]')) { e.preventDefault(); trigger(e.target, e); }
  });

  /* ---------------- pizza: crossfade + coordinated text (no rotation) ---------------- */
  let pzCurrent = null;
  function selectPizza(pid) {
    if (pid === pzCurrent) return;
    pzCurrent = pid;
    const p = byId[pid], m = $('#media-pizza'); if (!m) return;
    swapText($('[data-pz-name]', m), esc(p.name));
    swapText($('[data-pz-sizes]', m), pzSizes(p));
    $$('.row--pz.is-active').forEach((r) => r.classList.remove('is-active'));
    const r = $(`.row--pz[data-pz="${pid}"]`); r && r.classList.add('is-active');
  }

  /* ---------------- rows drive the section photo (desktop) ---------------- */
  const desktop = () => innerWidth >= 900;
  function rowFocus(r) {
    if (r.classList.contains('row--pz')) { selectPizza(r.dataset.pz); return; }
    const sec = r.closest('.cat'), m = sec && $('[data-media]', sec);
    const img = r.dataset.img;
    if (m && isPhoto(img)) setMedia(m, img, byId[r.dataset.open].name);
  }
  let lastRow = null;
  $('#menu').addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.target.closest('.row'); if (!r || r === lastRow) return;
    lastRow = r; rowFocus(r);
  });
  $('#menu').addEventListener('pointerleave', () => { lastRow = null; }, true);
  $('#menu').addEventListener('focusin', (e) => { const r = e.target.closest('.row'); if (r) rowFocus(r); });



  /* ---------------- micro feedback ---------------- */
  function bump() { ['#cartBar', '#cartBtnTop'].forEach((s) => { const b = $(s); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }); }
  function flyDot(from) {
    bump();
    if (reduced || !from) return;
    const target = innerWidth >= 900 ? $('#cartBtnTop') : $('#cartBar');
    const a = from.getBoundingClientRect(), b = target.getBoundingClientRect();
    const d = document.createElement('span'); d.className = 'fly-dot';
    d.style.left = a.left + a.width / 2 - 10 + 'px'; d.style.top = a.top + a.height / 2 - 10 + 'px';
    document.body.appendChild(d);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    d.animate([
      { transform: 'translate(0,0) rotate(45deg) scale(1)', opacity: 1 },
      { transform: `translate(${dx * .5}px, ${dy * .5 - 120}px) rotate(225deg) scale(1.2)`, opacity: 1, offset: .55 },
      { transform: `translate(${dx}px, ${dy}px) rotate(405deg) scale(.4)`, opacity: .2 },
    ], { duration: 700, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => d.remove();
  }
  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2000); }

  /* ==========================================================================
     NAV, SCROLL, REVEAL
     ========================================================================== */
  function initNav() {
    const track = $('#catnavTrack'), pill = $('.catnav__pill', track);
    let active = null, lock = 0;
    const setActive = (id, scrollChip) => {
      const chip = $(`[data-go="${id}"]`, track); if (!chip || chip === active) return;
      active && active.classList.remove('is-active');
      chip.classList.add('is-active'); active = chip;
      pill.style.width = chip.offsetWidth + 'px';
      pill.style.transform = `translateX(${chip.offsetLeft}px)`;
      if (scrollChip) {
        const cr = chip.getBoundingClientRect(), tr = track.getBoundingClientRect();
        track.scrollBy({ left: (cr.left + cr.width / 2) - (tr.left + tr.width / 2), behavior: reduced ? 'auto' : 'smooth' });
      }
    };
    track.addEventListener('click', (e) => {
      const c = e.target.closest('[data-go]'); if (!c) return;
      setActive(c.dataset.go, true); lock = Date.now();
      $('#cat-' + c.dataset.go).scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    });
    const io = new IntersectionObserver((entries) => {
      if (Date.now() - lock < 900) return;
      entries.forEach((en) => { if (en.isIntersecting) setActive(en.target.dataset.cat, true); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    $$('.cat').forEach((s) => io.observe(s));
    setActive(cats[0].id, false);
    addEventListener('resize', () => { if (active) { pill.style.width = active.offsetWidth + 'px'; pill.style.transform = `translateX(${active.offsetLeft}px)`; } });
    document.fonts && document.fonts.ready.then(() => { if (active) { pill.style.width = active.offsetWidth + 'px'; pill.style.transform = `translateX(${active.offsetLeft}px)`; } });
  }

  function initReveal() {
    const els = $$('.reveal, .io, .stagger');
    if (!('IntersectionObserver' in window) || reduced) { els.forEach((e) => e.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -40px 0px', threshold: 0 });
    els.forEach((e) => io.observe(e));
  }

  $$('[data-go-link]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault(); const chip = $(`#catnavTrack [data-go="${a.dataset.goLink}"]`); chip && chip.click();
  }));

  /* ---------------- scroll-linked motion (transform/opacity only, rAF, visible elements only) ---------------- */
  function initScrollMotion() {
    if (reduced) return;
    const heroEl = $('.hero'), copy = $('[data-hero-copy]'), heroBg = $('.hero__bg');
    const frames = $$('.cat .media--gallery').map((m) => ({ m, stack: $('.media__stack', m) }));
    const nums = $$('.cat-head__no');
    const live = new Set();
    const io = new IntersectionObserver((es) => es.forEach((en) => (en.isIntersecting ? live.add(en.target) : live.delete(en.target))), { rootMargin: '10% 0px' });
    frames.forEach((f) => io.observe(f.m)); nums.forEach((n) => io.observe(n)); io.observe(heroEl);
    let ticking = false;
    const run = () => {
      ticking = false;
      const vh = innerHeight, y = scrollY;
      if (live.has(heroEl)) {
        const t = Math.min(1, y / (vh * 0.9));
        copy.style.transform = `translate3d(0, ${(y * 0.22).toFixed(1)}px, 0)`;
        copy.style.opacity = (1 - t * 1.1).toFixed(3);
        heroBg.style.transform = `translate3d(0, ${(y * 0.32).toFixed(1)}px, 0) scale(${(1 + t * 0.05).toFixed(4)})`;
      }
      // read all positions first, then write (no layout thrashing)
      const fr = frames.filter((f) => live.has(f.m)).map((f) => [f, f.m.getBoundingClientRect()]);
      const nr = nums.filter((n) => live.has(n)).map((n) => [n, n.getBoundingClientRect()]);
      fr.forEach(([f, r]) => {
        const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
        f.stack.style.transform = `translate3d(0, ${(p * -5).toFixed(2)}%, 0)`;
      });
      nr.forEach(([n, r]) => {
        const p = Math.max(-1, Math.min(1, (r.top - vh / 2) / vh));
        n.style.transform = `translate3d(0, ${(p * 22).toFixed(1)}px, 0)`;
      });
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
    addEventListener('resize', run, { passive: true });
    run();
  }

  function initScroll() {
    const bar = $('#topbar');
    let ticking = false;
    const onScroll = () => {
      ticking = false;
      bar.classList.toggle('is-solid', scrollY > 40);
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
    $('#exploreBtn').addEventListener('click', (e) => { e.preventDefault(); $('#menu').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); });
  }

  /* ==========================================================================
     THEME
     ========================================================================== */
  function setTheme(t, btn) {
    const apply = () => {
      root.setAttribute('data-theme', t);
      store.set('khalaf-theme', t);
      $('meta[name="theme-color"]').setAttribute('content', t === 'dark' ? '#170A05' : '#F5EAD3');
    };
    if (!document.startViewTransition || reduced || !btn) { apply(); return; }
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(apply);
    vt.ready.then(() => {
      root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] },
        { duration: 460, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
  }
  $('#themeToggle').addEventListener('click', (e) => setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', e.currentTarget));
  $('meta[name="theme-color"]').setAttribute('content', root.getAttribute('data-theme') === 'dark' ? '#1A0610' : '#FBF4EA');

  /* ---------------- boot ---------------- */
  render();
  updateCartUI();
  initNav();
  initReveal();
  initScroll();
  initGalleries();
  initScrollMotion();
  pzCurrent = cats[0].items[0].id;
})();
