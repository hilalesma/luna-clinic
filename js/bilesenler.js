// Her sayfada ortak olan parçalar: header, footer, ay ikonu ve bildirim kutusu.
import { cevir, dilSec, aktifDil, dilDegisince } from './dil.js';

/** Ay evresi: ışık seviyesini (0-1) gösterir. Logoda gül kurusu, ayarlarda şampanya rengi. */
export function ay(seviye, boyut = 24, zemin = 'var(--ikincil-hover)', dolgu = 'var(--sampanya)') {
  const s = Math.min(1, Math.max(0, seviye));
  return `<svg width="${boyut}" height="${boyut}" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="17" fill="${zemin}" stroke="var(--cerceve)"/>${s > 0.02 ? `<path fill="${dolgu}" d="M18 1A17 17 0 0 1 18 35A${Math.abs(1 - 2 * s) * 17} 17 0 0 ${s < 0.5 ? 0 : 1} 18 1Z"/>` : ''}</svg>`;
}

const SAYFALAR = [
  ['index.html', 'Ana Sayfa', 'Home'],
  ['etkilesim.html', '3D Klinik Turu', '3D Clinic Tour'],
  ['hizmetler.html', 'Hizmetler ve Fiyatlar', 'Services and Prices'],
  ['iletisim.html', 'İletişim', 'Contact'],
];
// Vercel ".html" uzantısını adresten kaldırabildiği için iki yazım da aynı sayfa sayılır.
const buSayfa = (location.pathname.split('/').pop() || 'index').replace('.html', '');
const baglar = (liste) => liste.map(([yol, tr, en]) =>
  `<a href="/${yol === 'index.html' ? '' : yol}" ${yol.replace('.html', '') === buSayfa ? 'aria-current="page"' : ''} data-en="${en}">${tr}</a>`);

class LunaHeader extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `<header class="sarmal ust">
      <a class="logo" href="/">${ay(0.7, 38, 'var(--pudra)', 'var(--gul)')}<span>Luna Clinic</span></a>
      <nav class="menu" id="menu" aria-label="Ana menü" data-en-aria-label="Main menu">${baglar(SAYFALAR).join('')}
        <a class="dugme" href="/iletisim.html" data-en="Book a visit">Randevu al</a></nav>
      <div class="ust-sag">
        <div class="diller" role="group" aria-label="Dil" data-en-aria-label="Language">
          <button type="button" data-dil="tr" aria-label="TR, Türkçe">TR</button><button type="button" data-dil="en" aria-label="EN, English">EN</button>
        </div>
        <button class="ikon-dugme menu-ac" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menü" data-en-aria-label="Menu">
          <svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>
      </div></header>`;
    const dugme = this.querySelector('.menu-ac'), menu = this.querySelector('.menu');
    const ayarla = (acik) => {
      dugme.setAttribute('aria-expanded', acik);
      menu.classList.toggle('acik-menu', acik);
      document.body.style.overflow = acik ? 'hidden' : '';
      dugme.querySelector('path').setAttribute('d', acik ? 'M5 5l14 14M19 5 5 19' : 'M4 6h16M4 12h16M4 18h16');
      // Menü açıkken sayfanın geri kalanı klavyeyle gezilmez.
      document.querySelectorAll('main, luna-footer').forEach((el) => { el.inert = acik; });
    };
    dugme.addEventListener('click', () => ayarla(dugme.getAttribute('aria-expanded') !== 'true'));
    // Dinleyici belgede: menü dokunarak açıldığında da Esc çalışır.
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('acik-menu')) { ayarla(false); dugme.focus(); } });
    menu.addEventListener('click', (e) => e.target.closest('a') && ayarla(false));
    matchMedia('(min-width: 1024px)').addEventListener('change', (e) => e.matches && ayarla(false));
    const isaretle = () => this.querySelectorAll('[data-dil]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.dil === aktifDil()));
    this.querySelector('.diller').addEventListener('click', (e) => { const b = e.target.closest('[data-dil]'); if (b) dilSec(b.dataset.dil); });
    dilDegisince(isaretle); isaretle();
  }
}
class LunaFooter extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `<footer class="koyu alt"><div class="sarmal izgara">
      <div class="m5"><a class="logo" href="/">${ay(0.7, 38, 'var(--koyu-yuzey)', 'var(--pudra)')}<span>Luna Clinic</span></a>
        <p data-en="Aesthetics and dermatology, in the right light.">Estetik ve dermatoloji, doğru ışıkta.</p></div>
      <nav class="t6 m3" aria-label="Alt menü" data-en-aria-label="Footer menu"><h2 data-en="Pages">Sayfalar</h2><ul>${baglar(SAYFALAR).map((b) => `<li>${b}</li>`).join('')}</ul></nav>
      <address class="t6 m4"><h2 data-en="Contact">İletişim</h2><ul>
        <li><a href="mailto:randevu@lunaclinic.example">randevu@lunaclinic.example</a></li><li>Alanya / Antalya, <span data-en="Türkiye">Türkiye</span></li>
        <li data-en="Mon–Sat, 09:00–18:00">Pzt–Cmt, 09.00–18.00</li></ul></address>
      <p class="kucuk" data-en="Luna Clinic is a student project, not a real clinic. Contact details are examples.">Luna Clinic bir öğrenci projesidir, gerçek bir klinik değildir. İletişim bilgileri örnektir.</p>
    </div></footer>`;
  }
}
customElements.define('luna-header', LunaHeader);
customElements.define('luna-footer', LunaFooter);

/** Ekranın altında kısa bilgi gösterir; ekran okuyucu da okur. */
let kutu, sure;
export function bildir(metin, uyari = false) {
  if (!kutu) { kutu = document.createElement('div'); kutu.setAttribute('role', 'status'); document.body.append(kutu); }
  kutu.className = 'bildirim' + (uyari ? ' uyari' : '');
  kutu.textContent = metin;
  clearTimeout(sure);
  sure = setTimeout(() => { kutu.textContent = ''; }, 6000);
}
if (aktifDil() === 'en') { document.documentElement.lang = 'en'; }
cevir();
