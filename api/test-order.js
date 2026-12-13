// TIJDELIJK: test de meldingen (bevestigingsmail + Telegram) zonder betaling.
// Alleen met de juiste TEST_TOKEN. Raakt Mollie en de voorraad niet aan.
const crypto = require('crypto');
const { priceOrder, buildMeta, shop } = require('./_shop');
const { announce } = require('./_notify');

module.exports = async (req, res) => {
  const want = process.env.TEST_TOKEN || '';
  const got = String((req.query && req.query.token) || '');
  if (!want || got.length !== want.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want))) return res.status(404).end();
  const bez = req.query.mode === 'bezorgen';
  try {
    const o = priceOrder({
      cart: [{ dishId: 'tayersoep', variantId: 'std', qty: 1 }],
      ...(bez ? { mode: 'bezorgen', slot: shop().CONFIG.delivery.slots[0] } : { mode: 'afhalen', slot: '17:00' }),
      form: { name: 'Angelo Dompig (TEST)', phone: '0624584854', email: String(req.query.email || 'akcdompig@hotmail.com'), note: 'Testbestelling, niet koken',
        ...(bez ? { street: 'St. Eustatiuspier 13', postcode: '1339KJ' } : {}) }
    });
    const p = { id: 'tr_TEST' + Date.now().toString(36), status: 'paid', mode: 'test', amount: { value: '0.00' }, metadata: buildMeta(o) };
    const r = await announce(p);
    res.status(200).json({ telegram: r.ok, mail: r.mailed, email: o.form.email, id: p.id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
