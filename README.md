# Luna Clinic

Akıllı bir estetik ve dermatoloji kliniğini 3D gezip yönetebildiğin, seans hesaplayıp randevu isteyebildiğin, Türkçe ve İngilizce bir site. Işık modları, lazer odaları, seans takibi, soğuk zincir, hava, enerji ve ağ binaya dokunarak ya da panelden kontrol edilir.

**Canlı site:** https://luna-clinic-gamma.vercel.app

Web Tasarımının Temelleri final projesi. Luna Clinic gerçek bir sağlık kuruluşu değildir; iletişim bilgileri, danışan, seans ve randevu saatleri örnektir. Fiyatlar yaklaşık piyasa tahminidir.

## Sayfalar

| Dosya | İçerik |
|---|---|
| `index.html` | 3D klinik, cilt testi, bakımlar, dört ışık modu, seans günü, hijyen, veri gizliliği |
| `etkilesim.html` | 3D klinik turu ve panel: odalar, seans takibi, senaryolar, enerji ve hava, ağ |
| `hizmetler.html` | Bakımlar, seans paketleri ve hesaplayıcı |
| `iletisim.html` | Bakım, gün ve saat seçimi, doğrulamalı form, iletişim |
| `404.html` | Özel hata sayfası |

## Teknolojiler

- HTML5, CSS3 (değişkenler, 12 kolonlu Grid, buzlu cam paneller), JavaScript (ES modülleri)
- [Three.js](https://threejs.org) 0.188, CDN üzerinden. Model dosyası yok, bina kodla çizilir
- Marcellus ve Figtree fontları (SIL Open Font License)
- Vercel

## Kurulum

Derleme adımı yok.

1. Repoyu indir: `git clone https://github.com/hilalesma/luna-clinic.git`
2. Klasörü VS Code ile aç.
3. **Live Server** eklentisini kur, `index.html` dosyasında **Open with Live Server** seç. Site `http://localhost:5500` adresinde açılır.

Dosyaya çift tıklayarak açma; ES modülleri bir sunucu ister.

## Dosya yapısı

- `css/style.css`: stil rehberi. Bütün renk, font ve ölçüler `:root` içinde
- `js/klinik-durumu.js`: odalar, cihazlar, ışık modları, seans, senaryolar, enerji ve ağ hesabı
- `js/klinik-3d.js`: üç katlı binanın çizimi ve kamera
- `js/panel.js`: kontrol paneli
- `js/test.js`, `js/profiller.js`: cilt testi, sorular ve dört sonuç profili
- `js/hizmetler.js`: fiyatlar ve seans hesaplayıcı
- `js/iletisim.js`: takvim, saatler ve form denetimi
- `js/bilesenler.js`: ortak header, footer ve bildirimler
- `js/dil.js`: TR / EN geçişi

## Yardım alınan araçlar

Tasarım, çizimler ve kod Claude (Claude Code) yardımıyla hazırlandı. Kullanılan skill'ler: `frontend-design`, `ui-review`, `design-review`.
