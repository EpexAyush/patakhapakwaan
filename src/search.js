// Finds snacks however people spell them: laddoo, ladoo, laddu or लड्डू.
import { products, kinds } from './config.js';

// Words people use for each group of snacks and for what is inside them.
const also = {
  mix: 'namkeen namkin mixture salty नमकीन', crisp: 'namkeen namkin crunchy salty chips नमकीन', sweet: 'sweets meetha mitha मिठाई मीठा',
  Peanuts: 'moongfali mungfali groundnut मूंगफली', Cashews: 'kaju काजू', Almonds: 'badam बादाम', Ghee: 'घी', 'Dry fruits': 'mewa dryfruit nuts',
  'Dried chilli': 'mirch mirchi lal मिर्च', 'Curry leaves': 'kadi patta', 'Chana dal': 'चना दाल', Spices: 'masala मसाला', Sev: 'सेव', Poha: 'पोहा',
};
// Skipped unless they are all that was typed.
const filler = new Set('snack snacks buy order online price rate ki ka ke wala wali wale the of and with for'.split(' '));

// Letters that sound alike in Hinglish spelling become the same letter.
const sound = (w) => w.replace(/ph/g, 'f').replace(/([bcdgjkst])h/g, '$1').replace(/w/g, 'v').replace(/z/g, 'j').replace(/q|ck/g, 'k')
  .replace(/[ey]/g, 'i').replace(/o/g, 'u').replace(/(.)\1+/g, '$1').replace(/iu/g, 'u');
const words = (s) => s.toLowerCase().normalize('NFC').split(/[^a-z0-9ऀ-ॿ]+/).filter(Boolean);

const index = products.map((p) => ({
  p,
  name: words(p.name).map(sound),
  rest: words([p.find, kinds[p.kind], also[p.kind], ...(p.parts ?? []).flatMap((x) => [x, also[x]]), p.text].filter(Boolean).join(' ')).map(sound),
}));

// True when b starts like a, give or take a letter (two in long words).
function close(a, b) {
  if (a.length < 5) return false;
  for (const n of [a.length, a.length - 1, a.length + 1]) {
    const c = b.slice(0, n);
    let i = 0, j = 0;
    while (i < a.length && a[i] === c[i]) i++;
    while (j < Math.min(a.length, c.length) - i && a[a.length - 1 - j] === c[c.length - 1 - j]) j++;
    if (Math.max(a.length, c.length) - i - j <= (a.length < 8 ? 1 : 2)) return true;
  }
  return false;
}
const starts = (q) => (w) => w.startsWith(q);
const score = (q, { name, rest }) => (name[0].startsWith(q) ? 6 : name.some(starts(q)) ? 5 : rest.includes(q) ? 4 : rest.some(starts(q)) ? 3
  : name.some((w) => close(q, w)) ? 2 : rest.some((w) => close(q, w)) ? 1 : 0);

// Every word has to match. The best matches come first, and weak ones are left out when there are good ones.
export function search(text) {
  const all = words(text), asked = all.filter((w) => !filler.has(w)), list = (asked.length ? asked : all).map(sound);
  if (!asked.length) return products;
  const hits = index.map((entry) => { const s = list.map((q) => score(q, entry)); return { p: entry.p, sum: s.reduce((a, b) => a + b), least: Math.min(...s) }; });
  const best = Math.max(...hits.map((h) => h.least));
  return hits.filter((h) => h.least >= Math.max(1, Math.min(4, best))).sort((a, b) => b.sum - a.sum).map((h) => h.p);
}
