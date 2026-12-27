// Etkileşim sayfasının kontrol paneli. Kartlar CIHAZLAR verisinden üretilir, elle yazılmaz.
import { CIHAZLAR, ODALAR, KATLAR, SENARYOLAR, durum, dinle, degistir, eylemYap, senaryoCalistir, sifirla, enerji, ag, oneriler, oneriUygula, calisiyor, odaHazirla, fanAcik, wcFan, kapiAcik, beklemeSuresi, PROGRAMLAR, RAPORLAR, checkin, seansBaslat, programSec, programBasaAl } from './klinik-durumu.js';
import { c, sayi, aktifDil, dilDegisince } from './dil.js';
import { ay, bildir } from './bilesenler.js';
import { sahneBaslat } from './sahne.js';
import { profilBul } from './profiller.js';

const $ = (s) => document.querySelector(s);
const m = (tr, en) => ({ tr, en });
let kat = 'tumu', oda = null, sekme = 'odalar', model = null, yenile = [], no = 0;

/** Kısa öğe kurucu: el('button', {class:'x', onclick:f}, 'yazı', çocuk) */
function el(ad, oz = {}, ...cocuk) {
  const e = document.createElement(ad);
  for (const [k, v] of Object.entries(oz)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : v != null && (v !== false || k.startsWith('aria-')) && e.setAttribute(k, v === true && !k.startsWith('aria-') ? '' : v);
  e.append(...cocuk.filter((x) => x != null)); return e;
}
const canli = (f) => { yenile.push(f); f(); };
const birim = (b) => (b === ' dk' ? c(m(' dk', ' min')) : b);

/** Cihazın altında görünen kısa durum yazısı. */
function durumYazisi(id) {
  const s = durum[id], w = CIHAZLAR[id].guc(s) * 1000, ac = c(m('Açık', 'On')), kapali = c(m('Kapalı', 'Off'));
  if (CIHAZLAR[id].isik && s.acik) return s.ton === 'uvc' ? c(m(`UV-C çalışıyor, ${s.kalan} dk kaldı`, `UV-C running, ${s.kalan} min left`)) : s.ton === 'lazer' ? c(m('Lazer Güvenlik, ışık kısık', 'Laser safety, dimmed')) : s.ton === 'spa' ? c(m('Sıcak şampanya tonu', 'Warm champagne tone')) : c(m('Soğuk beyaz, doğal ton', 'Cool white, natural tone'));
  if (id === 'kapi') return kapiAcik() ? c(m('Açık', 'Open')) : s.mod === 'oto' ? c(m('Hareket bekliyor', 'Waiting for motion')) : c(m('Kilitli', 'Locked'));
  if (id.startsWith('kacak')) return s.kacak ? c(m('Kaçak var, vana kapalı', 'Leak, valve closed')) : durum.bina.vana ? c(m('Kuru, vana açık', 'Dry, valve open')) : c(m('Vana kapalı', 'Valve closed'));
  if (id === 'sira') return s.acik ? c(m(`${s.no} numara içeride, ${s.bekleyen} danışan bekliyor`, `Number ${s.no} is in, ${s.bekleyen} waiting`)) : kapali;
  if (id === 'kiosk') return c(m(`Son numara ${s.son}, bekleme ${beklemeSuresi()} dk`, `Last number ${s.son}, wait ${beklemeSuresi()} min`));
  if (id === 'asansor') return [m('Zemin katta', 'On the ground floor'), m('1. katta', 'On the 1st floor'), m('2. katta', 'On the 2nd floor')].map(c)[s.kat];
  if (id === 'hava') return `AQI ${Math.round(s.aqi)}, CO₂ ${Math.round(s.co2)} ppm, ` + c(m(`nem %${Math.round(s.nem)}`, `humidity ${Math.round(s.nem)}%`)) + (fanAcik() ? c(m(', fan çalışıyor', ', fan running')) : '');
  if (id === 'fan') return c(m(`Nem %${Math.round(s.nem)}, `, `Humidity ${Math.round(s.nem)}%, `)) + (wcFan() ? c(m('fan çalışıyor', 'fan running')) : c(m('fan beklemede', 'fan idle')));
  if (id === 'dolap') return `${sayi(s.sicaklik)} °C, ` + (s.sicaklik > 8 ? c(m('çok sıcak, kapıyı kapat', 'too warm, close the door')) : s.kapi ? c(m('kapı açık', 'door open')) : c(m('uygun aralıkta', 'in the safe range')));
  if (id.startsWith('koltuk')) return s.sirt > 60 ? c(m('Dik', 'Upright')) : s.sirt < 30 ? c(m('Yatık', 'Reclined')) : c(m('Yarı yatık', 'Half reclined'));
  if (id === 'analizcihaz') return s.kalan > 0 ? c(m(`Taranıyor, ${s.kalan} dk kaldı`, `Scanning, ${s.kalan} min left`)) : s.hazir ? c(m('Rapor hazır', 'Report ready')) : c(m('Hazır', 'Ready'));
  if (id.startsWith('lazer-')) return s.acik ? c(m(`İşlemde, ${s.kalan} dk kaldı`, `In session, ${s.kalan} min left`)) : c(m('Beklemede', 'Standby'));
  if (id === 'jakuzi') return s.acik ? c(m(`Çalışıyor, ${s.sicaklik} °C`, `Running, ${s.sicaklik} °C`)) : kapali;
  if (id === 'cam') return s.acik ? c(m('Buzlu, içerisi görünmez', 'Frosted, nobody can see in')) : c(m('Saydam', 'Clear'));
  if (id === 'otoklav' && s.acik) return c(m(`Çalışıyor, ${s.kalan} dk kaldı`, `Running, ${s.kalan} min left`));
  if (id.startsWith('klozet')) return s.sifon ? c(m('Sifon çekiliyor', 'Flushing')) : `${s.oturak} °C`;
  if (CIHAZLAR[id].su) return s.acik ? c(m(`Akıyor, dakikada ${CIHAZLAR[id].su} L`, `Running, ${CIHAZLAR[id].su} L per minute`)) : kapali;
  if (id.startsWith('perde')) return s.aciklik === 0 ? c(m('Kapalı', 'Closed')) : s.aciklik === 100 ? c(m('Tam açık', 'Fully open')) : c(m('Aralık', 'Partly open'));
  return calisiyor(id) ? (w >= 1 ? `${ac}, ${Math.round(w)} W` : ac) : kapali;
}
function anahtarKur(id, alan, ad) {
  const g = el('input', { type: 'checkbox', role: 'switch', class: 'anahtar', 'aria-label': ad, onchange: () => { degistir(id, alan, g.checked); g.checked = durum[id][alan]; } });
  canli(() => { g.checked = durum[id][alan]; }); return g;
}
function ayarKur(id, a) {
  const x = CIHAZLAR[id], ad = c(a.ad), tam = `${c(ODALAR[x.oda].ad)} ${c(x.ad)}: ${ad}`;
  if (a.tur === 'anahtar') return el('div', { class: 'ayar satir' }, el('span', { class: 'ad' }, ad), anahtarKur(id, a.alan, tam));
  if (a.tur === 'eylem') { const b = el('button', { type: 'button', class: 'secenek', onclick: () => eylemYap(id, a.alan) }, ad); canli(() => { b.disabled = !!a.pasif?.(durum[id]); }); return b; }
  if (a.tur === 'secim') return el('fieldset', { class: 'ayar' }, el('legend', {}, ad), el('div', { class: 'secenekler' }, ...a.secenekler.map(([d, y]) => { const b = el('button', { type: 'button', class: 'secenek', onclick: () => degistir(id, a.alan, d) }, c(y)); canli(() => b.setAttribute('aria-pressed', durum[id][a.alan] === d)); return b; })));
  const kimlik = 'a' + ++no, g = el('input', { id: kimlik, type: 'range', min: a.min, max: a.max, step: a.adim, 'aria-label': tam, oninput: () => degistir(id, a.alan, +g.value) }), cikti = el('output', { for: kimlik });
  canli(() => { const d = durum[id][a.alan]; if (+g.value !== d) g.value = d; g.style.setProperty('--y', ((d - a.min) / (a.max - a.min)) * 100 + '%'); const y = (a.birim === '%' && aktifDil() === 'tr' ? `%${d}` : d + birim(a.birim)); g.setAttribute('aria-valuetext', y); cikti.innerHTML = (a.alan === 'parlaklik' ? ay(d / 100, 22) : '') + `<span>${y}</span>`; });
  return el('div', { class: 'ayar surgu' }, el('label', { for: kimlik }, ad), cikti, g);
}
/** Örnek cilt raporu: tarama bitince görünür. */
function raporKur() {
  const olc = (ad, deger) => { const g = el('meter', { min: 0, max: 100, 'aria-label': ad }), y = el('span'); return [el('li', {}, el('span', {}, ad), y, g), (v, yazi) => { g.value = v; y.textContent = yazi; }]; };
  const [nemS, nemY] = olc(c(m('Nem', 'Hydration'))), [yagS, yagY] = olc(c(m('Yağ dengesi', 'Oil balance'))), oneri = el('p');
  const kutu = el('div', { class: 'rapor' }, el('h4', {}, c(m('Örnek cilt raporu', 'Sample skin report'))), el('ul', { class: 'sinyal' }, nemS, yagS), oneri, el('p', { class: 'soluk kucuk' }, c(m('Örnek değerlerdir, tıbbi değerlendirme değildir.', 'Sample values, not a medical assessment.'))));
  canli(() => { const s = durum.analizcihaz, r = RAPORLAR[s.ornek]; kutu.hidden = !s.hazir; nemY(r.nem, aktifDil() === 'tr' ? `%${r.nem}` : `${r.nem}%`); yagY(r.yagDeger, c(r.yag)); oneri.textContent = c(m('Önerilen bakım: ', 'Suggested care: ')) + c(r.oneri) + '.'; });
  return kutu;
}
function cihazKur(id, odaAdi = false) {
  const x = CIHAZLAR[id], ana = x.ayarlar.find((a) => a.alan === 'acik'), kalan = x.ayarlar.filter((a) => a !== ana);
  const bas = el('h3', {}, (odaAdi ? c(ODALAR[x.oda].ad) + ': ' : '') + c(x.ad)), alt = el('p', { class: 'cihaz-durum' });
  const eylemler = kalan.filter((a) => a.tur === 'eylem');
  const k = el('section', { class: 'cihaz', id: 'c-' + id }, el('div', { class: 'cihaz-bas' }, el('div', {}, bas, alt), ana ? anahtarKur(id, 'acik', `${c(ODALAR[x.oda].ad)} ${c(x.ad)}`) : null), ...(odaAdi ? [] : kalan.filter((a) => a.tur !== 'eylem').map((a) => ayarKur(id, a))), eylemler.length && !odaAdi ? el('div', { class: 'secenekler' }, ...eylemler.map((a) => ayarKur(id, a))) : null);
  if (id === 'analizcihaz' && !odaAdi) k.append(raporKur());
  canli(() => { const y = durumYazisi(id); if (alt.textContent !== y) alt.textContent = y; k.classList.toggle('uyari', id.startsWith('kacak') ? durum[id].kacak : id === 'dolap' && durum[id].sicaklik > 8); });
  return k;
}

/* Sekmeler */
function odalarSekmesi() {
  const liste = Object.keys(ODALAR).filter((o) => kat === 'tumu' || ODALAR[o].kat === kat);
  if (kat === 'tumu' && !oda) {
    const kutu = el('div'), acik = () => Object.keys(CIHAZLAR).filter((id) => CIHAZLAR[id].ayarlar.some((a) => a.alan === 'acik') && durum[id].acik);
    let onceki = '';
    const ciz = () => { const a = acik(), iz = a.join(); if (iz === onceki) return; onceki = iz; const odak = document.activeElement?.closest?.('.cihaz')?.id; const sakla = yenile; yenile = []; kutu.replaceChildren(...a.map((id) => cihazKur(id, true))); kutu._y = yenile; yenile = sakla; if (odak && !document.activeElement?.closest?.('.cihaz')) (document.getElementById(odak)?.querySelector('input') || $('#oda-baslik'))?.focus(); };
    canli(() => { ciz(); kutu._y.forEach((f) => f()); });
    return [el('h2', { id: 'oda-baslik', tabindex: '-1' }, c(m('Şu an açık cihazlar', 'Devices on right now'))), el('p', { class: 'soluk' }, c(m('Ayarları görmek için bir kat seç ya da binada bir nesneye dokun.', 'Pick a floor or tap an object in the building to see its settings.'))), kutu];
  }
  if (!liste.includes(oda)) oda = liste[0];
  return [liste.length > 1 ? el('div', { class: 'secenekler', role: 'group', 'aria-label': c(m('Odalar', 'Rooms')) }, ...liste.map((o) => el('button', { type: 'button', class: 'secenek', 'data-oda': o, 'aria-pressed': o === oda, onclick: () => { oda = o; model?.odaSec(o); ciz(`[data-oda="${o}"]`); } }, c(ODALAR[o].ad)))) : null,
    el('h2', { id: 'oda-baslik', tabindex: '-1' }, c(ODALAR[oda].ad)), ...Object.keys(CIHAZLAR).filter((id) => CIHAZLAR[id].oda === oda).map((id) => cihazKur(id))];
}
function senaryoSekmesi() {
  const kutu = el('ul', { class: 'satirlar' }); let onceki = null;
  canli(() => {
    const o = oneriler(), iz = o.map((x) => x.id).join(); if (iz === onceki) return; onceki = iz;
    kutu.replaceChildren(...(o.length ? o.map((x) => el('li', {}, el('p', {}, c(x.metin)), el('button', { type: 'button', class: 'dugme kucuk-d', style: 'justify-self:start', onclick: () => { oneriUygula(x.id); bildir(c(m('Öneri uygulandı.', 'Suggestion applied.'))); $('#oneri-baslik')?.focus(); } }, c(m('Uygula', 'Apply'))))) : [el('li', {}, c(m('Şimdilik öneri yok, klinik dengede.', 'No suggestions for now, the clinic is in balance.')))]));
  });
  return [el('h2', {}, c(m('Tek dokunuşla bütün klinik', 'The whole clinic in one tap'))),
    el('div', { class: 'secenekler' }, ...Object.entries(SENARYOLAR).map(([id, s]) => { const b = el('button', { type: 'button', class: 'secenek', onclick: () => { if (!senaryoCalistir(id)) return; if (s.kat) katDegis(s.kat, false); if (s.oda) model?.odaSec(s.oda); bildir(c(s.ad) + c(m(' açıldı.', ' is on.'))); } }, c(s.ad)); canli(() => b.setAttribute('aria-pressed', durum.bina.senaryo === id)); return b; })),
    el('h2', { id: 'oneri-baslik', tabindex: '-1', style: 'margin-top:28px' }, c(m('AI Asistan önerileri', 'AI assistant suggestions'))),
    el('p', { class: 'soluk kucuk', style: 'margin-block:6px 14px' }, c(m('Demo: öneriler kliniğin durumuna bakan kurallarla bu tarayıcıda üretilir.', 'Demo: suggestions come from rules that run in this browser.'))), kutu,
    el('button', { type: 'button', class: 'dugme ikincil kucuk-d', style: 'margin-top:28px', onclick: () => { sifirla(); bildir(c(m('Klinik başlangıç haline döndü.', 'The clinic is back to its starting state.'))); } }, c(m('Kliniği başa al', 'Reset the clinic')))];
}
const olcum = (ad, f) => { const dd = el('dd'); canli(() => { dd.textContent = f(); }); return el('div', {}, el('dt', {}, ad), dd); };
function enerjiSekmesi() {
  const akis = el('p', { class: 'akis' }), pil = el('span', { style: 'display:inline-block;vertical-align:middle;margin-right:10px' });
  canli(() => {
    const e = enerji(), k = (n) => sayi(Math.abs(n)) + ' kW'; pil.innerHTML = ay(durum.bina.batarya / 100, 40);
    akis.textContent = e.uretim >= e.tuketim ? c(m(`Güneş kliniği besliyor, ${e.batarya > 0.05 ? k(e.batarya) + ' bataryaya' : ''}${e.batarya > 0.05 && e.sebeke > 0.05 ? ', ' : ''}${e.sebeke > 0.05 ? k(e.sebeke) + ' şebekeye' : ''} gidiyor.`, `Solar powers the clinic, ${e.batarya > 0.05 ? k(e.batarya) + ' goes to the battery' : ''}${e.batarya > 0.05 && e.sebeke > 0.05 ? ' and ' : ''}${e.sebeke > 0.05 ? k(e.sebeke) + ' goes to the grid' : ''}.`))
      : e.sebeke < -0.05 ? c(m(`Batarya yetmiyor, şebekeden ${k(e.sebeke)} alınıyor.`, `The battery is not enough, ${k(e.sebeke)} comes from the grid.`)) : c(m(`${e.uretim ? 'Güneşin yetmediği yerde klinik' : 'Güneş yok, klinik'} bataryadan ${k(e.batarya)} kullanıyor.`, `${e.uretim ? 'Solar is not enough, so the' : 'No sun, the'} clinic draws ${k(e.batarya)} from the battery.`));
  });
  const batarya = olcum(c(m('Batarya', 'Battery')), () => (aktifDil() === 'tr' ? '%' : '') + Math.round(durum.bina.batarya) + (aktifDil() === 'tr' ? '' : '%'));
  batarya.prepend(pil);
  const h = durum.hava, yuzde = (n) => (aktifDil() === 'tr' ? '%' + Math.round(n) : Math.round(n) + '%');
  return [el('h2', {}, c(m('Canlı enerji', 'Live energy'))),
    el('div', { class: 'secenekler', role: 'group', 'aria-label': c(m('Hava durumu', 'Weather')) }, ...[['gunduz', m('Gündüz', 'Day')], ['bulut', m('Bulutlu', 'Cloudy')], ['gece', m('Gece', 'Night')]].map(([d, y]) => { const b = el('button', { type: 'button', class: 'secenek', onclick: () => degistir('bina', 'hava', d) }, c(y)); canli(() => b.setAttribute('aria-pressed', durum.bina.hava === d)); return b; })), akis,
    el('dl', { class: 'olcum' }, olcum(c(m('Güneş üretimi', 'Solar output')), () => sayi(enerji().uretim) + ' kW'), olcum(c(m('Toplam tüketim', 'Total use')), () => sayi(enerji().tuketim, 2) + ' kW'), batarya, olcum(c(m('Tahmini aylık tasarruf', 'Estimated monthly saving')), () => (aktifDil() === 'tr' ? `%${enerji().tasarruf}` : `${enerji().tasarruf}%`)), olcum(c(m('Kullanılan su', 'Water used')), () => sayi(durum.bina.litre) + ' L')),
    el('h2', {}, c(m('Lounge havası', 'Lounge air'))),
    el('dl', { class: 'olcum' }, olcum(c(m('Hava kalitesi (AQI)', 'Air quality (AQI)')), () => Math.round(h.aqi)), olcum('CO₂', () => Math.round(h.co2) + ' ppm'), olcum(c(m('Nem', 'Humidity')), () => yuzde(h.nem)), olcum(c(m('HEPA fanı', 'HEPA fan')), () => (fanAcik() ? c(m('Çalışıyor', 'Running')) : c(m('Beklemede', 'Idle'))))),
    el('p', { class: 'soluk kucuk' }, c(m('Değerler simülasyondur. Bir saniye, klinikte bir dakika sayılır.', 'Values are simulated. One second counts as one minute in the clinic.')))];
}
function agSekmesi() {
  const durumP = el('p', { class: 'akis' }), kesinti = el('button', { type: 'button', class: 'dugme kucuk-d', onclick: () => degistir('bina', 'internet', !durum.bina.internet) });
  const satir = (ad, k) => { const o = el('meter', { min: 0, max: 100, 'aria-label': ad }), y = el('span'); canli(() => { const s = ag().sinyal[k]; o.value = s; y.textContent = aktifDil() === 'tr' ? `%${s}` : `${s}%`; }); return el('li', {}, el('span', {}, ad), y, o); };
  canli(() => { const v = durum.bina.internet; kesinti.textContent = v ? c(m('İnternet kesintisi testi', 'Internet outage test')) : c(m('İnterneti geri getir', 'Restore the internet')); durumP.textContent = v ? c(m('Fiber bağlı, klinik çevrimiçi.', 'Fibre connected, the clinic is online.')) : c(m('İnternet yok. KNX, Zigbee ve Matter cihazları yerel ağda çalışıyor, UPS modemi besliyor. Işıkları ve perdeleri dene.', 'No internet. KNX, Zigbee and Matter devices run on the local network and the UPS powers the gateway. Try the lights and curtains.')); });
  return [el('h2', { style: 'margin-bottom:14px' }, c(m('Fiber ve Mesh Wi-Fi', 'Fibre and mesh Wi-Fi'))), durumP,
    el('dl', { class: 'olcum' }, olcum(c(m('İnternet hızı', 'Internet speed')), () => ag().hiz + ' Mbps'), olcum(c(m('Yerel ağdaki cihaz', 'Devices on the local network')), () => ag().cihaz), olcum('UPS', () => (ag().cevrimici ? c(m('Hazır', 'Ready')) : c(m('Devrede', 'Active'))))),
    el('ul', { class: 'sinyal' }, satir(c(m('Zemin kat, ana modem', 'Ground floor, main gateway')), 'zemin'), satir(c(m('1. kat, Mesh düğümü', '1st floor, mesh node')), 'birinci'), satir(c(m('2. kat, Mesh düğümü', '2nd floor, mesh node')), 'ikinci')), kesinti];
}
/** Seans takibi: örnek danışanın ilerlemesi, check-in ve seans başlatma. */
function seansSekmesi() {
  const kutu = el('div'); let onceki = '';
  canli(() => {
    const s = durum.seans, p = PROGRAMLAR[s.program], n = s[s.program], bitti = n >= p.toplam, kalan = durum['lazer-' + p.oda.slice(-1)].kalan, iz = [s.program, n, s.checkin, s.suren].join();
    if (iz !== onceki) {
      const odak = kutu.contains(document.activeElement); onceki = iz;
      const t = new Date(); t.setDate(t.getDate() + (s.suren || s.checkin ? 0 : p.ara)); if (!t.getDay()) t.setDate(t.getDate() + 1);
      kutu.replaceChildren(
        el('div', { class: 'secenekler', role: 'group', 'aria-label': c(m('Program', 'Programme')) }, ...Object.entries(PROGRAMLAR).map(([id, x]) => el('button', { type: 'button', class: 'secenek', 'aria-pressed': id === s.program, disabled: s.suren, onclick: () => programSec(id) }, c(x.ad)))),
        el('p', { class: 'seans-sayi', tabindex: '-1' }, `${n}/${p.toplam} `, el('span', {}, c(m('seans tamam', 'sessions done')))),
        el('ol', { class: 'seans-cubuk', 'aria-hidden': 'true' }, ...Array.from({ length: p.toplam }, (_, i) => el('li', { class: i < n ? 'dolu' : i === n && s.suren ? 'suren' : '' }))),
        el('dl', { class: 'olcum' }, el('div', {}, el('dt', {}, c(m('Danışan', 'Client'))), el('dd', {}, 'Deniz K.')), el('div', {}, el('dt', {}, c(m('Sonraki randevu', 'Next appointment'))), el('dd', {}, bitti ? '–' : s.suren || s.checkin ? c(m('Bugün', 'Today')) : t.toLocaleDateString(aktifDil() === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long' })))),
        el('p', { class: 'akis seans-durum' }),
        el('div', { class: 'dugmeler', style: 'margin-top:16px' }, bitti ? el('button', { type: 'button', class: 'dugme kucuk-d', onclick: programBasaAl }, c(m('Programı başa al', 'Restart the programme')))
          : !s.checkin ? el('button', { type: 'button', class: 'dugme kucuk-d', onclick: checkin }, c(m('Check-in yap', 'Check in')))
            : el('button', { type: 'button', class: 'dugme kucuk-d', disabled: s.suren, onclick: () => { seansBaslat(); if (!durum.seans.suren) return; katDegis('uygulama', false); model?.odaSec(p.oda); } }, c(m('Seansı başlat', 'Start the session')))));
      if (odak) (kutu.querySelector('.dugme:not(:disabled)') || kutu.querySelector('.seans-sayi')).focus();
    }
    const y = bitti ? c(m('Program tamamlandı.', 'The programme is complete.')) : s.suren ? c(m(`${c(ODALAR[p.oda].ad)} içinde seans sürüyor, ${kalan} dk kaldı.`, `Session running in ${c(ODALAR[p.oda].ad)}, ${kalan} min left.`)) : s.checkin ? c(m('Check-in tamam, oda hazır.', 'Checked in, the room is ready.')) : c(m('Geldiğinde check-in yap, oda sana göre hazırlansın.', 'Check in when you arrive and the room gets ready for you.'));
    const g = kutu.querySelector('.seans-durum'); if (g.textContent !== y) g.textContent = y;
  });
  return [el('h2', { style: 'margin-bottom:4px' }, c(m('Seans takibi', 'Session tracking'))), el('p', { class: 'soluk kucuk' }, c(m('Örnek danışan. Gerçek kişi ya da sağlık verisi yoktur.', 'A sample client. No real person or health data.'))), kutu];
}
const SEKMELER = { odalar: [m('Odalar', 'Rooms'), odalarSekmesi], seans: [m('Seans', 'Sessions'), seansSekmesi], senaryo: [m('Senaryolar', 'Scenes'), senaryoSekmesi], enerji: [m('Enerji ve hava', 'Energy and air'), enerjiSekmesi], ag: [m('Ağ', 'Network'), agSekmesi] };

function ciz(odak) {
  yenile = [];
  const p = $('#panel');
  p.replaceChildren(el('div', { class: 'secenekler', role: 'group', 'aria-label': c(m('Panel bölümleri', 'Panel sections')), style: 'margin-top:0' }, ...Object.entries(SEKMELER).map(([id, [ad]]) => el('button', { type: 'button', class: 'secenek', 'data-sekme': id, 'aria-pressed': id === sekme, onclick: () => { sekme = id; ciz(`[data-sekme="${id}"]`); } }, c(ad)))), ...SEKMELER[sekme][1]().filter(Boolean));
  if (odak) p.querySelector(odak)?.focus({ preventScroll: true });
}
function katCubugu() {
  $('#katlar').replaceChildren(...Object.entries(KATLAR).map(([id, ad]) => el('button', { type: 'button', class: 'secenek', 'data-kat': id, 'aria-pressed': id === kat, onclick: () => katDegis(id) }, c(ad))));
}
function katDegis(k, odalara = true) {
  kat = k; model?.katSec(k);
  document.querySelectorAll('[data-kat]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.kat === k));
  if (odalara) { sekme = 'odalar'; oda = null; ciz(); }
}
/** 3D'de bir nesneye dokunulunca panel o cihaza gider. */
function cihaziGoster(id) {
  const o = CIHAZLAR[id].oda;
  sekme = 'odalar';
  if (kat === 'tumu') { oda = null; ciz(); } else if (oda !== o || !document.getElementById('c-' + id)) { oda = o; ciz(); }
  const k = document.getElementById('c-' + id); if (!k) { bildir(`${c(ODALAR[o].ad)} ${c(CIHAZLAR[id].ad)}: ${durumYazisi(id)}`); return; }
  const p = $('#panel'); if (p.scrollHeight > p.clientHeight + 4) p.scrollTo({ top: k.offsetTop - p.offsetTop - 90, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  k.classList.remove('secili'); void k.offsetWidth; k.classList.add('secili');
}

dinle((id, neden, mesaj) => { yenile.forEach((f) => f()); if (mesaj) bildir(c(mesaj), (id.startsWith('kacak') && durum[id].kacak) || (id === 'dolap' && durum[id].sicaklik > 8)); });
dilDegisince(() => { katCubugu(); ciz(); });
// Cilt testinden gelen ziyaretçi: odası ve ışığı hazır açılır (etkilesim.html?profil=nem)
const profil = profilBul('profil'), istek = profil ? profil.oda : location.hash.slice(1);
if (profil) { odaHazirla(profil.oda, profil.isik); history.replaceState(null, '', location.pathname + '#' + profil.oda); }
if (ODALAR[istek]) { oda = istek; kat = ODALAR[istek].kat; } else if (SEKMELER[istek]) sekme = istek;
katCubugu(); ciz();
// Bilgisayarda 3D bina hemen, telefonda ilk dokunuşta kurulur: sayfa hızlı açılır, mobil veri boşa gitmez.
const sahneKap = $('#sahne'), acDugme = $('#sahne-ac');
let basladi = false;
async function modelAc() {
  if (basladi) return; basladi = true; acDugme.hidden = true;
  model = await sahneBaslat(sahneKap, { kat, tekerlek: true, kaydir: -0.15, secildi: cihaziGoster });
  if (model && profil) { model.katSec('tumu', true); model.odaSec(oda); bildir(c(m('Odan hazır: ', 'Your room is ready: ')) + c(profil.yer) + ', ' + c(profil.isikAd) + '.'); }
  else if (model && oda && oda === istek) model.odaSec(oda, true); else model?.katSec(kat, true);
}
if (profil || matchMedia('(min-width: 1024px)').matches) modelAc();
else ['click', 'change'].forEach((o) => $('main').addEventListener(o, modelAc, { once: true }));
