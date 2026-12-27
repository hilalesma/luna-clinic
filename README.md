# Luna Clinic

Akıllı bir estetik ve dermatoloji kliniği için Türkçe ve İngilizce, 3D etkileşimli web sitesi. Web Tasarımının Temelleri dersi final projesidir, gerçek bir klinik değildir.

## Teknolojiler

HTML5, CSS3 ve JavaScript (ES6+), Three.js

## Şu an hazır olanlar

- `css/style.css`: stil rehberi. Renkler, yazılar, boşluklar ve köşeler `:root` içinde
- `js/bilesenler.js`: her sayfada kullanılan üst menü, alt bilgi ve logo
- `js/dil.js`: sayfa değişmeden TR / EN geçişi
- `404.html`: özel hata sayfası
- `js/klinik-durumu.js`: odalar, cihazlar, ışık modları, seans takibi, enerji ve ağ hesabı
- `js/klinik-3d.js`, `js/sahne.js`: Three.js ile çizilen üç katlı 3D klinik ve kamera
- `etkilesim.html`, `js/panel.js`: 3D klinik turu ve kontrol paneli
- `index.html`, `js/anasayfa.js`: ana sayfa, 3D önizleme, ışık modları ve spa odası
- `js/test.js`, `js/profiller.js`: beş soruluk cilt testi ve kişiye göre oda önerisi
- `hizmetler.html`, `js/hizmetler.js`: bakımlar, seans paketleri ve fiyat hesaplayıcı
- `iletisim.html`, `js/iletisim.js`: randevu ve iletişim formu, Formspree ile gönderim

## Çalıştırma

```bash
git clone https://github.com/hilalesma/luna-clinic.git
```

Klasörü VS Code ile aç, Live Server'ı başlat ve `localhost:5500` adresine git.

## Yardım alınan araçlar

Tasarım ve kodda Claude'dan yardım alındı.
