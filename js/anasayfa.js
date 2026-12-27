// Ana sayfadaki 3D klinik. Bilgisayarda kendiliğinden, telefonda veri harcamamak için dokununca açılır.
import { durum, dinle, degistir, senaryoCalistir } from './klinik-durumu.js';
import { c } from './dil.js';
import { bildir } from './bilesenler.js';
import { sahneBaslat, havayiYansit } from './sahne.js';
const kap = document.querySelector('#sahne'), ac = document.querySelector('#sahne-ac'), bolum = document.querySelector('.kahraman');
havayiYansit(bolum);
let basladi = false;
const baslat = () => { if (basladi) return; basladi = true; ac.hidden = true; sahneBaslat(kap, { kat: 'tumu', kaydir: 0.2 }); };
ac.addEventListener('click', () => { baslat(); });
if (matchMedia('(min-width: 1024px)').matches) { const bekle = window.requestIdleCallback || ((f) => setTimeout(f, 300)); addEventListener('load', () => bekle(baslat)); if (document.readyState === 'complete') bekle(baslat); }
const dugmeler = [...document.querySelectorAll('[data-senaryo]')], hava = document.querySelector('#hava');
const isaretle = () => { dugmeler.forEach((b) => b.setAttribute('aria-pressed', durum.bina.senaryo === b.dataset.senaryo)); hava.checked = durum.bina.hava !== 'gece'; };
dugmeler.forEach((b) => b.addEventListener('click', () => { baslat(); senaryoCalistir(b.dataset.senaryo); }));
hava.addEventListener('change', () => { baslat(); degistir('bina', 'hava', hava.checked ? 'gunduz' : 'gece'); });
dinle(isaretle); isaretle();
dinle((id, neden, mesaj) => { if (mesaj && neden === 'bildirim') bildir(c(mesaj)); });

// "Aynı oda, dört ışık": düğmeye basınca oda görseli ve açıklaması değişir.
const oda = document.querySelector('#isik-oda'), aciklamalar = [...document.querySelectorAll('[data-aciklama]')], isiklar = [...document.querySelectorAll('[data-isik]')];
isiklar.forEach((b) => b.addEventListener('click', () => {
  isiklar.forEach((x) => x.setAttribute('aria-pressed', x === b));
  aciklamalar.forEach((p) => { p.hidden = p.dataset.aciklama !== b.dataset.isik; });
  oda.querySelectorAll('img').forEach((g) => { const secili = g.dataset.oda === b.dataset.isik; if (secili) g.loading = 'eager'; g.classList.toggle('gorunur', secili); g.setAttribute('aria-hidden', !secili); });
}));
