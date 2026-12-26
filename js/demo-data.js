// DEMO DATA - used only when config.js has no Supabase details.
// Everything here is made up for testing the look and the flow. Rates and markups are SAMPLES, not real.
window.DEMO = (function () {
  // sample "units per RM1" rates and rounding (NOT real exchange rates)
  const currencies = {
    MYR: { symbol: 'RM',   decimals: 2, rate: 1,      round: 0.01 },
    SGD: { symbol: 'S$',   decimals: 0, rate: 0.30,   round: 1 },
    BND: { symbol: 'B$',   decimals: 0, rate: 0.30,   round: 1 },
    IDR: { symbol: 'Rp',   decimals: 0, rate: 3500,   round: 1000 },
    THB: { symbol: '฿',    decimals: 0, rate: 7.5,    round: 10 },
    AUD: { symbol: 'A$',   decimals: 0, rate: 0.34,   round: 1 },
    CNY: { symbol: 'CN¥',  decimals: 0, rate: 1.6,    round: 1 },
    USD: { symbol: 'US$',  decimals: 0, rate: 0.22,   round: 1 },
    GBP: { symbol: '£',    decimals: 0, rate: 0.17,   round: 1 },
    CAD: { symbol: 'C$',   decimals: 0, rate: 0.31,   round: 1 }
  };
  const countries = {
    MY: ['MY', 'MYR'], SG: ['Z1', 'SGD'], BN: ['Z1', 'BND'], ID: ['Z1', 'IDR'], TH: ['Z1', 'THB'],
    AU: ['Z2', 'AUD'], CN: ['Z2', 'CNY'], US: ['Z3', 'USD'], GB: ['Z3', 'GBP'], CA: ['Z3', 'CAD']
  };
  // [markup RM, shipping fee RM] by zone and ship class (SAMPLES)
  const rules = {
    MY:  { standard: [0, 12],   shoes: [0, 15],   accessory: [0, 8] },
    Z1:  { standard: [40, 15],  shoes: [60, 25],  accessory: [10, 10] },
    Z2:  { standard: [70, 28],  shoes: [90, 40],  accessory: [15, 15] },
    Z3:  { standard: [110, 45], shoes: [140, 60], accessory: [25, 25] },
    ROW: { standard: [110, 45], shoes: [140, 60], accessory: [25, 25] }
  };
  const P = (id, code, name, cat, size, price, stock, cls, desc, meas) =>
    ({ id, code, name, cat, size, price, stock, cls, desc, meas, photos: [] });
  const kMeas = 'Bust / Waist / Length (cm):\nS  86 / 70 / 58\nM  92 / 76 / 59\nL  98 / 82 / 60';
  const products = [
    P('DEMO-KB101-S', 'DEMO-KB101', 'Sample Kebaya Nyonya - Rose Borkat', 'Kebaya Nyonya', 'S', 229, 1, 'standard', 'A sample listing. Hand-embroidered borkat details on soft voile. Replace this with your real description.', kMeas),
    P('DEMO-KB101-M', 'DEMO-KB101', 'Sample Kebaya Nyonya - Rose Borkat', 'Kebaya Nyonya', 'M', 229, 1, 'standard', null, kMeas),
    P('DEMO-KB101-L', 'DEMO-KB101', 'Sample Kebaya Nyonya - Rose Borkat', 'Kebaya Nyonya', 'L', 229, 0, 'standard', null, kMeas),
    P('DEMO-KB102-M', 'DEMO-KB102', 'Sample Kebaya Nyonya - Ivory Lace', 'Kebaya Nyonya', 'M', 580, 1, 'standard', 'A sample premium lace piece.', kMeas),
    P('DEMO-KB103-XL', 'DEMO-KB103', 'Sample Short Sleeved Kebaya - Sage', 'Kebaya Nyonya', 'XL', 239, 1, 'standard', 'A sample short-sleeved style.', kMeas),
    P('DEMO-KB103-2L', 'DEMO-KB103', 'Sample Short Sleeved Kebaya - Sage', 'Kebaya Nyonya', '2L', 259, 1, 'standard', null, kMeas),
    P('DEMO-SK201-M', 'DEMO-SK201', 'Sample Batik Sarong Skirt - Indigo', 'Batik Sarong Skirt', 'M', 168, 1, 'standard', 'A sample batik sarong skirt. Every print placement is different.', 'Waist / Length (cm): M 70 / 92'),
    P('DEMO-SK202-L', 'DEMO-SK202', 'Sample Batik Sarong Skirt - Gold Filling', 'Batik Sarong Skirt', 'L', 178, 0, 'standard', null, 'Waist / Length (cm): L 76 / 92'),
    P('DEMO-SH301-5', 'DEMO-SH301', 'Sample Nyonya Beaded Shoes - Open Toe', 'Nyonya Beaded Shoes', '5', 750, 1, 'shoes', 'Sample handmade beadwork. UK sizing shown.', 'Insole length (cm): 5 = 23.5'),
    P('DEMO-SH301-6', 'DEMO-SH301', 'Sample Nyonya Beaded Shoes - Open Toe', 'Nyonya Beaded Shoes', '6', 750, 1, 'shoes', null, 'Insole length (cm): 6 = 24.2'),
    P('DEMO-KR401-F', 'DEMO-KR401', 'Sample Kerongsang - 3 Piece Set', 'Kerongsang & Accessories', 'One size', 55, 1, 'accessory', 'A sample brooch set with chains.', null),
    P('DEMO-KM501-M', 'DEMO-KM501', 'Sample Kebaya Modern - Dusty Blue', 'Kebaya Modern', 'M', 190, 1, 'standard', 'A sample modern cut.', kMeas)
  ];
  return { currencies, countries, rules, products };
})();
