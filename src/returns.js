import { shop, products } from './config.js';
import { healImages } from './load.js';

healImages();
const $ = (s) => document.querySelector(s);
try { // same cart as the shop page
  const saved = JSON.parse(localStorage.getItem('patakha-cart')) ?? {};
  $('#cart-count').textContent = products.reduce((n, p) => n + (Math.floor(Number(saved[p.id])) || 0), 0);
} catch { /* leave it at 0 */ }
if (shop.fssai) { $('#fssai').textContent = 'FSSAI Lic. No. ' + shop.fssai; $('#fssai').hidden = false; }
