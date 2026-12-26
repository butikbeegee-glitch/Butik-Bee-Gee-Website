// Butik Bee Gee shop - shared code for shop.html, product.html and cart.html.
// Talks to Supabase (live) or to sample data (demo). Prices are ALWAYS worked out by the database,
// never in this file - this file only displays what the database returns.
(function () {
  'use strict';
  const C = window.SHOP_CONFIG;
  const LIVE = !!C.FUNCTIONS_URL;

  const COUNTRIES = [
    ['MY', 'Malaysia'], ['SG', 'Singapore'], ['ID', 'Indonesia'], ['TH', 'Thailand'], ['BN', 'Brunei'],
    ['AU', 'Australia'], ['US', 'United States'], ['GB', 'United Kingdom'], ['CN', 'China'], ['CA', 'Canada'],
    ['XX', 'Other countries (shown in USD)']
  ];
  const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', '2L', '3L', '4L', '5L', '6L'];

  // ---------- tiny helpers ----------
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const mem = {};
  const store = {
    get(k) { try { const v = localStorage.getItem(k); return v === null ? (mem[k] ?? null) : v; } catch (e) { return mem[k] ?? null; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { /* private mode: keep in memory */ } },
    json(k, d) { try { return JSON.parse(store.get(k)) ?? d; } catch (e) { return d; } }
  };

  function sessionId() {
    let s = store.get('bbg_session');
    if (!s || s.length < 16) {
      const a = new Uint8Array(16);
      (window.crypto || window.msCrypto).getRandomValues(a);
      s = Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
      store.set('bbg_session', s);
    }
    return s;
  }

  function fmt(price, symbol, decimals) {
    if (price == null) return null;
    const d = decimals == null ? 0 : decimals;
    return (symbol || '') + Number(price).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  function photoUrl(name) {
    if (!name) return null;
    name = String(name);
    if (/^https:\/\//i.test(name)) return name;
    const clean = name.replace(/^\/+/, '').split('/').filter((p) => p && p !== '..' && p !== '.').map(encodeURIComponent).join('/');
    return C.PHOTO_FOLDER + clean;
  }
  function phHtml(label) { return '<div class="ph"><b>BBG</b><small>' + esc(label || 'Photo coming soon') + '</small></div>'; }
  // put a photo in `box`; show the placeholder if there is no photo or it fails to load
  function setPhoto(box, name, alt) {
    const url = photoUrl(name);
    if (!url) { box.innerHTML = phHtml(); return; }
    const img = new Image();
    img.alt = alt || '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.onerror = () => { box.innerHTML = phHtml(); };
    img.src = url;
    box.innerHTML = '';
    box.appendChild(img);
  }

  const waLink = (text) => 'https://wa.me/' + C.WHATSAPP_NUMBER + (text ? '?text=' + encodeURIComponent(text) : '');

  // ---------- country ----------
  function detectCountry() {
    const codes = COUNTRIES.map((c) => c[0]);
    try {
      const langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
      for (const l of langs) {
        const m = /[-_]([A-Za-z]{2})$/.exec(l || '');
        if (m) { const r = m[1].toUpperCase(); return codes.includes(r) ? r : 'XX'; }
      }
    } catch (e) { /* ignore */ }
    return 'MY';
  }
  function getCountry() {
    const c = store.get('bbg_country');
    return c && COUNTRIES.some((x) => x[0] === c) ? c : detectCountry();
  }
  function setCountry(c) { store.set('bbg_country', c); }

  // ---------- data layer ----------
  // Everything goes through our own functions (shop-api, create-checkout). No database key is ever in the browser.
  async function call(fn, body) {
    const r = await fetch(C.FUNCTIONS_URL.replace(/\/$/, '') + '/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    const data = await r.json().catch(() => null);
    if (!data || (!r.ok && !('ok' in data))) throw new Error('Shop is unavailable right now (' + r.status + '). Please try again.');
    return data;
  }
  const rpc = (action, body) => call('shop-api', Object.assign({ action }, body));

  // --- demo mode: same answers the database would give, kept in this browser only ---
  const demoState = () => store.json('bbg_demo', { holds: {}, orders: [] });
  const demoSave = (s) => store.set('bbg_demo', JSON.stringify(s));
  function demoPrune(s) {
    const now = Date.now();
    Object.keys(s.holds).forEach((k) => { if (s.holds[k] < now) delete s.holds[k]; });
    return s;
  }
  function demoRows(country) {
    const D = window.DEMO, s = demoPrune(demoState());
    const [zone, cur] = D.countries[country] ? D.countries[country] : ['ROW', 'USD'];
    const cc = D.currencies[cur];
    return D.products.map((p) => {
      const rule = (D.rules[zone] || D.rules.ROW)[p.cls];
      const price = Math.round(((p.price + rule[0]) * cc.rate) / cc.round) * cc.round;
      const ship = Math.round((rule[1] * cc.rate) / cc.round) * cc.round;
      return { product_id: p.id, product_code: p.code, name: p.name, category: p.cat, size: p.size, variation: null,
        description: p.desc, photos: p.photos, measurements: p.meas, available: p.stock > 0 && !s.holds[p.id],
        price, currency: cur, symbol: cc.symbol, decimals: cc.decimals, ship_fee: ship };
    });
  }

  const api = {
    async catalog(country) {
      if (!LIVE) return demoRows(country);
      return rpc('catalog', { country });
    },
    async reserve(productId) {
      if (!LIVE) {
        const s = demoPrune(demoState());
        const p = window.DEMO.products.find((x) => x.id === productId);
        if (!p || p.stock < 1) return { ok: false, reason: 'unavailable' };
        if (s.holds[productId]) { return { ok: true, existing: true, expires_at: new Date(s.holds[productId]).toISOString() }; }
        s.holds[productId] = Date.now() + C.HOLD_MINUTES * 60000;
        demoSave(s);
        return { ok: true, expires_at: new Date(s.holds[productId]).toISOString() };
      }
      return rpc('reserve', { product_id: productId, session: sessionId(), minutes: C.HOLD_MINUTES });
    },
    async release(productId) {
      if (!LIVE) { const s = demoState(); delete s.holds[productId]; demoSave(s); return { ok: true }; }
      return rpc('release', { product_id: productId, session: sessionId() });
    },
    async myHolds() {
      if (!LIVE) { const s = demoPrune(demoState()); demoSave(s); return Object.keys(s.holds).map((k) => ({ product_id: k, expires_at: new Date(s.holds[k]).toISOString() })); }
      return rpc('holds', { session: sessionId() });
    },
    // asks our payment function for a Stripe page for this order; returns {ok,url} (live mode only)
    async checkout(orderId) {
      if (!LIVE) return { ok: false, reason: 'demo' };
      return call('create-checkout', { order_id: orderId }).catch(() => ({ ok: false, reason: 'server_error' }));
    },
    async createOrder(country, customer) {
      if (!LIVE) {
        const held = await api.myHolds();
        if (!held.length) return { ok: false, reason: 'empty' };
        const rows = demoRows(country).filter((r) => held.some((h) => h.product_id === r.product_id));
        const sub = rows.reduce((a, r) => a + r.price, 0);
        const ship = Math.max.apply(null, rows.map((r) => r.ship_fee));
        const o = { ok: true, order_id: 'DEMO-' + Math.random().toString(36).slice(2, 8).toUpperCase(), currency: rows[0].currency,
          symbol: rows[0].symbol, decimals: rows[0].decimals, subtotal: sub, shipping: ship, total: sub + ship,
          items: rows.map((r) => ({ product_id: r.product_id, name: r.name, size: r.size, price: r.price })) };
        return o;
      }
      return rpc('order', { session: sessionId(), country, customer });
    }
  };

  // ---------- cart (what this visitor currently holds) ----------
  function localCart() {
    const now = Date.now();
    return store.json('bbg_cart', []).filter((c) => new Date(c.expires_at).getTime() > now);
  }
  function saveCart(list) { store.set('bbg_cart', JSON.stringify(list)); updateBadge(); }
  async function syncCart() {
    try { const list = await api.myHolds(); saveCart(list); return list; }
    catch (e) { return localCart(); }
  }
  function updateBadge() {
    const n = localCart().length;
    $$('.cart-count').forEach((b) => { b.textContent = n; b.classList.toggle('on', n > 0); b.setAttribute('aria-label', n + ' in cart'); });
  }

  // ---------- grouping: one card per design, with its sizes ----------
  function sizeRank(s) { const i = SIZE_ORDER.indexOf(String(s).toUpperCase()); return i === -1 ? (isNaN(parseFloat(s)) ? 100 : parseFloat(s)) : i - 50; }
  function group(rows) {
    const map = new Map();
    rows.forEach((r) => {
      const key = r.product_code || r.product_id;
      if (!map.has(key)) map.set(key, { code: key, name: r.name, category: r.category || 'Other', rows: [] });
      map.get(key).rows.push(r);
    });
    const list = Array.from(map.values());
    list.forEach((g) => {
      g.rows.sort((a, b) => sizeRank(a.size) - sizeRank(b.size));
      g.availableCount = g.rows.filter((r) => r.available).length;
      g.photos = [].concat(...g.rows.map((r) => r.photos || [])).filter((v, i, a) => v && a.indexOf(v) === i);
      g.description = (g.rows.find((r) => r.description) || {}).description || '';
      g.measurements = (g.rows.find((r) => r.measurements) || {}).measurements || '';
      const priced = g.rows.filter((r) => r.price != null);
      const pool = priced.filter((r) => r.available).length ? priced.filter((r) => r.available) : priced;
      g.minPrice = pool.length ? Math.min.apply(null, pool.map((r) => r.price)) : null;
      g.maxPrice = pool.length ? Math.max.apply(null, pool.map((r) => r.price)) : null;
      g.ref = pool[0] || g.rows[0];
    });
    return list;
  }
  const priceText = (g) => {
    if (g.minPrice == null) return null;
    const a = fmt(g.minPrice, g.ref.symbol, g.ref.decimals);
    return g.maxPrice > g.minPrice ? 'from ' + a : a;
  };

  // ---------- page chrome ----------
  function logoHtml(cls) {
    return '<img src="' + esc(C.LOGO_FILE) + '" alt="Butik Bee Gee" class="' + (cls || '') + '" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{textContent:\'BUTIK BEE GEE\'}))">';
  }
  function chrome(active) {
    const home = C.HOME_PAGE;
    document.body.insertAdjacentHTML('afterbegin',
      (LIVE ? '' : '<div class="demo-banner" role="note"><strong>Prototype:</strong> sample products and sample prices only. Nothing here is real and nothing is saved on a server.</div>') +
      '<nav aria-label="Main">' +
      '<a class="nav-logo" href="' + esc(home) + '">' + logoHtml() + '</a>' +
      '<button class="nav-hamburger" id="navToggle" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>' +
      '<div class="nav-links" id="navLinks">' +
      '<a href="' + esc(home) + '">Home</a>' +
      '<a href="shop.html"' + (active === 'shop' ? ' class="active" aria-current="page"' : '') + '>Shop</a>' +
      '<a href="' + esc(home) + '#about">About</a>' +
      '<a href="' + esc(home) + '#gallery">Gallery</a>' +
      '<a href="' + esc(home) + '#visit">Visit Us</a>' +
      '<a class="nav-cart' + (active === 'cart' ? ' active' : '') + '" href="cart.html"' + (active === 'cart' ? ' aria-current="page"' : '') + '>Cart <span class="cart-count" aria-live="polite"></span></a>' +
      '</div></nav>');
    document.body.insertAdjacentHTML('beforeend',
      '<footer><div class="footer-logo">' + logoHtml() + '</div>' +
      '<p class="footer-tagline">Elegant Inheritance &middot; 传承优雅</p>' +
      '<div class="footer-links"><a href="' + esc(home) + '">Home</a><a href="shop.html">Shop</a><a href="' + esc(home) + '#visit">Visit us</a><a href="' + esc(waLink()) + '" target="_blank" rel="noopener">WhatsApp</a></div>' +
      '<p class="footer-copy">&copy; Butik Bee Gee. Handcrafted heritage fashion.</p></footer>');
    const t = $('#navToggle'), l = $('#navLinks');
    t.addEventListener('click', () => { const o = t.classList.toggle('open'); l.classList.toggle('open', o); t.setAttribute('aria-expanded', o); });
    updateBadge();
  }
  function whatsappFloat(text, label) {
    document.body.insertAdjacentHTML('beforeend',
      '<a class="wa-float" id="waFloat" href="' + esc(waLink(text)) + '" target="_blank" rel="noopener" aria-label="Ask us on WhatsApp"><i class="ti ti-brand-whatsapp"></i><span>' + esc(label || 'Ask us on WhatsApp') + '</span></a>');
  }
  function countrySelect(id) {
    const cur = getCountry();
    return '<select id="' + id + '" aria-label="Ship to country">' +
      COUNTRIES.map((c) => '<option value="' + c[0] + '"' + (c[0] === cur ? ' selected' : '') + '>' + esc(c[1]) + '</option>').join('') + '</select>';
  }

  // countdown for holds: calls onExpire when a timer reaches zero
  function startTimers(root, onExpire) {
    function tick() {
      let expired = false;
      $$('.hold-timer', root).forEach((el) => {
        const left = new Date(el.dataset.exp).getTime() - Date.now();
        if (left <= 0) { expired = true; el.textContent = 'Hold ended'; return; }
        const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
        el.textContent = 'Held for you: ' + m + ':' + String(s).padStart(2, '0');
        el.classList.toggle('low', left < 120000);
      });
      if (expired && onExpire) { clearInterval(iv); onExpire(); }
    }
    const iv = setInterval(tick, 1000); tick();
    return () => clearInterval(iv);
  }

  window.Shop = { C, LIVE, COUNTRIES, esc, $, $$, fmt, getCountry, setCountry, api, localCart, saveCart, syncCart, updateBadge,
    group, priceText, setPhoto, phHtml, waLink, chrome, whatsappFloat, countrySelect, startTimers, sessionId };
})();
