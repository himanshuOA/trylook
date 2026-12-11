export const ASSET = 'https://reel-ref-try-the-look.vercel.app/assets/';
const SHOP = 'https://nike-makknzjs.myshopify.com/products/';
const SHOES = ['40', '41', '42', '43', '44', '45', '46'];
const APPAREL = ['S', 'L', 'M', 'XL'];
const NV = 'Nikey | Password: 1';
// Variant ids step by 32768 in option order
const ids = (base, n) => Array.from({ length: n }, (_, i) => base + i * 32768);
const P = (name, vendor, price, legend, values, vids, img, h, mh) =>
  ({ name, vendor, price, legend, values, ids: vids, img: ASSET + img, h, mh });

export const PRODUCTS = {
  'tatum-5-orbit-copy': P('Air Jordan 12 Retro', NV, 149, 'Shoe size', SHOES, ids(57015167025457, 7), 'source-tatum-5-orbit-copy.webp', 400, 160),
  tshirt: P('Tshirt', 'Nike', 199, 'Size', APPAREL, ids(56835911582001, 4), 'source-tshirt.webp', 563, 225),
  sweatshirt: P('Sweatshirt', 'Nike', 199, 'Size', APPAREL, ids(56835806396721, 4), 'source-sweatshirt.webp', 581, 232),
  'tatum-5-orbit': P('Tatum 5 Orbit', NV, 149, 'Shoe size', SHOES, ids(57015166730545, 7), 'source-tatum-5-orbit.webp', 400, 160),
  'hoodie-black': P('Hoodie Black', 'Nike', 199, 'Size', APPAREL, ids(56836251681073, 4), 'source-hoodie-black.webp', 536, 214),
  'sweatshirt-plus': P('Sweatshirt Plus', 'Nike', 199, 'Size', APPAREL, ids(56836143743281, 4), 'source-sweatshirt-plus.webp', 610, 244),
  hoodie: P('Hoodie', 'Nike', 199, 'Size', APPAREL, ids(56836002185521, 4), 'source-hoodie.webp', 555, 222),
  'air-jordan-12-retro-copy': P('Luka 5', NV, 149, 'Shoe size', SHOES, ids(57015176364337, 7), 'source-air-jordan-12-retro-copy.webp', 400, 160),
};
for (const [id, p] of Object.entries(PRODUCTS)) { p.id = id; p.url = SHOP + id; }

const L = (key, name, m, items) => ({ key, name, m, items: items.map(([id, x, y, tag]) => ({ id, x, y, tag })) });
export const LOOKS = [
  L('bndthK', 'The City Edit', 1, [['tatum-5-orbit-copy', 47, 27], ['tshirt', 48, 58], ['sweatshirt', 45, 96]]),
  L('XckgG6', 'Gallery Opening', 5, [['tatum-5-orbit', 50, 28], ['hoodie-black', 48, 58, 'New'], ['tshirt', 45, 88]]),
  L('rLfAhC', 'Gallery Opening', 4, [['sweatshirt-plus', 50, 28], ['tatum-5-orbit', 48, 58, 'New'], ['tshirt', 45, 88]]),
  L('FKg67q', 'Studio Day', 6, [['hoodie-black', 50, 28], ['tatum-5-orbit-copy', 48, 58], ['tshirt', 45, 88]]),
  L('8KREEE', 'Studio Day', 3, [['sweatshirt', 50, 28], ['tatum-5-orbit', 48, 58], ['tshirt', 45, 88]]),
  L('N3bfm9', 'Studio Day', 2, [['hoodie', 50, 28], ['air-jordan-12-retro-copy', 48, 58], ['tshirt', 45, 88]]),
];

export const modelSrc = (l) => [`${ASSET}model-${l.m}-640.webp`, `${ASSET}original-look-${l.m}.webp`];
export const money = (v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);
