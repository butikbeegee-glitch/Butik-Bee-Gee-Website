(function () {
  const S = window.Shop, $ = S.$, esc = S.esc;
  S.chrome('shop'); S.whatsappFloat('Hi Butik Bee Gee, I have a question about a piece.');
  $('#countryWrap').innerHTML = S.countrySelect('country');
  let groups = [], cat = 'All';
  async function load() {
    $('#grid').innerHTML = '<div class="loading" style="grid-column:1/-1">Loading the collection&hellip;</div>';
    $('#notice').innerHTML = '';
    try {
      groups = S.group(await S.api.catalog(S.getCountry()));
      if (groups.some((g) => g.minPrice == null))
        $('#notice').innerHTML = '<div class="notice warn" style="margin-bottom:1.2rem">Some prices for your country are not set yet. Message us on WhatsApp for those pieces.</div>';
    } catch (e) {
      $('#grid').innerHTML = '<div class="empty" style="grid-column:1/-1">' + esc(e.message) + '</div>'; return;
    }
    chips(); render();
  }
  function chips() {
    const cats = ['All'].concat(Array.from(new Set(groups.map((g) => g.category))).sort());
    if (!cats.includes(cat)) cat = 'All';
    $('#chips').innerHTML = cats.map((c) => '<button class="chip" aria-pressed="' + (c === cat) + '" data-c="' + esc(c) + '">' + esc(c) + '</button>').join('');
  }
  function render() {
    const list = groups.filter((g) => cat === 'All' || g.category === cat);
    $('#count').textContent = list.length + (list.length === 1 ? ' design' : ' designs');
    if (!list.length) { $('#grid').innerHTML = '<div class="empty" style="grid-column:1/-1">Nothing here yet. New pieces are added often.</div>'; return; }
    $('#grid').innerHTML = list.map((g, i) => {
      const sold = g.availableCount === 0;
      const p = S.priceText(g);
      return '<a class="card' + (sold ? ' is-sold' : '') + '" href="product.html?code=' + encodeURIComponent(g.code) + '" data-i="' + i + '">' +
        '<div class="card-img">' + (sold ? '<span class="badge sold">Sold</span>' : (g.availableCount === 1 ? '<span class="badge">Last piece</span>' : '')) + '</div>' +
        '<div class="card-body"><span class="card-cat">' + esc(g.category) + '</span><span class="card-name">' + esc(g.name) + '</span>' +
        '<div class="sizes">' + g.rows.map((r) => '<span class="size-tag' + (r.available ? '' : ' off') + '">' + esc(r.size) + '</span>').join('') + '</div>' +
        '<div class="price">' + (p ? esc(p) : '<small style="margin:0">Price on request</small>') + '</div></div></a>';
    }).join('');
    S.$$('.card').forEach((el) => { const g = list[el.dataset.i]; S.setPhoto($('.card-img', el), g.photos[0], g.name); if (!g.photos[0]) { /* placeholder already */ } });
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) { cat = b.dataset.c; chips(); render(); } });
  $('#country').addEventListener('change', (e) => { S.setCountry(e.target.value); load(); });
  S.syncCart(); load();
})();
