// Luna Clinic'in tek doğruluk kaynağı. Panel de 3D sahne de buradaki durumu okur ve buradan değiştirir.
// Cihazlar veridir: yeni cihaz eklemek için CIHAZLAR listesine bir satır eklemek yeterli.
const m = (tr, en) => ({ tr, en });

export const KATLAR = { tumu: m('Tümü', 'All'), karsilama: m('Karşılama', 'Reception'), uygulama: m('Cilt Analiz ve Lazer', 'Skin analysis and laser'), ust: m('Üst Kat ve Çatı', 'Top floor and roof') };
export const ODALAR = {
  giris: { kat: 'karsilama', ad: m('Giriş', 'Entrance') }, lounge: { kat: 'karsilama', ad: m('VIP Lounge', 'VIP lounge') }, resepsiyon: { kat: 'karsilama', ad: m('Resepsiyon', 'Front desk') },
  wc: { kat: 'karsilama', ad: m('Akıllı WC', 'Smart WC') }, avlu: { kat: 'karsilama', ad: m('Veranda', 'Veranda') }, bahce: { kat: 'karsilama', ad: m('Bahçe', 'Garden') },
  analiz: { kat: 'uygulama', ad: m('Cilt Analiz Odası', 'Skin analysis room') }, lazer1: { kat: 'uygulama', ad: m('Lazer Odası 1', 'Laser room 1') }, lazer2: { kat: 'uygulama', ad: m('Lazer Odası 2', 'Laser room 2') },
  spa: { kat: 'uygulama', ad: m('Spa Odası', 'Spa room') }, hazirlik: { kat: 'uygulama', ad: m('Hazırlık', 'Prep room') }, koridor: { kat: 'uygulama', ad: m('Koridor', 'Corridor') },
  uzman: { kat: 'ust', ad: m('Dermatolog Odası', 'Dermatologist’s office') }, soguk: { kat: 'ust', ad: m('Serum ve Soğuk Zincir', 'Serum and cold chain') }, koridor2: { kat: 'ust', ad: m('Üst Koridor', 'Upper corridor') }, teras: { kat: 'ust', ad: m('Çatı Terası', 'Roof terrace') },
};

// Ayar türleri: anahtar (aç/kapa), aralik (sürgü), secim (tek seçim), eylem (düğme)
const acik = { alan: 'acik', tur: 'anahtar' };
const aralik = (alan, ad, min, max, birim, adim = 1) => ({ alan, ad, tur: 'aralik', min, max, birim, adim });
const secim = (alan, ad, ...secenekler) => ({ alan, ad, tur: 'secim', secenekler });
const anahtar = (alan, ad) => ({ alan, ad, tur: 'anahtar' });
const eylem = (alan, ad, pasif) => ({ alan, ad, tur: 'eylem', pasif });
const PARLAKLIK = aralik('parlaklik', m('Parlaklık', 'Brightness'), 5, 100, '%', 5);
const OTO = [['oto', m('Otomatik', 'Automatic')], ['acik', m('Açık', 'On')], ['kapali', m('Kapalı', 'Off')]];

export const CIHAZLAR = {};
const ekle = (id, oda, ad, bas, ayarlar, guc = () => 0, ek = {}) => { CIHAZLAR[id] = { id, oda, ad, bas, ayarlar, guc, ...ek }; };

/* A. Karşılama */
ekle('kiosk', 'giris', m('Check-in kiosku', 'Check-in kiosk'), { son: 14 }, [eylem('qr', m('QR kodu okut', 'Scan a QR code'), () => durum.sira.bekleyen >= 6)], () => 0.06, { surekli: true });
ekle('kapi', 'giris', m('Sensörlü kapı', 'Sensor door'), { mod: 'oto', tetik: 0 }, [secim('mod', m('Çalışma şekli', 'Mode'), ...OTO), eylem('sensor', m('Sensörü test et', 'Test the sensor'), (s) => s.mod !== 'oto')], () => 0.03);
ekle('sira', 'lounge', m('Danışan ekranı', 'Guest screen'), { acik: true, no: 12, bekleyen: 2 }, [acik, eylem('cagir', m('Sıradaki danışanı çağır', 'Call the next guest'), (s) => !s.bekleyen || !s.acik)], (s) => s.acik * 0.12);
ekle('asansor', 'lounge', m('Asansör', 'Lift'), { kat: '0' }, [secim('kat', m('Kabin nerede?', 'Where is the car?'), ['0', m('Zemin', 'Ground')], ['1', m('1. Kat', '1st')], ['2', m('2. Kat', '2nd')])], () => 0.05, { surekli: true });

/* B. Ambiyans: her odada ışık, parlaklık ve ışık modu */
const TON = [['dogal', m('Doğal', 'Natural')], ['spa', m('Spa', 'Spa')], ['lazer', m('Lazer Güvenlik', 'Laser safety')], ['uvc', m('UV-C', 'UV-C')]];
const LAMBALAR = { giris: [1, 70, 'spa'], lounge: [1, 75, 'spa'], resepsiyon: [1, 80, 'spa'], wc: [1, 60, 'dogal'], avlu: [1, 50, 'spa'], bahce: [0, 60, 'spa'], koridor: [1, 60, 'spa'], analiz: [1, 85, 'dogal'], lazer1: [1, 70, 'dogal'], lazer2: [1, 60, 'dogal'], spa: [1, 60, 'spa'], hazirlik: [1, 80, 'dogal'], uzman: [1, 75, 'dogal'], soguk: [1, 80, 'dogal'], koridor2: [1, 55, 'spa'], teras: [0, 60, 'spa'] };
const DISARI = ['avlu', 'bahce', 'teras'];
for (const [oda, [ac, p, ton]] of Object.entries(LAMBALAR)) ekle('isik-' + oda, oda, m('Ambiyans ışığı', 'Ambient light'), { acik: !!ac, parlaklik: p, ton, kalan: 0 },
  [acik, PARLAKLIK, secim('ton', m('Işık modu', 'Light mode'), ...(DISARI.includes(oda) ? TON.slice(0, 2) : TON))], (s) => s.acik * s.parlaklik * (s.ton === 'uvc' ? 0.0012 : s.ton === 'lazer' ? 0.0002 : 0.0004), { isik: true });
const KLIMA_ODA = ['lounge', 'analiz', 'lazer1', 'lazer2', 'uzman'], PERDE_ODA = ['lounge', 'analiz', 'lazer1', 'lazer2', 'uzman'];
const KLIMA_MOD = secim('mod', m('Mod', 'Mode'), ['isitma', m('Isıtma', 'Heat')], ['sogutma', m('Soğutma', 'Cool')], ['eco', m('Eco', 'Eco')]);
for (const oda of KLIMA_ODA) ekle('klima-' + oda, oda, m('Klima', 'Climate'), { acik: oda !== 'uzman', sicaklik: oda.startsWith('lazer') ? 21 : 23, mod: 'eco' },
  [acik, aralik('sicaklik', m('Sıcaklık', 'Temperature'), 18, 28, '°C'), KLIMA_MOD], (s) => s.acik * (s.mod === 'eco' ? 0.4 : 0.75 + Math.abs(s.sicaklik - 23) * 0.05));
for (const oda of PERDE_ODA) ekle('perde-' + oda, oda, m('Perde', 'Curtain'), { aciklik: oda === 'lazer2' ? 30 : 80 }, [aralik('aciklik', m('Açıklık', 'Opening'), 0, 100, '%', 5)]);
ekle('cam', 'lazer2', m('Mahremiyet camı', 'Privacy glass'), { acik: true }, [acik], (s) => s.acik * 0.02);

/* C. Cilt analizi ve lazer */
ekle('analizcihaz', 'analiz', m('Cilt analiz cihazı', 'Skin analyser'), { kalan: 0, hazir: false, ornek: 0 }, [eylem('analizet', m('Örnek analizi başlat', 'Start a sample analysis'), (s) => s.kalan > 0)], (s) => 0.05 + (s.kalan > 0) * 0.4, { surekli: true });
ekle('muayene', 'analiz', m('LED muayene ışığı', 'LED exam light'), { acik: false, parlaklik: 80, ton: 'beyaz' }, [acik, PARLAKLIK, secim('ton', m('Işık tonu', 'Light tone'), ['beyaz', m('Beyaz', 'White')], ['sicak', m('Sıcak', 'Warm')])], (s) => s.acik * 0.04);
for (const n of [1, 2]) {
  ekle('lazer-' + n, 'lazer' + n, m('Lazer ünitesi', 'Laser unit'), { acik: false, kalan: 0 }, [acik], (s) => s.acik * 1.4);
  ekle('koltuk-' + n, 'lazer' + n, m('Akıllı koltuk', 'Smart treatment chair'), { sirt: n === 1 ? 45 : 20 }, [aralik('sirt', m('Sırt açısı', 'Backrest angle'), 10, 80, '°', 5)], () => 0.03, { surekli: true });
}

ekle('jakuzi', 'spa', m('Jakuzi', 'Hot tub'), { acik: false, sicaklik: 37 }, [acik, aralik('sicaklik', m('Su sıcaklığı', 'Water temperature'), 34, 40, '°C')], (s) => s.acik * (0.9 + (s.sicaklik - 34) * 0.1));
ekle('difuzor', 'spa', m('Aroma difüzörü', 'Aroma diffuser'), { acik: false, koku: 'lavanta' }, [acik, secim('koku', m('Koku', 'Scent'), ['lavanta', m('Lavanta', 'Lavender')], ['gul', m('Gül', 'Rose')], ['portakal', m('Portakal çiçeği', 'Orange blossom')])], (s) => s.acik * 0.02);

/* D. Hijyen, hava, su ve soğuk zincir */
ekle('hava', 'lounge', m('HEPA hava temizleyici', 'HEPA air purifier'), { mod: 'oto', aqi: 28, co2: 620, nem: 46, calis: false }, [secim('mod', m('Fan', 'Fan'), ...OTO), eylem('kalabalik', m('Yoğunluk testi', 'Crowd test'))], () => fanAcik() * 0.25);
ekle('dolap', 'soguk', m('Soğuk zincir dolabı', 'Cold chain fridge'), { hedef: 5, sicaklik: 5, kapi: false }, [aralik('hedef', m('Hedef sıcaklık', 'Target temperature'), 2, 8, '°C'), anahtar('kapi', m('Kapı açık testi', 'Open door test'))], (s) => 0.12 + s.kapi * 0.1, { surekli: true });
ekle('otoklav', 'hazirlik', m('Alet sterilizatörü', 'Instrument steriliser'), { acik: false, kalan: 0 }, [acik], (s) => s.acik * 1.4);
for (const [oda, ad] of [['wc', m('Temassız lavabo', 'Touchless basin')], ['hazirlik', m('Lavabo', 'Sink')]]) ekle('lavabo-' + oda, oda, ad, { acik: false }, [acik], undefined, { su: 4 });
ekle('klozet-wc', 'wc', m('Akıllı klozet', 'Smart toilet'), { kapak: false, oturak: 32, geceisigi: true, sifon: 0 }, [anahtar('kapak', m('Kapak açık', 'Lid open')), aralik('oturak', m('Oturak ısısı', 'Seat heat'), 28, 40, '°C'), anahtar('geceisigi', m('Gece ışığı', 'Night light')), eylem('sifonla', m('Sifonu çek', 'Flush'), (s) => s.sifon > 0)], () => 0.02, { surekli: true });
ekle('fan', 'wc', m('Nem sensörlü fan', 'Humidity fan'), { mod: 'oto', nem: 48, calis: false }, [secim('mod', m('Fan', 'Fan'), ...OTO), eylem('nemlendir', m('Nemi yükselt', 'Raise humidity'))], () => wcFan() * 0.03);
for (const oda of ['wc', 'hazirlik']) ekle('kacak-' + oda, oda, m('Su kaçak sensörü', 'Leak sensor'), { kacak: false }, [eylem('kacaktest', m('Kaçak testi', 'Leak test'), (s) => s.kacak), eylem('vanaac', m('Vanayı aç', 'Open the valve'), () => durum.bina.vana)]);

/* Senaryolar: cihaz -> değişecek alanlar */
const ISIKLAR = Object.keys(LAMBALAR).map((o) => 'isik-' + o), ICERI = Object.keys(LAMBALAR).filter((o) => !DISARI.includes(o));
/** {oda: [parlaklık, mod]} -> bütün ışıkların ayarı; listede olmayan oda kapanır. */
const isiklar = (ac) => Object.fromEntries(ISIKLAR.map((id) => { const x = ac[id.slice(5)]; return [id, x ? { acik: true, parlaklik: x[0], ton: x[1], kalan: 0 } : { acik: false, kalan: 0 }]; }));
const perdeler = (n) => Object.fromEntries(PERDE_ODA.map((o) => ['perde-' + o, { aciklik: n }]));
const klimalar = (f) => Object.fromEntries(KLIMA_ODA.map((o) => ['klima-' + o, f(o)]));
const DUR = { 'lazer-1': { acik: false, kalan: 0 }, 'lazer-2': { acik: false, kalan: 0 }, muayene: { acik: false } };
export const SENARYOLAR = {
  sabah: { ad: m('Sabah Açılış', 'Morning opening'), ayar: { ...isiklar(Object.fromEntries(Object.entries(LAMBALAR).filter(([, x]) => x[0]).map(([o, x]) => [o, [x[1], x[2]]]))), ...perdeler(80), ...klimalar((o) => ({ acik: o !== 'uzman', mod: 'eco' })), ...DUR, sira: { acik: true }, kapi: { mod: 'oto' }, hava: { mod: 'oto' } } },
  analiz: { ad: m('Cilt Analiz Modu', 'Skin analysis'), ayar: { 'isik-analiz': { acik: true, parlaklik: 90, ton: 'dogal', kalan: 0 }, muayene: { acik: true, parlaklik: 90, ton: 'beyaz' }, 'perde-analiz': { aciklik: 0 }, 'klima-analiz': { acik: true, sicaklik: 23, mod: 'eco' } }, kat: 'uygulama', oda: 'analiz' },
  lazer: { ad: m('Lazer Seansı', 'Laser session'), ayar: { 'isik-lazer1': { acik: true, parlaklik: 40, ton: 'lazer', kalan: 0 }, 'lazer-1': { acik: true, kalan: 20 }, 'koltuk-1': { sirt: 20 }, 'perde-lazer1': { aciklik: 0 }, 'klima-lazer1': { acik: true, sicaklik: 20, mod: 'sogutma' } }, kat: 'uygulama', oda: 'lazer1' },
  spa: { ad: m('Spa ve Rahatlama', 'Spa and relax'), ayar: { ...Object.fromEntries(['lounge', 'koridor', 'spa'].map((o) => ['isik-' + o, { acik: true, parlaklik: o === 'spa' ? 55 : 45, ton: 'spa', kalan: 0 }])), jakuzi: { acik: true, sicaklik: 37 }, difuzor: { acik: true }, cam: { acik: true } }, kat: 'uygulama', oda: 'spa' },
  uvc: { ad: m('UV-C Sterilizasyon', 'UV-C sterilisation'), ayar: { ...DUR, analizcihaz: { kalan: 0 }, ...Object.fromEntries(['analiz', 'lazer1', 'lazer2'].map((o) => ['isik-' + o, { acik: true, parlaklik: 100, ton: 'uvc', kalan: 20 }])), ...Object.fromEntries(['analiz', 'lazer1', 'lazer2'].map((o) => ['perde-' + o, { aciklik: 0 }])), hava: { mod: 'acik' } }, kat: 'uygulama' },
  gece: { ad: m('Gece Kapanış', 'Night closing'), ayar: { ...isiklar({ koridor: [10, 'spa'], bahce: [40, 'spa'], avlu: [30, 'spa'] }), ...perdeler(0), ...klimalar(() => ({ acik: false })), ...DUR, jakuzi: { acik: false }, difuzor: { acik: false }, sira: { acik: false }, hava: { mod: 'oto' }, kapi: { mod: 'kapali' } } },
};

/* Durum, kayıt ve dinleyiciler */
const ANAHTAR = 'luna-clinic-1';
const ILK = { bina: { hava: 'gunduz', batarya: 78, internet: true, vana: true, litre: 0, senaryo: 'sabah' }, seans: { program: 'lazer', lazer: 4, cilt: 2, checkin: false, suren: false } };
for (const [id, x] of Object.entries(CIHAZLAR)) ILK[id] = x.bas;
export const durum = structuredClone(ILK);
try {
  const kayit = JSON.parse(localStorage.getItem(ANAHTAR) || '{}');
  for (const id in durum) for (const a in durum[id]) if (typeof kayit[id]?.[a] === typeof durum[id][a]) durum[id][a] = kayit[id][a];
} catch { /* bozuk ya da engelli kayıt: varsayılan klinik */ }
durum.bina.internet = true;
const dinleyenler = new Set();
/** f(degisenId, neden, mesaj) her değişiklikte çağrılır. neden: 'kullanici' | 'zaman' | 'senaryo' | 'bildirim' */
export const dinle = (f) => { dinleyenler.add(f); return () => dinleyenler.delete(f); };
function yay(id, neden = 'kullanici', mesaj) {
  if (neden !== 'zaman') try { localStorage.setItem(ANAHTAR, JSON.stringify(durum)); } catch { /* kaydedilemedi */ }
  dinleyenler.forEach((f) => f(id, neden, mesaj));
}

/* Hesaplanan değerler */
export const kapiAcik = () => durum.kapi.mod === 'acik' || (durum.kapi.mod === 'oto' && durum.kapi.tetik > 0);
/** 3D için oda parlaklığı: Lazer Güvenlik modu ışığı kısar. */
export const isikSeviye = (id) => { const s = durum[id]; return s.acik ? (s.parlaklik / 100) * (s.ton === 'lazer' ? 0.45 : 1) : 0; };
export const fanAcik = () => durum.hava.mod === 'acik' || (durum.hava.mod === 'oto' && durum.hava.calis);
export const wcFan = () => durum.fan.mod === 'acik' || (durum.fan.mod === 'oto' && durum.fan.calis);
/** Tahmini bekleme: danışan başına 8 dakika. */
export const beklemeSuresi = () => durum.sira.bekleyen * 8;
/** UV-C yalnızca boş odada çalışır. Odada biri varsa nedenini döndürür. */
export function odaDolu(oda) {
  const d = durum;
  if (oda === 'lounge') return d.sira.bekleyen > 0; if (oda === 'giris') return kapiAcik();
  if (oda === 'analiz') return d.analizcihaz.kalan > 0 || d.muayene.acik; if (oda === 'lazer1') return d['lazer-1'].acik; if (oda === 'lazer2') return d['lazer-2'].acik; if (oda === 'spa') return d.jakuzi.acik;
  return false;
}
/** Odada UV-C çalışıyor mu? Çalışıyorsa kimse giremez. */
const uvcVar = (oda) => { const s = durum['isik-' + oda]; return s.acik && s.ton === 'uvc'; };
const UVC_BEKLE = m('Odada UV-C çalışıyor. Bitmesini bekle.', 'UV-C is running in this room. Wait until it ends.');
/** Cihaz şu an çalışıyor mu? */
export function calisiyor(id) {
  const s = durum[id];
  if (id === 'kapi') return kapiAcik();
  if (id === 'hava') return fanAcik();
  if (id === 'fan') return wcFan();
  if (id.startsWith('perde-')) return s.aciklik > 0;
  if (id.startsWith('klozet-')) return s.kapak;
  if (id.startsWith('kacak-')) return s.kacak;
  if (id === 'analizcihaz') return s.kalan > 0;
  if (id.startsWith('koltuk') || ['dolap', 'kiosk', 'asansor'].includes(id)) return true;
  return s.acik;
}
export function enerji() {
  const uretim = { gunduz: 9.6, bulut: 2.9, gece: 0 }[durum.bina.hava];
  let tuketim = 0.7; // modem, UPS, sensörler ve bekleme
  for (const id in CIHAZLAR) tuketim += CIHAZLAR[id].guc(durum[id]) || 0;
  const fark = uretim - tuketim, b = durum.bina.batarya;
  const batarya = fark > 0 ? (b < 100 ? Math.min(fark, 5) : 0) : (b > 10 ? Math.max(fark, -6) : 0);
  // Tahmin: 9,6 kWp panel Akdeniz'de günde yaklaşık 41 kWh üretir; klinik bu tüketimi günün yarısında sürdürür.
  const gunluk = Math.max(20, tuketim * 12);
  return { uretim, tuketim, batarya, sebeke: fark - batarya, tasarruf: Math.round(Math.min(92, (41 * 0.85 / gunluk) * 100)) };
}
export function ag() {
  const v = durum.bina.internet;
  return { cevrimici: v, hiz: v ? 940 : 0, cihaz: Object.keys(CIHAZLAR).length + 3, sinyal: { zemin: 98, birinci: 93, ikinci: 88 } };
}

/* Seans takibi: örnek danışan */
export const PROGRAMLAR = { lazer: { ad: m('Lazer Epilasyon', 'Laser hair removal'), toplam: 6, oda: 'lazer1', ara: 28 }, cilt: { ad: m('Cilt Yenileme', 'Skin renewal'), toplam: 4, oda: 'lazer2', ara: 14 } };
export const RAPORLAR = [
  { nem: 42, yag: m('Karma', 'Combination'), yagDeger: 58, oneri: m('Nem bakımı ve günlük güneş koruyucu', 'Hydration care and daily sunscreen') },
  { nem: 61, yag: m('Dengeli', 'Balanced'), yagDeger: 47, oneri: m('Yılda dört koruyucu bakım', 'Four maintenance visits a year') },
  { nem: 35, yag: m('Kuru', 'Dry'), yagDeger: 22, oneri: m('Yoğun nem bakımı, yumuşak temizleyici', 'Intensive hydration, a gentle cleanser') },
];
export function checkin() { const s = durum.seans; if (s.checkin) return; s.checkin = true; durum.sira.bekleyen = Math.min(6, durum.sira.bekleyen + 1); durum.kapi.tetik = durum.kapi.mod === 'oto' ? 6 : 0; yay('seans', 'bildirim', m('Check-in tamam. Lounge’a geçebilirsin.', 'You are checked in. Please take a seat in the lounge.')); }
export function seansBaslat() {
  const s = durum.seans, p = PROGRAMLAR[s.program]; if (!s.checkin || s.suren || s[s.program] >= p.toplam) return;
  if (uvcVar(p.oda)) return yay('seans', 'bildirim', UVC_BEKLE);
  s.suren = true; durum.bina.senaryo = ''; durum.sira.bekleyen = Math.max(0, durum.sira.bekleyen - 1);
  const n = p.oda.slice(-1); Object.assign(durum['lazer-' + n], { acik: true, kalan: 15 }); Object.assign(durum['isik-' + p.oda], { acik: true, ton: 'lazer', kalan: 0 }); durum['perde-' + p.oda].aciklik = 0;
  yay('seans', 'bildirim', m(`${s[s.program] + 1}. seans ${ODALAR[p.oda].ad.tr} içinde başladı.`, `Session ${s[s.program] + 1} started in ${ODALAR[p.oda].ad.en}.`));
}
export function programSec(p) { if (!durum.seans.suren) { durum.seans.program = p; yay('seans'); } }
export function programBasaAl() { const s = durum.seans; s[s.program] = 0; s.checkin = false; yay('seans'); }

/* Değişiklikler */
const SU = Object.keys(CIHAZLAR).filter((id) => CIHAZLAR[id].su);
export function degistir(id, alan, deger) {
  const s = durum[id], ret = (msj) => yay(id, 'bildirim', msj);
  if (alan === 'acik' && deger && SU.includes(id) && !durum.bina.vana) return ret(m('Ana vana kapalı. Suyu açmak için önce vanayı aç.', 'The main valve is closed. Open the valve first.'));
  if (id.startsWith('isik-') && alan === 'ton' && deger === 'uvc') {
    if (odaDolu(id.slice(5))) return ret(m('UV-C yalnızca boş odada çalışır. Şu an odada biri var.', 'UV-C only runs in an empty room. Someone is in this room now.'));
    Object.assign(s, { acik: true, ton: 'uvc', kalan: 20 }); durum.bina.senaryo = ''; return ret(m('Oda boş, UV-C başladı. Kapı 20 dakika kilitli.', 'The room is empty, UV-C has started. The door is locked for 20 minutes.'));
  }
  if (id.startsWith('lazer-') && alan === 'acik' && deger && uvcVar('lazer' + id.slice(-1))) return ret(UVC_BEKLE);
  s[alan] = deger;
  if (id !== 'bina') durum.bina.senaryo = '';
  if (id.startsWith('isik-')) { if (alan === 'ton' || (alan === 'acik' && !deger)) s.kalan = 0; if (alan === 'acik' && !deger && s.ton === 'uvc') s.ton = 'dogal'; }
  if (id.startsWith('lazer-') && alan === 'acik') { s.kalan = deger ? 20 : 0; const l = durum['isik-lazer' + id.slice(-1)]; l.ton = deger ? 'lazer' : 'dogal'; if (!deger && durum.seans.suren) durum.seans.suren = false; }
  if (id === 'otoklav') s.kalan = deger ? 25 : 0;
  if (id === 'dolap' && alan === 'kapi' && deger) return ret(m('Soğuk zincir dolabının kapısı açık. 8 °C aşılırsa alarm verilir.', 'The cold chain fridge door is open. An alarm starts above 8 °C.'));
  if (id === 'bina' && alan === 'internet') return ret(deger ? m('İnternet geri geldi.', 'The internet is back.') : m('İnternet kesildi. Işıklar, perdeler ve soğuk zincir alarmı yerel ağda çalışıyor; UPS modemi besliyor.', 'The internet is down. Lights, curtains and the cold chain alarm run on the local network; the UPS keeps the gateway on.'));
  yay(id);
}
export function eylemYap(id, ad) {
  const s = durum[id];
  if (ad === 'qr') { if (durum.sira.bekleyen >= 6) return; s.son++; durum.sira.bekleyen++; durum.sira.acik = true; if (durum.kapi.mod === 'oto') durum.kapi.tetik = 6; return yay(id, 'bildirim', m(`QR okundu, sıra numaran ${s.son}. Tahmini bekleme ${beklemeSuresi() - 8} dakika.`, `QR accepted, your number is ${s.son}. Estimated wait: ${beklemeSuresi() - 8} minutes.`)); }
  if (ad === 'cagir') { if (!s.bekleyen) return; s.no++; s.bekleyen--; if (s.no > durum.kiosk.son) durum.kiosk.son = s.no; return yay(id, 'bildirim', m(`${s.no} numaralı danışan, 1. kat Cilt Analiz Odası’na bekleniyor.`, `Guest ${s.no}, please go to the skin analysis room on the 1st floor.`)); }
  if (ad === 'sensor') { s.tetik = 6; return yay(id, 'bildirim', m('Hareket algılandı, kapı açıldı.', 'Motion detected, the door opened.')); }
  if (ad === 'kalabalik') { Object.assign(s, { aqi: 96, co2: 1240, nem: 66 }); if (s.mod === 'oto') s.calis = true; return yay(id, 'bildirim', s.mod === 'kapali' ? m('Hava kalitesi düştü. Fan kapalı olduğu için devreye girmedi.', 'Air quality dropped. The fan is set to off.') : m('Lounge kalabalıklaştı, HEPA fanı hızlandı.', 'The lounge got crowded, the HEPA fan sped up.')); }
  if (ad === 'nemlendir') { s.nem = 78; if (s.mod === 'oto') s.calis = true; }
  if (ad === 'analizet') { if (uvcVar('analiz')) return yay(id, 'bildirim', UVC_BEKLE); Object.assign(s, { kalan: 5, hazir: false, ornek: (s.ornek + 1) % RAPORLAR.length }); }
  if (ad === 'sifonla') { s.sifon = 3; durum.bina.litre += durum.bina.vana ? 4.5 : 0; }
  if (ad === 'kacaktest') { s.kacak = true; durum.bina.vana = false; SU.forEach((x) => { durum[x].acik = false; }); return yay(id, 'bildirim', m('Su kaçağı algılandı. Ana vana kapatıldı.', 'Leak detected. The main valve is closed.')); }
  if (ad === 'vanaac') { durum.bina.vana = true; for (const x in durum) if (x.startsWith('kacak-')) durum[x].kacak = false; return yay(id, 'bildirim', m('Kaçak giderildi, ana vana açıldı.', 'The leak is cleared and the main valve is open.')); }
  yay(id);
}
/** 3D sahnede bir nesneye tıklanınca yapılacak ana iş. */
export function dokun(id) {
  const s = durum[id];
  if (id === 'kiosk') return eylemYap(id, 'qr');
  if (id === 'kapi') return s.mod === 'oto' ? eylemYap(id, 'sensor') : degistir(id, 'mod', s.mod === 'acik' ? 'kapali' : 'acik');
  if (id === 'sira') return s.acik && s.bekleyen ? eylemYap(id, 'cagir') : degistir(id, 'acik', !s.acik);
  if (id === 'asansor') return degistir(id, 'kat', String((+s.kat + 1) % 3));
  if (id.startsWith('koltuk')) return degistir(id, 'sirt', s.sirt > 40 ? 15 : 70);
  if (id === 'dolap') return degistir(id, 'kapi', !s.kapi);
  if (id === 'analizcihaz') return s.kalan > 0 ? undefined : eylemYap(id, 'analizet');
  if (id.startsWith('perde-')) return degistir(id, 'aciklik', s.aciklik > 50 ? 0 : 100);
  if (id.startsWith('klozet-')) return degistir(id, 'kapak', !s.kapak);
  if (id.startsWith('kacak-')) return eylemYap(id, s.kacak ? 'vanaac' : 'kacaktest');
  if (id === 'hava') return degistir(id, 'mod', fanAcik() ? 'kapali' : 'acik');
  if (id === 'fan') return degistir(id, 'mod', wcFan() ? 'kapali' : 'acik');
  degistir(id, 'acik', !s.acik);
}
function uygula(ayar) { for (const id in ayar) Object.assign(durum[id], ayar[id]); if (!durum['lazer-1'].acik && !durum['lazer-2'].acik) durum.seans.suren = false; }
/** Senaryoyu uygular. Dolu odada UV-C, UV-C çalışan odada seans başlatmaz; o zaman false döner. */
export function senaryoCalistir(ad) {
  const s = SENARYOLAR[ad], dolu = ad === 'uvc' && ['analiz', 'lazer1', 'lazer2'].find((o) => (o === 'analiz' ? durum.analizcihaz.kalan > 0 : durum['lazer-' + o.slice(-1)].acik));
  if (dolu) { yay('bina', 'bildirim', m(`${ODALAR[dolu].ad.tr} dolu. UV-C yalnızca boş odada çalışır.`, `${ODALAR[dolu].ad.en} is in use. UV-C only runs in empty rooms.`)); return false; }
  if (s.oda && uvcVar(s.oda)) { yay('bina', 'bildirim', UVC_BEKLE); return false; }
  uygula(SENARYOLAR[ad].ayar); durum.bina.senaryo = ad; yay('bina', 'senaryo'); return true;
}
/** Odanın ışığını verilen moda getirir (cilt testi sonucu). */
export function odaHazirla(oda, isik) { Object.assign(durum['isik-' + oda], isik, { acik: true, kalan: 0 }); durum.bina.senaryo = ''; yay('isik-' + oda, 'senaryo'); }
export function sifirla() { for (const id in ILK) Object.assign(durum[id], structuredClone(ILK[id])); yay('bina', 'senaryo'); }

/* AI Asistan: duruma bakan kurallar (demo, dışarıya veri gitmez) */
let bitenOda = '';
export function oneriler() {
  const e = enerji(), d = durum, liste = [];
  const on = (id, metin, ayar) => liste.push({ id, metin, ayar });
  if (bitenOda && !odaDolu(bitenOda)) on('uvc', m(`${ODALAR[bitenOda].ad.tr} seansı bitti. UV-C sterilizasyon ve havalandırmayı başlatayım mı?`, `The session in ${ODALAR[bitenOda].ad.en} has ended. Start UV-C sterilisation and ventilation?`), { ['isik-' + bitenOda]: { acik: true, parlaklik: 100, ton: 'uvc', kalan: 20 }, hava: { mod: 'acik' } });
  if (d.dolap.kapi) on('dolap', m('Soğuk zincir dolabının kapısı açık kalmış. Kapatılsın mı?', 'The cold chain fridge door is still open. Close it?'), { dolap: { kapi: false } });
  if ((d.hava.nem >= 60 || d.hava.co2 >= 1000) && !fanAcik()) on('hava', m('Lounge’da nem yükseldi. Hava temizleyiciyi otomatiğe alayım mı?', 'Humidity rose in the lounge. Switch the purifier to automatic?'), { hava: { mod: 'oto', calis: true } });
  if (d.sira.bekleyen >= 4) on('spa', m('Lounge kalabalık. Işığı Spa moduna alıp yumuşatayım mı?', 'The lounge is busy. Soften the light with Spa mode?'), { 'isik-lounge': { acik: true, parlaklik: 45, ton: 'spa' } });
  if (d.bina.hava === 'gunduz' && d['perde-lounge'].aciklik > 40 && d['klima-lounge'].acik) on('gunes', m('Güneş lounge’a vuruyor. Perdeyi %60 kapatmak klimanın yükünü azaltır.', 'The sun is on the lounge. Closing the curtain 60% eases the climate load.'), { 'perde-lounge': { aciklik: 40 } });
  if (d.bina.hava === 'gece' && !d['isik-bahce'].acik) on('gece', m('Hava karardı. Bahçe ve teras ışıklarını yakayım mı?', 'It is dark outside. Turn on the garden and terrace lights?'), { 'isik-bahce': { acik: true }, 'isik-teras': { acik: true } });
  if (e.uretim > 4 && e.sebeke > 1 && !d.otoklav.acik) on('fazla', m('Fazla güneş enerjisi var. Alet sterilizatörünü şimdi çalıştırmak için iyi bir zaman.', 'There is spare solar power. It is a good time to run the steriliser.'), { otoklav: { acik: true, kalan: 25 } });
  return liste.filter((x) => Object.entries(x.ayar).some(([id, a]) => Object.entries(a).some(([k, v]) => d[id][k] !== v))).slice(0, 3);
}
export function oneriUygula(id) { const o = oneriler().find((x) => x.id === id); if (!o) return; uygula(o.ayar); if (id === 'uvc') bitenOda = ''; durum.bina.senaryo = ''; yay('bina', 'senaryo'); }

/* Zaman: 1 saniye = 1 dakika hızında ilerler, sekme gizliyken durur. */
setInterval(() => {
  if (document.hidden) return;
  const d = durum, say = (s, alan, bitince) => { if (s[alan] > 0 && --s[alan] === 0) bitince?.(); };
  let haber;
  say(d.kapi, 'tetik'); say(d['klozet-wc'], 'sifon');
  for (const id of ISIKLAR) if (d[id].ton === 'uvc' && d[id].acik) say(d[id], 'kalan', () => { Object.assign(d[id], { ton: 'dogal', parlaklik: 70 }); haber = [id, m('UV-C bitti, oda kullanıma hazır.', 'UV-C is done, the room is ready.')]; });
  for (const n of [1, 2]) if (d['lazer-' + n].acik) say(d['lazer-' + n], 'kalan', () => {
    d['lazer-' + n].acik = false; d['isik-lazer' + n].ton = 'dogal'; bitenOda = 'lazer' + n; const s = d.seans, p = PROGRAMLAR[s.program];
    if (s.suren && p.oda === bitenOda) { s.suren = s.checkin = false; s[s.program] = Math.min(p.toplam, s[s.program] + 1); haber = ['seans', m(`Seans bitti: ${p.ad.tr} ${s[s.program]}/${p.toplam}.`, `Session complete: ${p.ad.en} ${s[s.program]}/${p.toplam}.`)]; }
    else haber = ['lazer-' + n, m(`${ODALAR[bitenOda].ad.tr} seansı bitti.`, `The session in ${ODALAR[bitenOda].ad.en} has ended.`)];
  });
  say(d.analizcihaz, 'kalan', () => { d.analizcihaz.hazir = true; haber = ['analizcihaz', m('Örnek cilt raporu hazır.', 'The sample skin report is ready.')]; });
  if (d.otoklav.acik) say(d.otoklav, 'kalan', () => { d.otoklav.acik = false; haber = ['otoklav', m('Aletler steril, program bitti.', 'The instruments are sterile, the program is done.')]; });
  for (const id of SU) if (d[id].acik) d.bina.litre += CIHAZLAR[id].su / 60;
  // Soğuk zincir: kapı açıkken ısınır, kapanınca hedefe döner
  const b = d.dolap, once = b.sicaklik;
  b.sicaklik = b.kapi ? Math.min(14, once + 0.4) : once + Math.max(-0.5, Math.min(0.5, b.hedef - once));
  if (once <= 8 && b.sicaklik > 8) haber = ['dolap', m('Soğuk zincir 8 °C’yi geçti. Kapıyı kapat.', 'The cold chain is above 8 °C. Close the door.')];
  // Lounge havası: danışan arttıkça ağırlaşır, HEPA fanı temizler
  const h = d.hava, k = d.sira.bekleyen, f = fanAcik(), git = (a, hedef, hiz) => { h[a] += (hedef - h[a]) * hiz; };
  git('co2', f ? 450 : 480 + k * 60, f ? 0.05 : 0.02); git('aqi', f ? 12 : 20 + k * 4, f ? 0.05 : 0.02); git('nem', f ? 44 : 44 + k, f ? 0.05 : 0.02);
  if (h.co2 >= 1000 || h.nem >= 60) h.calis = true; else if (h.co2 < 650 && h.nem < 52) h.calis = false;
  const w = d.fan; w.nem += (46 - w.nem) * (wcFan() ? 0.08 : 0.01); if (w.nem >= 60) w.calis = true; else if (w.nem < 50) w.calis = false;
  d.bina.batarya = Math.min(100, Math.max(10, d.bina.batarya + enerji().batarya / 60 / 20 * 100));
  if (haber) yay(haber[0], 'bildirim', haber[1]); else yay('bina', 'zaman');
}, 1000);
