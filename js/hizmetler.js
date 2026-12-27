// Hizmet fiyatları ve seans hesaplayıcı. Bütün tutarlar buradaki listelerden gelir.
import { para, c, aktifDil, dilDegisince } from './dil.js';
import { profilBul } from './profiller.js';
const m = (tr, en) => ({ tr, en });
const BAKIMLAR = { analiz: [m('Cilt Analizi', 'Skin analysis'), 1000], lazer: [m('Lazer Bakım', 'Laser care'), 2000], medikal: [m('Medikal Cilt Bakımı', 'Medical facial'), 3500], serum: [m('Anti-Aging ve Serum', 'Anti-aging and serum'), 4500] };
const MODULLER = { oda: 400, takip: 300, sogutma: 250 }; // seans başına ek
const INDIRIM = { 1: 0, 4: 0.1, 6: 0.15, 8: 0.2 };
const $ = (s) => document.querySelector(s), form = $('#hesap');

document.querySelectorAll('[data-fiyat]').forEach((e) => { const y = () => { e.textContent = para(BAKIMLAR[e.dataset.fiyat][1]); }; y(); dilDegisince(y); });
document.querySelectorAll('[data-paket]').forEach((e) => { const [id, n] = e.dataset.paket.split(':'), y = () => { const t = para(BAKIMLAR[id][1] * n * (1 - INDIRIM[n])); e.textContent = c(m(`${n} seans paket: ${t}`, `${n}-session package: ${t}`)); }; y(); dilDegisince(y); });

function hesapla() {
  const v = new FormData(form), id = v.get('bakim'), n = +v.get('seans'), ek = v.getAll('modul').reduce((t, x) => t + MODULLER[x], 0);
  const liste = (BAKIMLAR[id][1] + ek) * n, kazanc = liste * INDIRIM[n], toplam = liste - kazanc, yuzde = INDIRIM[n] * 100;
  $('#s-bakim').textContent = `${c(BAKIMLAR[id][0])}, ${c(m(`${n} seans`, n === 1 ? '1 session' : `${n} sessions`))}`;
  $('#s-toplam').textContent = para(toplam); $('#s-seans').textContent = para(toplam / n);
  $('#s-kazanc').textContent = kazanc ? `${para(kazanc)} (${aktifDil() === 'tr' ? `%${yuzde}` : `${yuzde}%`})` : c(m('4 seanstan sonra başlar', 'Starts at 4 sessions'));
  $('#s-git').href = `/iletisim.html?bakim=${id}`;
}
form.addEventListener('change', hesapla); form.addEventListener('submit', (e) => e.preventDefault());
document.querySelectorAll('[data-sec]').forEach((b) => b.addEventListener('click', () => { form.querySelector(`[name=bakim][value=${b.dataset.sec}]`).checked = true; hesapla(); }));
// Cilt testinden gelen öneri (hizmetler.html?paket=nem): ilgili kartlar işaretlenir, hesaplayıcı hazır gelir.
const profil = profilBul('paket');
if (profil) {
  const [bakim, seans] = profil.hesap; form.querySelector(`[name=bakim][value=${bakim}]`).checked = true; form.querySelector(`[name=seans][value="${seans}"]`).checked = true;
  const kutu = $('#onerilen'); kutu.innerHTML = '<p></p><a class="dugme ikincil kucuk-d" href="#hesaplayici"></a>';
  const etiketler = profil.bakimlar.map((id) => { const kart = document.querySelector(`[data-fiyat=${id}]`).closest('.hizmet'), e = document.createElement('p'); kart.classList.add('onerilen'); e.className = 'onerilen-etiket'; kart.prepend(e); return e; });
  const yaz = () => { kutu.firstChild.textContent = `${c(m('Test sonucun', 'Your quiz result'))}: ${c(profil.ad)}. ${c(profil.oneri)}.`; kutu.lastChild.textContent = c(m('Hesabımı gör', 'See my total')); etiketler.forEach((e) => { e.textContent = c(m('Sana önerilen', 'Suggested for you')); }); };
  yaz(); dilDegisince(yaz);
}
hesapla(); dilDegisince(hesapla);
