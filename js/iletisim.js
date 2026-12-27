// İletişim sayfası: bakım, gün ve saat seçimi; form denetimi ve gönderim.
import { c, aktifDil, dilDegisince } from './dil.js';
// Randevu istekleri Formspree üzerinden proje sahibinin e-postasına gider. Bu adres gizli değildir.
const FORM_ADRESI = 'https://formspree.io/f/xeakvdez';
const m = (tr, en) => ({ tr, en });
const $ = (s) => document.querySelector(s);
const form = $('#form'), sonuc = $('#sonuc'), dugme = form.querySelector('[type=submit]');

/* Takvim: önümüzdeki 6 çalışma günü. Pazar ve sabit resmi tatiller kapalı, bugün listede yok. */
const TATIL = ['1-1', '4-23', '5-1', '5-19', '7-15', '8-30', '10-29'];
const SAATLER = ['09.00', '09.30', '10.00', '10.30', '11.00', '11.30', '14.00', '14.30', '15.00', '15.30', '16.00', '16.30'];
const gunler = [];
for (let t = new Date(), i = 0; gunler.length < 6 && i < 12; i++) { t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1); if (t.getDay() && !TATIL.includes(`${t.getMonth() + 1}-${t.getDate()}`)) gunler.push(t); }
const yerel = () => (aktifDil() === 'tr' ? 'tr-TR' : 'en-GB');
const kod = (t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
const uzun = (k) => new Date(k + 'T12:00').toLocaleDateString(yerel(), { day: 'numeric', month: 'long', weekday: 'long' });
const saatYaz = (s) => (aktifDil() === 'tr' ? s : s.replace('.', ':'));
/** Örnek doluluk: aynı gün ve bakım için hep aynı saatler dolu görünür. */
const dolu = (gun, bakim, i) => ([...gun + bakim].reduce((t, h) => t + h.charCodeAt(0), 0) * 7 + i * 5) % 11 < 4;
const secili = (ad) => form.querySelector(`[name=${ad}]:checked`)?.value || '';

function gunleriCiz() {
  const eski = secili('gun') || kod(gunler[0]);
  $('#gunler').innerHTML = gunler.map((t) => `<label class="secim"><input type="radio" name="gun" value="${kod(t)}" ${kod(t) === eski ? 'checked' : ''}><span><b>${t.getDate()}</b>${t.toLocaleDateString(yerel(), { weekday: 'short' })}<span class="gizli">, ${t.toLocaleDateString(yerel(), { month: 'long' })}</span></span></label>`).join('');
}
function saatleriCiz() {
  const eski = secili('saat'), gun = secili('gun'), bakim = secili('bakim');
  $('#saatler').innerHTML = SAATLER.map((s, i) => { const d = dolu(gun, bakim, i); return `<label class="secim"><input type="radio" name="saat" value="${s}" ${d ? 'disabled' : ''} ${!d && s === eski ? 'checked' : ''}><span>${saatYaz(s)}${d ? `<span class="gizli"> ${c(m('dolu', 'full'))}</span>` : ''}</span></label>`; }).join('');
  if (denendi) denetle('saat');
  ozetle();
}
/** E-postada okunaklı görünen alanlar. "email" ve "_" ile başlayanlar Formspree'nin özel alanlarıdır. */
function istekVerisi() {
  const v = new FormData(), a = form.elements, bakim = form.querySelector('[name=bakim]:checked').nextElementSibling.textContent;
  v.set('_subject', 'Luna Clinic randevu isteği'); v.set('_gotcha', a._gotcha.value);
  v.set('Bakım', bakim); v.set('Gün', uzun(secili('gun'))); v.set('Saat', saatYaz(secili('saat')));
  v.set('Ad soyad', a.ad.value.trim()); v.set('email', a.eposta.value.trim()); v.set('Telefon', a.telefon.value.trim() || '-');
  v.set('Geliş', a.gelis.selectedOptions[0].textContent); return v;
}
function ozetle() {
  const b = form.querySelector('[name=bakim]:checked'), s = secili('saat');
  $('#ozet-bakim').textContent = b.nextElementSibling.querySelector('b').textContent;
  $('#ozet-gun').textContent = uzun(secili('gun'));
  $('#ozet-saat').textContent = s ? saatYaz(s) : c(m('Saat seç', 'Pick a time'));
}

/* Denetim */
const HATALAR = {
  saat: [() => !!secili('saat'), m('Boş saatlerden birini seç.', 'Pick one of the free times.')],
  ad: [(v) => v.trim().length >= 2, m('Adını ve soyadını yaz.', 'Enter your full name.')],
  eposta: [(v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), m('E-postanı ad@ornek.com biçiminde yaz.', 'Enter your email like name@example.com.')],
  telefon: [(v) => !v.trim() || /^[\d\s()+-]{10,17}$/.test(v.trim()), m('Telefonu 05xx xxx xx xx biçiminde yaz ya da boş bırak.', 'Enter a valid phone number or leave it empty.')],
  onay: [(v, el) => el.checked, m('Göndermek için onay kutusunu işaretle.', 'Tick the consent box to send.')],
};
let denendi = false;
function denetle(ad) {
  const el = ad === 'saat' ? $('#saat-grup') : form.elements[ad], [kural, metin] = HATALAR[ad], tamam = kural(el.value, el);
  if (ad !== 'saat') el.setAttribute('aria-invalid', !tamam); $(`#h-${ad}`).textContent = tamam ? '' : c(metin); return tamam;
}
form.addEventListener('change', (e) => { if (e.target.name === 'gun' || e.target.name === 'bakim') saatleriCiz(); if (e.target.name === 'saat') { denetle('saat'); ozetle(); } });
form.addEventListener('focusout', (e) => { if (['ad', 'eposta', 'telefon'].includes(e.target.name) && (denendi || e.target.value)) denetle(e.target.name); });
form.addEventListener('input', (e) => { if (e.target.getAttribute('aria-invalid') === 'true') denetle(e.target.name); });
form.addEventListener('submit', async (e) => {
  e.preventDefault(); denendi = true;
  const hatali = Object.keys(HATALAR).filter((ad) => !denetle(ad));
  if (hatali.length) { (hatali[0] === 'saat' ? form.querySelector('[name=saat]:not(:disabled)') : form.elements[hatali[0]]).focus(); return; }
  dugme.disabled = true; sonuc.className = ''; sonuc.textContent = c(m('Gönderiliyor…', 'Sending…'));
  try {
    const y = await fetch(FORM_ADRESI, { method: 'POST', body: istekVerisi(), headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) }); if (!y.ok) throw new Error(y.status);
    const ad = form.elements.ad.value.trim().split(' ')[0], zaman = `${uzun(secili('gun'))}, ${saatYaz(secili('saat'))}`;
    form.reset(); denendi = false; gunleriCiz(); saatleriCiz(); sonuc.className = 'basari';
    sonuc.textContent = c(m(`Teşekkürler ${ad}. ${zaman} için isteğin gönderildi. Bu bir öğrenci projesi olduğu için gerçek randevu oluşturulmaz.`, `Thank you ${ad}. Your request for ${zaman} was sent. This is a student project, so no real appointment is made.`));
    sonuc.focus();
  } catch { sonuc.className = 'hata'; sonuc.textContent = c(m('İstek gönderilemedi. Bağlantını kontrol edip yeniden dene; yazdıkların duruyor.', 'The request was not sent. Check your connection and try again; your details are still here.')); }
  dugme.disabled = false;
});
// Diğer sayfalardan gelen seçim: iletisim.html?bakim=lazer
const istek = new URLSearchParams(location.search).get('bakim');
if (/^[a-z]+$/.test(istek || '')) { const r = form.querySelector(`[name=bakim][value=${istek}]`); if (r) r.checked = true; }
gunleriCiz(); saatleriCiz();
dilDegisince(() => { gunleriCiz(); saatleriCiz(); for (const ad of Object.keys(HATALAR)) if ($(`#h-${ad}`).textContent) denetle(ad); });
