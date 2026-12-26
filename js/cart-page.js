(function () {
  const S = window.Shop, $ = S.$, esc = S.esc;
  S.chrome('cart'); S.whatsappFloat('Hi Butik Bee Gee, I need help with my order.');
  let items = [], stopTimers = null, flash = '', formOpen = false, details = {};
  async function load() {
    const holds = await S.syncCart();
    let rows = [];
    try { if (holds.length) rows = await S.api.catalog(S.getCountry()); }
    catch (e) {
      if (stopTimers) stopTimers();
      $('#cart').innerHTML = '<div class="empty"><p>We could not load your cart. Please check your internet connection.</p><p style="margin-top:1rem"><button class="btn" id="retry">Try again</button></p></div>';
      $('#retry').addEventListener('click', load); return;
    }
    items = holds.map((h) => ({ h, r: rows.find((x) => x.product_id === h.product_id) })).filter((x) => x.r);
    draw();
  }
  function draw() {
    if (stopTimers) stopTimers();
    const alertHtml = flash ? '<div class="notice err" style="margin-bottom:1rem" role="alert">' + esc(flash) + '</div>' : '';
    flash = '';
    if (!items.length) { formOpen = false; $('#cart').innerHTML = alertHtml + '<div class="empty"><p>Your cart is empty.</p><p style="margin-top:1rem"><a class="btn" href="shop.html">Browse the shop</a></p></div>'; return; }
    const r0 = items[0].r, sub = items.reduce((a, x) => a + (x.r.price || 0), 0), ship = Math.max.apply(null, items.map((x) => x.r.ship_fee || 0));
    const f = (v) => S.fmt(v, r0.symbol, r0.decimals);
    $('#cart').innerHTML = alertHtml + '<div class="cart-layout"><div id="lines">' + items.map((x) =>
      '<div class="cart-line"><div class="thumbbox" data-p="' + esc((x.r.photos || [])[0] || '') + '"></div><div><h3>' + esc(x.r.name) + '</h3><div class="meta">Size ' + esc(x.r.size) + '</div><div class="hold-timer" data-exp="' + esc(x.h.expires_at) + '"></div></div>' +
      '<div class="right"><div class="price" style="padding:0">' + esc(f(x.r.price)) + '</div><button class="remove" data-id="' + esc(x.r.product_id) + '">Remove</button></div></div>').join('') + '</div>' +
      '<aside class="summary" id="sum"><h2>Order summary</h2>' +
      '<div class="sum-row"><span>Items</span><span>' + esc(f(sub)) + '</span></div><div class="sum-row"><span>Shipping to ' + esc((S.COUNTRIES.find((c) => c[0] === S.getCountry()) || [])[1]) + '</span><span>' + esc(f(ship)) + '</span></div>' +
      '<div class="sum-row total"><span>Total</span><span>' + esc(f(sub + ship)) + '</span></div>' +
      '<p class="muted" style="font-size:.74rem;margin:.4rem 0 1rem">Final amounts are confirmed by our system when you continue.</p>' +
      '<button class="btn btn-block" id="go">Continue to details</button></aside></div>';
    S.$$('.thumbbox').forEach((b) => S.setPhoto(b, b.dataset.p, ''));
    stopTimers = S.startTimers($('#cart'), () => { flash = 'The hold on a piece in your cart has ended. If it is still in the shop, you can add it again.'; load(); });
    S.$$('.remove').forEach((b) => b.addEventListener('click', async () => { b.disabled = true; await S.api.release(b.dataset.id); load(); }));
    $('#go').addEventListener('click', form);
    if (formOpen) form();
  }
  function form() {
    formOpen = true;
    $('#sum').innerHTML = '<h2>Your details</h2><form id="f" novalidate><div class="form-grid">' +
      '<div class="full"><label for="n">Full name</label><input id="n" type="text" autocomplete="name" required></div>' +
      '<div><label for="e">Email</label><input id="e" type="email" autocomplete="email" required></div>' +
      '<div><label for="p">Phone</label><input id="p" type="tel" autocomplete="tel" required></div>' +
      '<div class="full"><label for="a">Delivery address</label><textarea id="a" rows="3" autocomplete="street-address" required></textarea></div>' +
      '<div><label for="c">City</label><input id="c" type="text" autocomplete="address-level2" required></div>' +
      '<div><label for="z">Postcode</label><input id="z" type="text" autocomplete="postal-code" required></div></div>' +
      '<div id="err" role="alert" style="margin-top:.8rem"></div>' +
      '<button class="btn btn-block" style="margin-top:1rem" type="submit">Review and pay</button></form>';
    // keep what was typed (in this tab only) in case the cart has to refresh
    S.$$('#f input, #f textarea').forEach((el) => { el.value = details[el.id] || ''; el.addEventListener('input', () => { details[el.id] = el.value; }); });
    $('#f').addEventListener('submit', submit);
  }
  async function submit(e) {
    e.preventDefault();
    const v = (id) => $('#' + id).value.trim();
    ['n', 'e', 'p', 'a', 'c', 'z'].forEach((id) => { details[id] = $('#' + id).value; });
    const cust = { name: v('n'), email: v('e'), phone: v('p'), address: v('a'), city: v('c'), postcode: v('z') };
    if (Object.values(cust).some((x) => !x) || !/^\S+@\S+\.\S+$/.test(cust.email)) { $('#err').innerHTML = '<div class="notice err">Please fill in every field with a valid email.</div>'; return; }
    const b = $('#f button'); b.disabled = true; b.textContent = 'Please wait\u2026';
    try {
      const o = await S.api.createOrder(S.getCountry(), cust);
      if (!o || o.ok === false) {
        const why = { sold: 'Sorry, one of your pieces has just been sold.', empty: 'Your cart is empty or the hold has ended. Please add the piece again.', price_unavailable: 'A price for your country is not set yet. Please message us on WhatsApp.' }[o && o.reason] || 'We could not create the order (' + ((o && o.reason) || 'unknown') + '). Please try again.';
        flash = why; load(); return;
      }
      done(o, cust);
    } catch (er) { $('#err').innerHTML = '<div class="notice err">' + esc(er.message) + '</div>'; b.disabled = false; b.textContent = 'Review and pay'; }
  }
  function done(o, cust) {
    if (stopTimers) stopTimers();
    const f = (v) => S.fmt(v, o.symbol, o.decimals);
    $('#cart').innerHTML = '<div class="order-done"><span class="section-label">Order ' + esc(o.order_id) + '</span><h2>Almost there</h2><div class="divider-gold"></div>' +
      (S.LIVE ? '' : '<div class="notice warn">Payment is not connected yet. This is a prototype of the last step, and no money is taken.</div>') +
      '<div style="margin-top:1.2rem">' + (o.items || []).map((i) => '<div class="sum-row"><span>' + esc(i.name) + ' (' + esc(i.size) + ')</span><span>' + esc(f(i.price)) + '</span></div>').join('') +
      '<div class="sum-row"><span>Shipping</span><span>' + esc(f(o.shipping)) + '</span></div><div class="sum-row total"><span>Total</span><span>' + esc(f(o.total)) + '</span></div></div>' +
      '<div id="payerr" role="alert" style="margin-top:1rem"></div>' +
      '<button class="btn btn-block" id="pay" style="margin-top:1.2rem"' + (S.LIVE ? '' : ' disabled') + '>' + (S.LIVE ? 'Pay ' + esc(f(o.total)) : 'Pay ' + esc(f(o.total)) + ' (demo: not connected)') + '</button>' +
      '<p class="muted" style="font-size:.8rem;margin-top:1rem">You will pay on our payment provider\u2019s secure page. Your card details never touch this website.</p></div>';
    const pay = $('#pay');
    if (S.LIVE) pay.addEventListener('click', async () => {
      pay.disabled = true; pay.textContent = 'Opening secure payment\u2026';
      try {
        const r = await S.api.checkout(o.order_id);
        if (r && r.ok && r.url) { location.href = r.url; return; }
        const why = { hold_expired: 'Your 30 minutes to pay ran out and the pieces were released. Please add them to your cart again.', not_payable: 'This order has already been handled.', stripe_error: 'We could not start the payment for this currency. Please message us on WhatsApp and we will help.' }[r && r.reason] || 'We could not start the payment. Please try again, or message us on WhatsApp.';
        $('#payerr').innerHTML = '<div class="notice err">' + esc(why) + '</div>';
      } catch (e) { $('#payerr').innerHTML = '<div class="notice err">Connection problem. Please try again.</div>'; }
      pay.disabled = false; pay.textContent = 'Pay ' + f(o.total);
    });
  }
  function thanks(id) {
    S.saveCart([]);
    $('#cart').innerHTML = '<div class="order-done"><span class="section-label">Order ' + esc(id) + '</span><h2>Thank you</h2><div class="divider-gold"></div>' +
      '<p>Your payment is being confirmed. We will contact you to confirm your order and shipping. Please keep your order number, and message us on WhatsApp if you have any questions.</p>' +
      '<p style="margin-top:1.2rem"><a class="btn" href="shop.html">Continue shopping</a></p></div>';
  }
  const q = new URLSearchParams(location.search);
  if (/^WEB-\d{6}-[A-F0-9]{6}$/.test(q.get('paid') || '')) thanks(q.get('paid'));
  else load();
})();
