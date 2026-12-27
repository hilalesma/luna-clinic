// TR / EN dil değiştirme. Türkçe metin HTML'in içindedir, İngilizcesi yanındaki data-en özelliğinde durur.
// data-en="metin"  -> öğenin yazısı      data-en-alt="..." gibi -> o özelliğin İngilizcesi
const OZELLIKLER = ['alt', 'aria-label', 'placeholder', 'content', 'data-ad'];
const dinleyiciler = new Set();
let dil = 'tr';
try { if (localStorage.getItem('luna-dil') === 'en') dil = 'en'; } catch { /* gizli pencere */ }

export const aktifDil = () => dil;
/** İki dilli metin nesnesinden ({tr, en}) aktif dili seçer. */
export const c = (m) => (m && typeof m === 'object' ? m[dil] : m);
export const dilDegisince = (f) => dinleyiciler.add(f);
export const para = (n) => new Intl.NumberFormat(dil === 'tr' ? 'tr-TR' : 'en-US').format(Math.round(n)) + ' TL';
export const sayi = (n, h = 1) => n.toLocaleString(dil === 'tr' ? 'tr-TR' : 'en-US', { minimumFractionDigits: h, maximumFractionDigits: h });

export function cevir(kok = document) {
  for (const el of kok.querySelectorAll('[data-en]')) {
    el.dataset.tr ??= el.textContent;
    el.textContent = dil === 'en' ? el.dataset.en : el.dataset.tr;
  }
  for (const oz of OZELLIKLER) for (const el of kok.querySelectorAll(`[data-en-${oz}]`)) {
    const sakla = `data-tr-${oz}`;
    if (!el.hasAttribute(sakla)) el.setAttribute(sakla, el.getAttribute(oz) ?? '');
    el.setAttribute(oz, el.getAttribute(dil === 'en' ? `data-en-${oz}` : sakla));
  }
}
export function dilSec(yeni) {
  dil = yeni;
  try { localStorage.setItem('luna-dil', dil); } catch { /* kaydedilemezse yalnızca bu sayfada geçerli */ }
  document.documentElement.lang = dil;
  cevir();
  dinleyiciler.forEach((f) => f(dil));
}
