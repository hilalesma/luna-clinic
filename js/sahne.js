// 3D sahneyi sayfaya yerleştirir: Three.js yalnızca gerektiğinde iner, WebGL yoksa resim kalır.
import { durum, dinle } from './klinik-durumu.js';
import { c, dilDegisince } from './dil.js';

const YAZI = {
  yukleniyor: { tr: '3D klinik hazırlanıyor…', en: 'Preparing the 3D clinic…' },
  yok: { tr: 'Bu tarayıcı 3D gösteremiyor. Bütün cihazları panelden yönetebilirsin.', en: 'This browser cannot show 3D. You can still control every device from the panel.' },
  yakin: { tr: 'Yakınlaştır', en: 'Zoom in' }, uzak: { tr: 'Uzaklaştır', en: 'Zoom out' },
};
export async function sahneBaslat(kap, ayar) {
  const mesaj = document.createElement('p');
  mesaj.className = 'sahne-mesaj'; mesaj.setAttribute('role', 'status'); mesaj.textContent = c(YAZI.yukleniyor);
  let yazi = YAZI.yukleniyor; dilDegisince(() => { mesaj.textContent = c(yazi); });
  kap.append(mesaj);
  try {
    const { klinikKur } = await import('./klinik-3d.js');
    const model = await klinikKur(kap, ayar);
    mesaj.remove();
    const kutu = document.createElement('div'); kutu.className = 'yakinlastir';
    for (const [ad, isaret, carpan] of [['yakin', '+', 0.82], ['uzak', '−', 1.22]]) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ikon-dugme'; b.textContent = isaret;
      const adla = () => b.setAttribute('aria-label', c(YAZI[ad])); adla(); dilDegisince(adla);
      b.addEventListener('click', () => model.yakinlas(carpan)); kutu.append(b);
    }
    kap.append(kutu);
    return model;
  } catch (hata) {
    console.warn('3D sahne açılamadı:', hata.message);
    yazi = YAZI.yok; mesaj.textContent = c(yazi);
    return null;
  }
}
/** Sayfanın rengini sahnedeki gökyüzüne uydurur (data-hava="gece" gibi). */
export function havayiYansit(el) { const f = () => { el.dataset.hava = durum.bina.hava; }; f(); dinle(f); }
