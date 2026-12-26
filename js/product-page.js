(function () {
  const S = window.Shop, $ = S.$, esc = S.esc;
  S.chrome('shop'); S.whatsappFloat('Hi Butik Bee Gee, I have a question about a piece.');
  const code = new URLSearchParams(location.search).get('code');
  let g = null, sel = null;
  async function load() {
    try {
      const rows = (await S.api.catalog(S.getCountry())).filter((r) => (r.product_code || r.product_id) === code);
      if (!rows.length) throw new Error('missing');
      g = S.group(rows)[0];
    } catch (e) { $('#pdp').innerHTML = '<div class="empty">We could not find this piece. <a class="link-small" href="shop.html">Back to shop</a></div>'; return; }
    document.title = g.name + ' | Butik Bee Gee';
    const first = g.rows.find((r) => r.available); sel = first ? first.product_id : null;
    draw();
  }
  function row() { return g.rows.find((r) => r.product_id === sel); }
  function draw() {
    const r = row() || g.rows[0], p = r.price != null ? S.fmt(r.price, r.symbol, r.decimals) : null;
    const ship = r.ship_fee != null ? S.fmt(r.ship_fee, r.symbol, r.decimals) : null;
    const photos = g.photos.length ? g.photos : [null];
    $('#pdp').innerHTML = '<div class="pdp"><div><div class="gallery-main" id="main"></div><div class="thumbs" id="thumbs"></div></div>' +
      '<div class="pdp-info"><span class="card-cat">' + esc(g.category) + '</span><h1>' + esc(g.name) + '</h1>' +
      '<div class="pdp-price">' + (p ? esc(p) : '<small>Price on request</small>') + (p ? ' <small>' + esc(r.currency) + '</small>' : '') + '</div>' +
      '<div class="muted" style="font-size:.78rem">Ship to ' + esc((S.COUNTRIES.find((c) => c[0] === S.getCountry()) || [])[1]) + '. <a class="link-small" href="shop.html">Change</a></div>' +
      '<span class="field-label" id="szl">Size</span><div class="size-pick" role="group" aria-labelledby="szl">' +
      g.rows.map((x) => '<button class="size-btn" data-id="' + esc(x.product_id) + '" aria-pressed="' + (x.product_id === sel) + '"' + (x.available ? '' : ' disabled aria-label="' + esc(x.size) + ' sold out"') + '>' + esc(x.size) + '</button>').join('') + '</div>' +
      '<div class="pdp-actions"><button class="btn btn-block" id="add"' + (sel && p ? '' : ' disabled') + '>' + (sel ? (p ? 'Add to cart' : 'Price on request') : 'Sold out') + '</button>' +
      '<a class="btn btn-outline btn-block" target="_blank" rel="noopener" href="' + esc(S.waLink('Hi Butik Bee Gee, I have a question about ' + g.name + ' (' + g.code + ').')) + '">Ask about this piece</a></div>' +
      '<div class="msg" id="msg" role="status"></div>' +
      (g.description ? '<p class="desc">' + esc(g.description) + '</p>' : '') +
      '<div class="facts">' + (g.measurements ? '<div><i class="ti ti-ruler-2"></i><p><b>Measurements</b><br><span style="white-space:pre-line">' + esc(g.measurements) + '</span></p></div>' : '') +
      '<div><i class="ti ti-truck-delivery"></i><p><b>Shipping</b><br><span>' + (ship ? 'From ' + esc(ship) + ' per order, shown again at checkout.' : 'Shipping fee shown at checkout.') + '</span></p></div>' +
      '<div><i class="ti ti-clock-hour-4"></i><p><b>One piece per size</b><br><span>Adding to cart holds it for you for ' + S.C.HOLD_MINUTES + ' minutes.</span></p></div></div></div></div>';
    S.setPhoto($('#main'), photos[0], g.name);
    if (photos.length > 1) $('#thumbs').innerHTML = photos.map((u, i) => '<button class="thumb" data-i="' + i + '" aria-label="Photo ' + (i + 1) + '" aria-current="' + (i === 0) + '"></button>').join('');
    S.$$('.thumb').forEach((b) => S.setPhoto(b, photos[b.dataset.i], ''));
    S.$$('.thumb').forEach((b) => b.addEventListener('click', () => { S.setPhoto($('#main'), photos[b.dataset.i], g.name); S.$$('.thumb').forEach((x) => x.setAttribute('aria-current', x === b)); }));
    S.$$('.size-btn').forEach((b) => b.addEventListener('click', () => { sel = b.dataset.id; draw(); }));
    const add = $('#add'); if (add) add.addEventListener('click', onAdd);
  }
  async function onAdd() {
    const btn = $('#add'), m = $('#msg'); btn.disabled = true; btn.textContent = 'Holding\u2026';
    try {
      const r = await S.api.reserve(sel);
      if (!r || r.ok === false) { m.innerHTML = '<div class="notice warn">Sorry, someone else just took this one.</div>'; await load(); return; }
      await S.syncCart();
      m.innerHTML = '<div class="notice good">Held for you for ' + S.C.HOLD_MINUTES + ' minutes. <a class="link-small" href="cart.html">View cart</a></div>';
      btn.textContent = 'In your cart';
    } catch (e) { m.innerHTML = '<div class="notice err">' + esc(e.message) + '</div>'; btn.disabled = false; btn.textContent = 'Add to cart'; }
  }
  S.syncCart(); load();
})();
