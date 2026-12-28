// Everything about the business lives here. Change it and the site updates.
export const shop = {
  // Country code + number, digits only, e.g. '919876543210'.
  // While empty, the order button copies the order as text instead.
  whatsapp: '919691734301',
  // Your real FSSAI licence number. Shown in the footer once filled in.
  fssai: '',
};

// price: rupees, or null to show "Ask for price". weight: '' hides it.
// kind: which filter it sits under in the shop (see kinds below).
// bg / ink: screen colour and text colour. parts: ingredient list (leave out for none).
// show: how it moves in 3D (mandala, flip, pile, helix, tower, pop, globe). pieces: models from snacks.js.
// pack: pouch design colours and the line in the pill (run npm run assets after changing).
// fit: size of one piece compared with the whole formation.
export const products = [
  { id: 'saloni', kind: 'mix', name: 'Saloni Mix', weight: '200 g', price: 120, bg: '#4a1508', ink: '#fff3d9',
    text: 'A premium spiced mix with a bit of everything in each handful.', parts: ['Peanuts', 'Sev', 'Chana dal', 'Spices'] },
  { id: 'chuda', kind: 'mix', photo: 'chivda-pouch', name: 'Chivda', weight: '250 g', price: 120, bg: '#14699c', ink: '#ffffff',
    text: 'Light, crisp poha made with ghee, then loaded with dry fruits.', parts: ['Poha', 'Ghee', 'Dry fruits', 'Almonds'] },

  { id: 'gujiya', kind: 'sweet', name: 'Gujiya', weight: '', price: null, bg: '#8e1f55', ink: '#fff3d9',
    text: 'Hand-crimped half moons, fried till golden.', show: 'mandala', pieces: ['gujiya'], pack: { base: '#f6bccb', ink: '#7d1748', accent: '#c2255c', pill: 'Hand-Crimped Half Moons' }, fit: 0.4 },
  { id: 'spiral', kind: 'crisp', name: 'Spiral Mathri', weight: '', price: null, bg: '#0f5f5c', ink: '#fff3d9',
    text: 'Rolled up with masala, so there is spice in every ring.', show: 'flip', pieces: ['spiral'], pack: { base: '#f28a2e', ink: '#4a1508', accent: '#c93a0c', pill: 'Masala in Every Ring' }, fit: 0.46 },
  { id: 'laddoo', kind: 'sweet', name: 'Dry Fruit Laddoo', weight: '', price: null, bg: '#f8ae2b', ink: '#4a1508',
    text: 'Big round laddoos, packed with nuts all the way through.', show: 'pile', pieces: ['laddoo'], pack: { base: '#5b1f0e', ink: '#ffe3b0', accent: '#d9791c', pill: 'Loaded with Nuts' }, fit: 0.42 },
  { id: 'banana', kind: 'crisp', name: 'Banana Chips', weight: '', price: null, bg: '#2f5d2a', ink: '#fff3d9',
    text: 'Long, thin slices with a proper crunch.', show: 'helix', pieces: ['banana', 'bananaLong'], pack: { base: '#f7d23e', ink: '#24521f', accent: '#2f7a2a', pill: 'Long-Cut and Crunchy' }, fit: 0.44 },
  { id: 'thekua', kind: 'sweet', name: 'Thekua', weight: '', price: null, bg: '#ffdca3', ink: '#4a1508',
    text: 'Deep brown, crumbly and made for chai.', show: 'tower', pieces: ['thekua'], pack: { base: '#a63a12', ink: '#ffe9c4', accent: '#e88a1f', pill: 'Crumbly Chai Snack' }, fit: 0.5 },
  { id: 'moon', kind: 'crisp', name: 'Moon Nimki', weight: '', price: null, bg: '#b8330a', ink: '#fff3d9',
    text: 'Little crescents dusted with masala.', show: 'mandala', pieces: ['moon'], pack: { base: '#1f2f6d', ink: '#ffe08a', accent: '#e0541b', pill: 'Masala Crescents' }, fit: 0.32 },
  { id: 'namakpare', kind: 'crisp', name: 'Namak Pare', weight: '', price: null, bg: '#14699c', ink: '#ffffff',
    text: 'Chunky, salty sticks. Very hard to stop at one.', show: 'helix', pieces: ['stick'], pack: { base: '#fff0cf', ink: '#0f5583', accent: '#1f86c0', pill: 'Chunky Salted Sticks' }, fit: 0.38 },
  { id: 'papdi', kind: 'crisp', name: 'Papdi', weight: '', price: null, bg: '#4a1508', ink: '#fff3d9',
    text: 'Thin, crisp rounds with specks of spice.', show: 'flip', pieces: ['papdi'], pack: { base: '#e9b23a', ink: '#4a1508', accent: '#a8330c', pill: 'Thin Crispy Rounds' }, fit: 0.48 },
  { id: 'makhana', kind: 'mix', name: 'Makhana Mix', weight: '', price: null, bg: '#0f5f5c', ink: '#fff3d9',
    text: 'Puffed makhana tossed with roasted nuts.', parts: ['Makhana', 'Peanuts', 'Cashews', 'Curry leaves'],
    show: 'pop', pieces: ['makhana', 'makhanaPlain', 'makhana', 'cashew', 'makhanaPlain', 'redPeanut', 'makhana', 'leaf'], pack: { base: '#c5e6dc', ink: '#0b4a48', accent: '#12807a', pill: 'Roasted Nut Mix' }, fit: 0.24 },
  { id: 'sabudana', kind: 'mix', name: 'Sabudana Mix', weight: '', price: null, bg: '#8e1f55', ink: '#fff3d9',
    text: 'Crunchy sabudana pearls with crisp golden strips.', parts: ['Sabudana', 'Peanuts', 'Crisp strips', 'Curry leaves'],
    show: 'globe', pieces: ['sabudana', 'sabudana', 'redPeanut', 'sabudana', 'strip', 'sabudana', 'leaf'], pack: { base: '#fbe3ee', ink: '#7d1748', accent: '#0f7f7a', pill: 'Crunchy Pearl Mix' }, fit: 0.2 },
  { id: 'cornflakes', kind: 'mix', name: 'Cornflakes Mix', weight: '', price: null, bg: '#2f5d2a', ink: '#fff3d9',
    text: 'Big fried flakes that shatter when you bite.', parts: ['Cornflakes', 'Peanuts', 'Curry leaves'],
    show: 'pop', pieces: ['cornflake', 'cornflake', 'redPeanut', 'cornflake', 'leaf'], pack: { base: '#e2551b', ink: '#fff0cf', accent: '#7a1d06', pill: 'Big Flake Crunch' }, fit: 0.3 },
  { id: 'poha', kind: 'mix', name: 'Poha Mix', weight: '', price: null, bg: '#b8330a', ink: '#fff3d9',
    text: 'Light white poha with cashews and peanuts.', parts: ['Poha', 'Cashews', 'Peanuts', 'Cornflakes'],
    show: 'globe', pieces: ['whitePoha', 'whitePoha', 'redPeanut', 'whitePoha', 'cashew', 'whitePoha', 'cornflake'], pack: { base: '#9fd0ee', ink: '#123f66', accent: '#c93a0c', pill: 'Light Cashew Mix' }, fit: 0.25 },
  { id: 'sevmix', kind: 'mix', name: 'Sev Mix', weight: '', price: null, bg: '#14699c', ink: '#ffffff',
    text: 'Sev, sticks and flakes, all in one pouch.', parts: ['Sev', 'Namak pare', 'Cornflakes', 'Peanuts'],
    show: 'globe', pieces: ['sev', 'sev', 'stick', 'sev', 'cornflake', 'sev', 'redPeanut'], pack: { base: '#ffc933', ink: '#7a1d06', accent: '#cf3a10', pill: 'All-in-One Namkeen' }, fit: 0.32 },
  { id: 'chivda', kind: 'mix', name: 'Masala Chivda', weight: '', price: null, bg: '#4a1508', ink: '#fff3d9',
    text: 'The spicy one, with whole dried chillies.', parts: ['Cornflakes', 'Sabudana', 'Peanuts', 'Dried chilli'],
    show: 'pop', pieces: ['cornflake', 'chilli', 'sabudana', 'cornflake', 'redPeanut', 'sabudana', 'leaf', 'poha'], pack: { base: '#c81f1a', ink: '#ffe9b8', accent: '#6d0d0a', pill: 'Hot Chilli Mix' }, fit: 0.28 },
];
export const kinds = { mix: 'Namkeen mixes', crisp: 'Crisps', sweet: 'Mithai' };
// Every snack has its own page, for example /snacks/dry-fruit-laddoo.html
export const slug = (p) => p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
// The snacks that get their own scrolling 3D scene, in page order.
export const range = products.filter((p) => p.show);
