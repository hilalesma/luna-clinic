// "Cildin neye ihtiyaç duyuyor?" testi: 5 soru, 4 profil. Yanıtlar yalnızca bu sayfada tutulur, hiçbir yere gönderilmez.
import { c, dilDegisince } from './dil.js';
import { ay } from './bilesenler.js';
import { PROFILLER } from './profiller.js';
const m = (tr, en) => ({ tr, en });

/** Her seçenek: [yazı, puan verdiği profil] */
const SORULAR = [
  { soru: m('Sabah uyandığında cildin nasıl hissediyor?', 'How does your skin feel when you wake up?'), secenekler: [
    [m('Gergin ve kuru', 'Tight and dry'), 'nem'], [m('Kızarmaya meyilli, hassas', 'Sensitive, turns red easily'), 'hassas'],
    [m('Parlak/yağlı ama cansız görünümlü', 'Shiny or oily, yet looks dull'), 'isilti'], [m('Genel olarak dengeli, pürüzsüzlük istiyorum', 'Mostly balanced, I want it smoother'), 'lazer']] },
  { soru: m('Günlük su tüketimin ve ekran başında geçen süren nasıl?', 'How much water do you drink, and how long are you at a screen?'), secenekler: [
    [m('Az su içiyorum, saatlerce ekrandayım', 'Little water, hours of screen time'), 'nem'], [m('Çok stresli/değişken, cildim çabuk tepki veriyor', 'Stressful and changing, my skin reacts quickly'), 'hassas'],
    [m('Orta düzeyde, cildim yorgun görünüyor', 'Average, my skin looks tired'), 'isilti'], [m('Düzenli sayılır, uzun vadeli kalıcı bakım arıyorum', 'Fairly steady, I want long-term care'), 'lazer']] },
  { soru: m('Güneşe veya dış etkenlere çıktığında cildin nasıl tepki verir?', 'How does your skin react to the sun and the outdoors?'), secenekler: [
    [m('Hemen kurur ve pul pul olur', 'It dries out and flakes'), 'nem'], [m('Çabuk kızarır veya yanar', 'It reddens or burns quickly'), 'hassas'],
    [m('Lekelenmeye ve ton eşitsizliğine yatkındır', 'It tends to get spots and an uneven tone'), 'isilti'], [m('Sorun yaşamıyorum, bakımım pratik olsun yeter', 'No problems, I just want easy care'), 'lazer']] },
  { soru: m('Luna Clinic’ten öncelikli beklentin ne?', 'What do you want most from Luna Clinic?'), secenekler: [
    [m('Derinlemesine nemlendirme ve dolgunluk', 'Deep hydration and plumpness'), 'nem'], [m('Sakinleştirici, nazik ve güvenilir bakım', 'Calming, gentle and trusted care'), 'hassas'],
    [m('Canlılık, ışıltı ve eşit cilt tonu', 'Freshness, glow and an even tone'), 'isilti'], [m('Lazer ve pürüzsüz görünüm odaklı seanslar', 'Laser sessions for a smooth look'), 'lazer']] },
  { soru: m('Kendini en rahat hissedeceğin spa ambiyansı hangisi?', 'Which spa ambience would relax you most?'), secenekler: [
    [m('Yumuşak sıcak şampanya ışığı ve ferah hava', 'Soft champagne light and fresh air'), 'nem'], [m('Loş, sakinleştirici pudra/pembe ışık', 'Dim, calming powder-pink light'), 'hassas'],
    [m('Aydınlık, doğal analiz ışığı', 'Bright, natural analysis light'), 'isilti'], [m('Minimal, sessiz ve odaklanmış lazer odası', 'A minimal, quiet and focused laser room'), 'lazer']] },
];
const BEKLENTI = 3; // eşitlikte 4. sorunun (beklenti) yanıtı belirleyici olur
const YON = { ileri: 'ileri', geri: 'geri' };
const kutu = document.querySelector('#cilt-testi'), dolunay = document.querySelector('#test-ay');
let sira = 0, yanitlar = [];

/** Yanıtlardan en yüksek puanlı profili bulur. */
export function sonucBul(liste) {
  const puan = Object.fromEntries(Object.keys(PROFILLER).map((p) => [p, 0]));
  liste.forEach((p) => { puan[p]++; });
  const enCok = Math.max(...Object.values(puan)), adaylar = Object.keys(puan).filter((p) => puan[p] === enCok);
  return adaylar.includes(liste[BEKLENTI]) ? liste[BEKLENTI] : adaylar[0];
}

function soruCiz() {
  const s = SORULAR[sira];
  return `<h3 class="test-baslik" id="test-baslik" tabindex="-1">${c(s.soru)}</h3>
    <div class="test-siklar" role="group" aria-labelledby="test-baslik">${s.secenekler.map(([yazi, profil]) => `<button type="button" class="test-sik" data-profil="${profil}" aria-pressed="${yanitlar[sira] === profil}">${c(yazi)}</button>`).join('')}</div>`;
}
function sonucCiz() {
  const id = sonucBul(yanitlar), p = PROFILLER[id];
  return `<p class="soluk kucuk">${c(m('Cilt profilin', 'Your skin profile'))}</p><h3 class="test-baslik test-sonuc" id="test-baslik" tabindex="-1">${c(p.ad)}</h3>
    <dl class="test-oneri"><div><dt>${c(m('Sana önerimiz', 'We suggest'))}</dt><dd>${c(p.oneri)}</dd></div><div><dt>${c(m('3D odan', 'Your 3D room'))}</dt><dd>${c(p.yer)}<span>${c(p.isikAd)}</span></dd></div></dl>
    <div class="dugmeler"><a class="dugme" href="/hizmetler.html?paket=${id}">${c(m('Hizmeti ve Fiyatları Gör', 'See the Service and Prices'))}</a><a class="dugme ikincil" href="/etkilesim.html?profil=${id}">${c(m('3D Klinikte Benim Odamı Aç', 'Open My Room in 3D'))}</a></div>
    <p class="soluk kucuk test-not">${c(m('Bu test bilgilendirme ve eğlence amaçlıdır; kesin cilt analizi için uzman değerlendirmesi önerilir.', 'This quiz is for information and fun; see a specialist for a definite skin analysis.'))}</p>`;
}
function ciz(yon) {
  const bitti = sira === SORULAR.length, n = Math.min(sira + 1, SORULAR.length), oran = (bitti ? n : sira) / SORULAR.length;
  kutu.querySelector('#test-sayi').textContent = `${n}/${SORULAR.length}`;
  const cubuk = kutu.querySelector('.test-cubuk'); cubuk.setAttribute('aria-valuenow', n); cubuk.setAttribute('aria-valuetext', bitti ? c(m('Test tamamlandı', 'Quiz complete')) : c(m(`${n}. soru, toplam ${SORULAR.length}`, `Question ${n} of ${SORULAR.length}`)));
  cubuk.firstElementChild.style.transform = `scaleX(${n / SORULAR.length})`;
  dolunay.innerHTML = ay(0.1 + oran * 0.9, 640, 'var(--pudra)', 'var(--beyaz)'); // ay, sorular ilerledikçe dolar
  const ic = kutu.querySelector('.test-ic'); ic.innerHTML = bitti ? sonucCiz() : soruCiz();
  kutu.querySelector('#test-geri').disabled = sira === 0;
  const yeniden = kutu.querySelector('#test-yeniden'); yeniden.disabled = !yanitlar.length; yeniden.textContent = bitti ? c(m('Testi Tekrar Çöz', 'Take the Quiz Again')) : c(m('Testi Yeniden Başlat', 'Restart the Quiz'));
  if (!yon) return;
  ic.dataset.yon = yon; ic.style.animation = 'none'; void ic.offsetWidth; ic.style.animation = '';
  ic.querySelector('.test-baslik').focus({ preventScroll: true });
  const ust = kutu.getBoundingClientRect().top; if (ust < 70 || ust > innerHeight * 0.6) kutu.scrollIntoView({ block: 'start' });
}
kutu.addEventListener('click', (e) => {
  const sik = e.target.closest('.test-sik'); if (!sik) return;
  yanitlar[sira] = sik.dataset.profil; sira++; ciz(YON.ileri);
});
kutu.querySelector('#test-geri').addEventListener('click', () => { if (sira) { sira--; ciz(YON.geri); } });
kutu.querySelector('#test-yeniden').addEventListener('click', () => { sira = 0; yanitlar = []; ciz(YON.geri); });
dilDegisince(() => ciz()); ciz();
