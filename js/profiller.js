// Cilt testinin sonuç profilleri. Test, hizmetler sayfası ve 3D tur aynı veriyi kullanır.
const m = (tr, en) => ({ tr, en });
export const PROFILLER = {
  nem: {
    ad: m('Canlandırıcı Nem İhtiyacı', 'In need of refreshing hydration'), bakimlar: ['analiz', 'medikal'], hesap: ['medikal', 4],
    oneri: m('3D Cilt Analizi + Derin Nemlendirici Medikal Bakım', '3D skin analysis + deep hydrating medical facial'),
    oda: 'analiz', yer: m('1. Kat, 3D Cilt Analiz Odası', '1st floor, 3D skin analysis room'), isik: { ton: 'spa', parlaklik: 70 }, isikAd: m('Sıcak Şampanya Ambiyans Işığı', 'Warm champagne ambient light'),
  },
  hassas: {
    ad: m('Işıltı Arayan Hassas Cilt', 'Sensitive skin looking for a glow'), bakimlar: ['analiz', 'medikal'], hesap: ['medikal', 4],
    oneri: m('Yatıştırıcı Dermatoloji Görüşmesi + Hassas Bariyer Bakımı', 'Soothing dermatology consultation + sensitive barrier care'),
    oda: 'uzman', yer: m('2. Kat, Dermatolog Odası', '2nd floor, dermatologist’s office'), isik: { ton: 'spa', parlaklik: 45 }, isikAd: m('Rahatlatıcı Spa Pembe Işığı', 'Relaxing pink spa light'),
  },
  isilti: {
    ad: m('Yorgun ve Ton Eşitsizliği Odaklı Cilt', 'Tired skin with an uneven tone'), bakimlar: ['analiz', 'serum'], hesap: ['serum', 4],
    oneri: m('3D Cilt Analizi + Anti-Aging / Serum ve Işıltı Paketi', '3D skin analysis + anti-aging, serum and glow package'),
    oda: 'analiz', yer: m('1. Kat, 3D Cilt Analiz Odası', '1st floor, 3D skin analysis room'), isik: { ton: 'dogal', parlaklik: 95 }, isikAd: m('Doğal Analiz Beyaz Işığı', 'Natural white analysis light'),
  },
  lazer: {
    ad: m('Lazer ve Pürüzsüzlük Odaklı', 'Focused on laser and smoothness'), bakimlar: ['lazer'], hesap: ['lazer', 6],
    oneri: m('Lazer Epilasyon / Cilt Yenileme Seans Paketi, 6 seans', 'Laser hair removal / skin renewal package, 6 sessions'),
    oda: 'lazer1', yer: m('1. Kat, Lazer ve Cilt Bakım Odası 1', '1st floor, laser and skin care room 1'), isik: { ton: 'lazer', parlaklik: 60 }, isikAd: m('Lazer Güvenlik Kısık Modu', 'Dimmed laser safety mode'),
  },
};
/** Adresteki değeri (ör. ?profil=nem) güvenle profile çevirir. */
export const profilBul = (parametre) => { const id = new URLSearchParams(location.search).get(parametre); return Object.hasOwn(PROFILLER, id) ? PROFILLER[id] : null; };
