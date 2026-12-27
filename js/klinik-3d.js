// Luna Clinic 3D binası. Model dosyası yok: bütün klinik aşağıdaki kutu, silindir ve kürelerden kurulur.
// Hız için: her odanın sabit parçaları tek mesh'te birleşir, oda ışıkları gerçek ışık yerine
// odanın malzeme rengini parlatır, yalnızca bir şey değiştiğinde yeniden çizilir.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { durum, dinle, dokun, isikSeviye, fanAcik, wcFan, kapiAcik, calisiyor, RAPORLAR, beklemeSuresi, CIHAZLAR, ODALAR } from './klinik-durumu.js';
import { c, aktifDil, dilDegisince } from './dil.js';

// Renkler stil rehberindeki pudra, gül kurusu, şampanya ve krem tonlarından gelir.
const GUL = '#B57C87', KOYU = '#4A342E', ACIK = '#D8A7B1', LAMBA = '#F0CF9A', SAMPANYA = '#C9A97E', BEYAZ = '#FFF9F4', DUVAR = '#F5E9E1', AHSAP = '#D6B48F', KOYUAHSAP = '#94694F', KUMAS = '#F1E2DA', TERRA = '#D9A9A6', FAYANS = '#EEE0D8', METAL = '#BDACA2', YESIL = '#8FA283';
const KAT_BOY = 3, DUVAR_BOY = 2.75, BOLME = 1.3;
// Odanın 3D'deki katı: 0 zemin, 1 birinci, 2 ikinci, 3 çatı
const ODA_KATI = { giris: 0, lounge: 0, resepsiyon: 0, wc: 0, avlu: 0, bahce: 0, koridor: 1, analiz: 1, lazer1: 1, lazer2: 1, spa: 1, hazirlik: 1, uzman: 2, soguk: 2, koridor2: 2, teras: 2, dis0: 0, dis1: 1, dis2: 2, cati: 3, merdiven0: 0, merdiven1: 1 };
// Kamera açıları: hedef nokta, yatay açı, yükseklik açısı, uzaklık, en üstte görünen kat
const BAKIS = { tumu: [[0, 4.5, 0.4], 33, 17, 31, 3], karsilama: [[0.2, 0.2, 0.9], 26, 50, 22, 0], uygulama: [[0.1, 3.2, 0.1], 26, 50, 21, 1], ust: [[0.4, 6.2, 0.1], 26, 46, 21, 2] };
// Oda seçilince kameranın yaklaştığı nokta: x, y, z, uzaklık
const ODAK = {
  giris: [-3.6, 0.8, 1.8, 11.5], lounge: [1.2, 0.7, 1.1, 15], resepsiyon: [3.4, 0.8, -2.2, 11], wc: [-3.6, 0.8, -2.4, 9], avlu: [1.4, 0.4, 4.9, 14], bahce: [-1, 0, 6, 20],
  analiz: [-0.1, 3.9, -2.5, 9.5], lazer1: [-1.7, 3.8, 2.3, 12.5], lazer2: [3.4, 3.8, -1.4, 12], spa: [3.5, 3.7, 2.5, 10.5], hazirlik: [-3.5, 3.9, -2.4, 9.5], koridor: [0, 3.8, 0, 11], uzman: [0, 6.9, -2.4, 10], soguk: [-3.6, 6.9, -2.5, 9.5], koridor2: [-0.6, 6.9, 0.2, 11], teras: [1.8, 6.6, 0.4, 18],
};
// Işık modları: odanın rengini çarpan taban ve ışığın kendi rengi
const TON = { dogal: [[0.96, 0.99, 1.04], [0.94, 1, 1.1], '#EEF4FF'], spa: [[1, 0.88, 0.8], [1, 0.72, 0.56], '#FFD0A8'], lazer: [[0.8, 0.62, 0.62], [1, 0.4, 0.38], '#FF9C8E'], uvc: [[0.56, 0.5, 1.02], [0.35, 0.3, 1.2], '#9C8CFF'] };
const GOK = {
  gunduz: { gok: '#F3DFDB', hemi: 2.3, gunes: 2.5, renk: '#FFF0E0', cam: '#D9E3E8', isik: 0.24, ay: '#F2CF9A' },
  bulut: { gok: '#DDCDC7', hemi: 2.0, gunes: 0.9, renk: '#F3ECEA', cam: '#CDD2D4', isik: 0.8, ay: '#F3E9E4' },
  gece: { gok: '#2E2320', hemi: 0.95, gunes: 0.6, renk: '#D9C2D0', cam: '#5B4A50', isik: 2.3, ay: LAMBA },
};

// Bina parça parça kurulur; aralarda tarayıcı dokunma ve kaydırmaya yanıt verebilir.
const nefes = () => new Promise((r) => setTimeout(r));

export async function klinikKur(kap, { kat = 'tumu', kaydir = 0, tekerlek = false, isaret = true, secildi } = {}) {
  const sakin = matchMedia('(prefers-reduced-motion: reduce)');
  const telefon = matchMedia('(max-width: 767px)').matches;
  const cizer = new THREE.WebGLRenderer({ antialias: !telefon, powerPreference: 'low-power' });
  let oran = Math.min(devicePixelRatio, telefon ? 1.5 : 1.75);
  cizer.toneMapping = THREE.NeutralToneMapping;
  cizer.shadowMap.enabled = !telefon;
  cizer.shadowMap.autoUpdate = false;
  const tuval = cizer.domElement;
  const sahne = new THREE.Scene();
  sahne.background = new THREE.Color(GOK[durum.bina.hava].gok);
  const kamera = new THREE.PerspectiveCamera(30, 1, 1, 120);
  const hemi = new THREE.HemisphereLight('#FFFFFF', '#B4C3BB', 2);
  const gunes = new THREE.DirectionalLight('#FFFFFF', 2);
  gunes.position.set(9, 17, 12);
  gunes.castShadow = true;
  gunes.shadow.mapSize.set(1536, 1536);
  Object.assign(gunes.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 45 });
  gunes.shadow.normalBias = 0.05;
  sahne.add(hemi, gunes);

  await nefes();
  /* ---------- Yapı yardımcıları ---------- */
  const katlar = [0, 1, 2, 3].map((i) => { const g = new THREE.Group(); g.position.y = 0.3 + i * KAT_BOY; g.userData.taban = g.position.y; sahne.add(g); return g; });
  const duvarlar = []; // { grup, yon } : kameranın önünde kalan duvar gizlenir
  const YON = { arka: [0, -1], on: [0, 1], sol: [-1, 0], sag: [1, 0] };
  const duvarGrubu = {};
  const dg = (k, yon) => (duvarGrubu[k + yon] ??= (() => { const grup = new THREE.Group(); katlar[k].add(grup); duvarlar.push({ grup, yon: YON[yon] }); return grup; })());
  const odaMat = {};
  const mat = (oda) => (odaMat[oda] ??= Object.assign(new THREE.MeshLambertMaterial({ vertexColors: true }), { userData: { simdi: 0 } }));
  const camMat = new THREE.MeshBasicMaterial({ color: GOK.gece.cam, transparent: true, opacity: 0.8 });
  const kovalar = new Map();
  const renk = new THREE.Color();
  function koy(oda, r, geo, x, y, z, ek = {}) {
    if (ek.rx) geo.rotateX(ek.rx); if (ek.rz) geo.rotateZ(ek.rz); if (ek.ry) geo.rotateY(ek.ry);
    geo.translate(x, y, z);
    renk.set(r);
    const n = geo.attributes.position.count, dizi = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) renk.toArray(dizi, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(dizi, 3));
    const anahtar = oda + '|' + (ek.yon || '') + '|' + (ek.cam ? 'cam' : '');
    if (!kovalar.has(anahtar)) kovalar.set(anahtar, []);
    kovalar.get(anahtar).push(geo);
  }
  // K: kutu (y alt yüzeydir), C: silindir, T: küre
  const K = (oda, r, w, h, d, x, y, z, ek) => koy(oda, r, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, ek);
  const C = (oda, r, yc, h, x, y, z, ust = yc, ek) => koy(oda, r, new THREE.CylinderGeometry(ust, yc, h, 14), x, y + h / 2, z, ek);
  const T = (oda, r, yc, x, y, z) => koy(oda, r, new THREE.IcosahedronGeometry(yc, 1).toNonIndexed(), x, y, z);
  const zemin = (oda, r, x0, x1, z0, z1) => K(oda, r, x1 - x0, 0.04, z1 - z0, (x0 + x1) / 2, 0, (z0 + z1) / 2);
  /** Dış duvar parçası. delikler: [baş, son, alt, üst, 'cam' | 'bos'] */
  function duvar(oda, yon, a, b, sabit, delikler = []) {
    const yatay = yon === 'arka' || yon === 'on', kal = 0.18;
    const p = (s, e, y0, y1, ek = {}) => { if (e - s < 0.01 || y1 - y0 < 0.01) return; const o = (s + e) / 2, w = e - s; const kk = ek.cam ? 0.04 : kal; yatay ? K(oda, ek.r || DUVAR, w, y1 - y0, kk, o, y0, sabit, { yon, ...ek }) : K(oda, ek.r || DUVAR, kk, y1 - y0, w, sabit, y0, o, { yon, ...ek }); };
    let s = a;
    for (const [d0, d1, alt, ust, tip] of delikler) {
      p(s, d0, 0, DUVAR_BOY); p(d0, d1, 0, alt); p(d0, d1, ust, DUVAR_BOY);
      if (tip === 'cam') p(d0, d1, alt, ust, { cam: true });
      if (tip === 'cam') { const o = (d0 + d1) / 2; p(o - 0.03, o + 0.03, alt, ust, { r: BEYAZ }); }
      s = d1;
    }
    p(s, b, 0, DUVAR_BOY);
  }
  /** İç bölme: kesit görünsün diye alçak, üstü koyu bantlı. kapilar: [baş, son] boşluklar */
  function bolme(oda, eksen, sabit, a, b, kapilar = []) {
    const p = (s, e) => { if (e - s < 0.01) return; const o = (s + e) / 2, w = e - s; for (const [r, y, h] of [[DUVAR, 0, BOLME], [ACIK, BOLME, 0.05]]) eksen === 'x' ? K(oda, r, w, h, 0.12, o, y, sabit) : K(oda, r, 0.12, h, w, sabit, y, o); };
    let s = a; for (const [k0, k1] of kapilar) { p(s, k0); s = k1; } p(s, b);
  }

  /* ---------- Işık, dokunma hedefi ve hareketli parçalar ---------- */
  const parla = (() => { const t = document.createElement('canvas'); t.width = t.height = 128; const x = t.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,140,1)'); g.addColorStop(0.35, 'rgba(255,196,110,.38)'); g.addColorStop(1, 'rgba(255,180,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const d = new THREE.CanvasTexture(t); d.colorSpace = THREE.SRGBColorSpace; return d; })();
  const isikMat = (r = '#FFFFFF') => new THREE.SpriteMaterial({ map: parla, color: r, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const havuzMat = () => new THREE.MeshBasicMaterial({ map: parla, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const lambalar = {};
  /** Odanın lambası: ampul, etrafındaki parıltı ve yerdeki ışık havuzu. */
  function lamba(oda, noktalar, { yaricap = 0.16, havuz = 3, kablo = true } = {}) {
    const k = katlar[ODA_KATI[oda]], ampul = new THREE.MeshBasicMaterial({ color: '#6E7F7A' }), hale = isikMat(), hv = havuzMat();
    for (const [x, y, z] of noktalar) {
      const kure = new THREE.Mesh(new THREE.SphereGeometry(yaricap, 14, 10), ampul); kure.position.set(x, y, z);
      const s = new THREE.Sprite(hale); s.position.set(x, y, z); s.scale.setScalar(yaricap * 13);
      const yer = new THREE.Mesh(new THREE.PlaneGeometry(havuz, havuz), hv); yer.rotation.x = -Math.PI / 2; yer.position.set(x, 0.07, z);
      k.add(kure, s, yer);
      if (kablo) C(oda, KOYU, 0.015, DUVAR_BOY - y, x, y, z);
    }
    lambalar[oda] = { ampul, hale, hv };
  }
  const hedefler = [], isaretler = [];
  const gorunmez = new THREE.MeshBasicMaterial({ visible: false });
  const isaretMat = (() => { const yap = (ic) => { const t = document.createElement('canvas'); t.width = t.height = 64; const x = t.getContext('2d'); x.beginPath(); x.arc(32, 32, 26, 0, 7); x.fillStyle = BEYAZ; x.fill(); x.beginPath(); x.arc(32, 32, 15, 0, 7); x.fillStyle = ic; x.fill(); const d = new THREE.CanvasTexture(t); d.colorSpace = THREE.SRGBColorSpace; return new THREE.SpriteMaterial({ map: d, depthTest: false, sizeAttenuation: false, transparent: true }); }; return [yap(GUL), yap(LAMBA)]; })();
  /** Tıklanabilir cihaz: görünmez kutu + küçük işaret noktası. */
  function hedef(id, x, y, z, w, h, d) {
    const k = ODA_KATI[CIHAZLAR[id].oda];
    const kutu = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, 0.35), Math.max(h, 0.35), Math.max(d, 0.35)), gorunmez);
    kutu.position.set(x, y, z); kutu.userData = { id, k };
    const im = new THREE.Sprite(isaretMat[0]); im.position.set(x, y + h / 2 + 0.12, z); im.scale.setScalar(0.021); im.renderOrder = 9; im.userData = { id, k }; im.visible = false;
    katlar[k].add(kutu, im); hedefler.push(kutu); isaretler.push(im);
  }
  /** Hareketli ya da rengi değişen tek parça. */
  function parca(k, geo, r, x, y, z, { ust, basic, saydam, ...ek } = {}) {
    const M = basic ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
    const o = new THREE.Mesh(geo, new M({ color: r, transparent: !!saydam, opacity: saydam || 1, ...ek }));
    o.position.set(x, y, z); (ust || katlar[k]).add(o); return o;
  }
  const kutuG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const mentese = (w, h, d, ox, oy = 0, oz = 0) => kutuG(w, h, d).translate(ox, oy, oz); // dönme noktası kenarda olan kutu

  const perdeP = {}, suP = [], buharP = [], ledler = [], klimaP = {}, kapakP = {}, sizinti = {};
  function perde(oda, yon, a, b, sabit) {
    const grup = dg(ODA_KATI[oda], yon), yatay = yon === 'arka' || yon === 'on', ic = yon === 'arka' || yon === 'sol' ? 0.17 : -0.17, w = (b - a) / 2 + 0.12;
    const kanat = () => mergeGeometries(Array.from({ length: 7 }, (_, i) => new THREE.BoxGeometry(w / 7, 2.05, i % 2 ? 0.05 : 0.1).translate((i + 0.5) * (w / 7), 0, 0)));
    const m = new THREE.MeshLambertMaterial({ color: TERRA });
    const [p1, p2] = [new THREE.Mesh(kanat(), m), new THREE.Mesh(kanat().scale(-1, 1, 1), m)];
    m.side = THREE.DoubleSide;
    [[p1, a - 0.12], [p2, b + 0.12]].forEach(([p, u]) => { yatay ? p.position.set(u, 1.4, sabit + ic) : (p.position.set(sabit + ic, 1.4, u), p.rotation.y = -Math.PI / 2); grup.add(p); });
    const o = (a + b) / 2;
    yatay ? K(oda, KOYU, b - a + 0.5, 0.05, 0.05, o, 2.44, sabit + ic, { yon }) : K(oda, KOYU, 0.05, 0.05, b - a + 0.5, sabit + ic, 2.44, o, { yon });
    perdeP[oda] = { kanat: [p1, p2], simdi: 1, m, oda };
    yatay ? hedef('perde-' + oda, a - 0.1, 1.4, sabit + ic, 0.5, 2, 0.3) : hedef('perde-' + oda, sabit + ic, 1.4, a - 0.1, 0.3, 2, 0.5);
  }
  function klima(oda, x, y, z, yan) {
    const k = ODA_KATI[oda]; yan ? K(oda, BEYAZ, 0.22, 0.28, 0.95, x, y, z) : K(oda, BEYAZ, 0.95, 0.28, 0.22, x, y, z);
    klimaP[oda] = parca(k, yan ? kutuG(0.02, 0.05, 0.75) : kutuG(0.75, 0.05, 0.02), '#5B6B66', x + (yan ? 0.12 : 0), y + 0.06, z + (yan ? 0 : 0.12), { basic: true });
    hedef('klima-' + oda, x, y + 0.14, z, yan ? 0.3 : 0.95, 0.3, yan ? 0.95 : 0.3);
  }
  const suDoku = (() => { const t = document.createElement('canvas'); t.width = 8; t.height = 32; const x = t.getContext('2d'); x.fillStyle = '#7FC4D8'; x.fillRect(0, 0, 8, 32); x.fillStyle = '#E8FAFF'; x.fillRect(1, 2, 2, 12); x.fillRect(5, 16, 2, 10); const d = new THREE.CanvasTexture(t); d.wrapT = d.wrapS = THREE.RepeatWrapping; d.colorSpace = THREE.SRGBColorSpace; return d; })();
  function su(id, x, y, z, boy, r = 0.035) { const s = parca(ODA_KATI[CIHAZLAR[id].oda], new THREE.CylinderGeometry(r, r * 1.2, boy, 8, 1, true).translate(0, -boy / 2, 0), '#FFFFFF', x, y, z, { basic: true, saydam: 0.85, map: suDoku }); s.visible = false; suP.push({ id, s }); }
  /** Armatür: gövde + kemer + su. bak: suyun aktığı yön (z+) */
  function musluk(id, x, y, z, boy = 0.3) {
    const oda = CIHAZLAR[id].oda; C(oda, METAL, 0.03, boy + 0.12, x, y, z); K(oda, METAL, 0.05, 0.05, 0.26, x, y + boy + 0.08, z + 0.11);
    su(id, x, y + boy + 0.08, z + 0.22, boy + 0.1); hedef(id, x, y + 0.2, z + 0.1, 0.4, 0.5, 0.4);
  }
  function buhar(k, x, y, z, kosul, n = 3, boy = 0.7) { for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: parla, color: '#E8F1F2', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(x, y, z); s.visible = false; katlar[k].add(s); buharP.push({ s, y, kosul, faz: i / n, boy, x }); } }
  function klozet(oda, x, z) {
    const k = ODA_KATI[oda]; K(oda, BEYAZ, 0.42, 0.75, 0.2, x, 0.04, z - 0.28); C(oda, BEYAZ, 0.16, 0.4, x, 0.04, z + 0.08, 0.24);
    const kapak = parca(k, mentese(0.42, 0.04, 0.5, 0, 0, 0.25), KUMAS, x, 0.47, z - 0.17);
    const led = parca(k, kutuG(0.36, 0.03, 0.03), '#5B6B66', x, 0.08, z + 0.27, { basic: true });
    kapakP[oda] = { kapak, led }; su2(oda, x, z); hedef('klozet-' + oda, x, 0.45, z, 0.5, 0.8, 0.7);
  }
  const sifonP = {};
  function su2(oda, x, z) { const o = parca(ODA_KATI[oda], new THREE.CylinderGeometry(0.17, 0.12, 0.04, 16), '#7FC4D8', x, 0.455, z + 0.08, { basic: true }); o.visible = false; sifonP[oda] = o; }
  function kacak(oda, x, z) {
    const k = ODA_KATI[oda]; C(oda, BEYAZ, 0.09, 0.05, x, 0.04, z);
    const led = parca(k, new THREE.SphereGeometry(0.035, 8, 6), '#6FBF8B', x, 0.1, z, { basic: true });
    const gol = parca(k, new THREE.CircleGeometry(0.62, 24), '#D8432F', x, 0.075, z, { basic: true, saydam: 0.75 }); gol.rotation.x = -Math.PI / 2; gol.visible = false;
    sizinti[oda] = { led, gol }; hedef('kacak-' + oda, x, 0.12, z, 0.4, 0.2, 0.4);
  }
  const led = (k, x, y, z, r = 0.035) => { const l = parca(k, new THREE.SphereGeometry(r, 8, 6), '#7FE0A0', x, y, z, { basic: true }); ledler.push(l); return l; };
  const bitki = (oda, x, z, b = 1, y = 0.04) => { C(oda, TERRA, 0.13 * b, 0.28 * b, x, y, z, 0.17 * b); for (const [a, e] of [[0, 0], [0.12, 0.1], [-0.11, 0.08]]) koy(oda, YESIL, new THREE.ConeGeometry(0.13 * b, 0.7 * b, 6), x + a * b, y + (0.62 + e) * b, z + a * 0.6 * b, { rz: -a * 1.6 }); };
  const masa = (oda, x, z, w, d, h = 0.74, r = AHSAP) => { K(oda, r, w, 0.06, d, x, h, z); for (const a of [-1, 1]) for (const b of [-1, 1]) K(oda, KOYUAHSAP, 0.06, h, 0.06, x + a * (w / 2 - 0.08), 0.04, z + b * (d / 2 - 0.08)); };
  const sandalye = (oda, x, z, yon) => { K(oda, ACIK, 0.42, 0.06, 0.42, x, 0.45, z); C(oda, KOYUAHSAP, 0.05, 0.42, x, 0.04, z); K(oda, ACIK, 0.42, 0.45, 0.05, x, 0.5, z + yon * 0.2); };

  await nefes();
  /* ---------- Kat döşemeleri ve merdivenler ---------- */
  const doseme = (oda, x0, x1, z0, z1, delik) => { const p = (a, b, cc, d) => b - a > 0.01 && d - cc > 0.01 && K(oda, BEYAZ, b - a, 0.25, d - cc, (a + b) / 2, -0.25, (cc + d) / 2); if (!delik) return p(x0, x1, z0, z1); const [a, b, e, f] = delik; p(x0, x1, z0, e); p(x0, x1, f, z1); p(x0, a, e, f); p(b, x1, e, f); };
  const BOSLUK = [-4.9, -2.2, -0.72, 0.12];
  doseme('dis0', -5.1, 5.1, -4.1, 4.1); doseme('dis1', -5.1, 5.1, -4.1, 4.1, BOSLUK); doseme('dis2', -5.1, 5.1, -4.1, 4.1, BOSLUK);
  const merdiven = (oda) => { for (let i = 0; i < 12; i++) K(oda, i % 2 ? AHSAP : '#B98D5F', 0.26, 0.09, 0.8, -4.85 + i * 0.235, (i + 1) * 0.245 - 0.05, -0.3); };
  const korkuluk = (oda, x0, x1, z0, z1) => { const w = Math.max(0.05, x1 - x0), d = Math.max(0.05, z1 - z0), x = (x0 + x1) / 2, z = (z0 + z1) / 2; K(oda, KOYU, w, 0.05, d, x, 0.95, z); koy(oda, '#FFFFFF', new THREE.BoxGeometry(Math.max(0.02, w - 0.1), 0.8, Math.max(0.02, d - 0.1)), x, 0.52, z, { cam: true }); };

  await nefes();
  /* ---------- İnsanlar ve ortak mobilyalar ---------- */
  const TEN = ['#E8B996', '#C98F68', '#8D5B3E', '#F0CBAE'], ekip = {};
  /** Ayakta duran görevli. UV-C çalışırken oda boşalır, görevli de görünmez. */
  function gorevli(oda, x, z, r, ten = 0, sac = '#4A2F26') {
    const k = ODA_KATI[oda], g = new THREE.Group(); g.position.set(x, 0, z); katlar[k].add(g); (ekip[oda] ??= []).push(g);
    parca(k, new THREE.CylinderGeometry(0.12, 0.13, 0.75, 12), KOYU, 0, 0.41, 0, { ust: g }); parca(k, new THREE.CylinderGeometry(0.15, 0.2, 0.7, 14), r, 0, 1.06, 0, { ust: g });
    parca(k, new THREE.IcosahedronGeometry(0.14, 2), TEN[ten], 0, 1.58, 0, { ust: g }); parca(k, new THREE.IcosahedronGeometry(0.135, 2), sac, 0, 1.64, -0.04, { ust: g }); parca(k, new THREE.IcosahedronGeometry(0.07, 1), sac, 0, 1.74, -0.12, { ust: g });
  }
  /** Koltukta oturan danışan: bekleyen sayısı değiştikçe görünür ya da kaybolur. Yüzü ekrana dönük. */
  function oturan(x, z, r, ten) {
    const g = new THREE.Group(); g.position.set(x, 0, z); katlar[0].add(g);
    parca(0, new THREE.CylinderGeometry(0.15, 0.19, 0.62, 12), r, 0.05, 0.84, 0, { ust: g }); parca(0, new THREE.IcosahedronGeometry(0.14, 2), TEN[ten], 0.03, 1.29, 0, { ust: g }); parca(0, new THREE.IcosahedronGeometry(0.135, 2), ten % 2 ? '#2E2320' : '#6B4433', 0.07, 1.34, 0, { ust: g });
    parca(0, kutuG(0.42, 0.15, 0.3), KOYU, -0.16, 0.58, 0, { ust: g }); parca(0, kutuG(0.13, 0.5, 0.28), KOYU, -0.33, 0.3, 0, { ust: g }); return g;
  }
  const lavabo = (oda, x, z, w = 0.7) => { K(oda, AHSAP, w, 0.7, 0.45, x, 0.04, z); K(oda, BEYAZ, w - 0.1, 0.12, 0.42, x, 0.74, z); musluk('lavabo-' + oda, x, 0.84, z - 0.17, 0.16); };
  /** Duvar rafı ve üstündeki bakım ürünleri */
  const raf = (oda, x, z, w, n, ys = [1.45, 1.85]) => { for (const y of ys) { K(oda, SAMPANYA, w, 0.03, 0.24, x, y, z); for (let i = 0; i < n; i++) { const r = [GUL, BEYAZ, SAMPANYA, ACIK][(i + ys.indexOf(y)) % 4], b = 0.13 + ((i * 7) % 3) * 0.05, px = x - w / 2 + 0.12 + i * ((w - 0.24) / Math.max(1, n - 1)); C(oda, r, 0.045, b, px, y + 0.03, z); C(oda, SAMPANYA, 0.02, 0.05, px, y + 0.03 + b, z); } } };
  /** Yuvarlak kenarlı kanepe: arkası +x yönünde */
  const kanepe = (x, z, u, r) => { K('lounge', r, 0.72, 0.36, u, x, 0.1, z); C('lounge', r, 0.17, u, 0, 0, 0); K('lounge', r, 0.2, 0.72, u, x + 0.36, 0.1, z); for (const s of [-1, 1]) K('lounge', r, 0.72, 0.52, 0.16, x, 0.1, z + s * (u / 2 + 0.06)); K('lounge', SAMPANYA, 0.6, 0.08, u - 0.1, x, 0.03, z); };
  /** Bakım koltuğu: oturak ve ayaklık sabit, sırt hareketli. Baş sola dönük. */
  const sirtP = {};
  function bakimKoltugu(n, x, z, r) {
    const oda = 'lazer' + n; C(oda, SAMPANYA, 0.34, 0.06, x, 0.04, z); C(oda, METAL, 0.1, 0.36, x, 0.08, z); K(oda, r, 0.78, 0.18, 0.72, x + 0.1, 0.42, z); K(oda, r, 0.8, 0.14, 0.6, x + 0.85, 0.4, z); K(oda, BEYAZ, 1.3, 0.03, 0.44, x + 0.6, 0.6, z);
    const g = new THREE.Group(); g.position.set(x - 0.28, 0.52, z); katlar[1].add(g); parca(1, mentese(1.05, 0.16, 0.7, -0.5), r, 0, 0, 0, { ust: g }); parca(1, mentese(0.3, 0.12, 0.42, -0.9, 0.12), BEYAZ, 0, 0, 0, { ust: g }); sirtP[n] = g; hedef('koltuk-' + n, x, 0.6, z, 1.8, 0.7, 0.75);
  }
  /** Lazer ünitesi: ekranlı gövde, hortum ve başlık */
  const lazerP = {};
  function lazerUnitesi(n, x, z) {
    const oda = 'lazer' + n; K(oda, BEYAZ, 0.55, 1.05, 0.5, x, 0.1, z); K(oda, GUL, 0.57, 0.12, 0.52, x, 0.3, z); K(oda, SAMPANYA, 0.6, 0.05, 0.55, x, 1.15, z); K(oda, KOYU, 0.5, 0.36, 0.05, x, 1.24, z - 0.1); for (const a of [-1, 1]) for (const b of [-1, 1]) C(oda, KOYU, 0.05, 0.08, x + a * 0.2, 0.03, z + b * 0.18);
    const ekran = parca(1, new THREE.PlaneGeometry(0.42, 0.28), '#4A342E', x, 1.42, z - 0.07, { basic: true }), hale = new THREE.Sprite(isikMat('#FF7A8A')); hale.position.set(x - 0.45, 1.0, z + 0.1); hale.scale.setScalar(1.5); katlar[1].add(hale);
    K(oda, METAL, 0.04, 0.75, 0.04, x - 0.2, 1.2, z); K(oda, METAL, 0.5, 0.04, 0.04, x - 0.42, 1.93, z); C(oda, METAL, 0.02, 0.6, x - 0.65, 1.35, z); C(oda, BEYAZ, 0.05, 0.22, x - 0.65, 1.14, z, 0.07); lazerP[n] = { ekran, hale }; hedef('lazer-' + n, x, 0.8, z, 0.7, 1.5, 0.6);
  }
  /** Kapı üstü "lazer aktif" ışığı: çerçeve + uyarı lambası */
  const uyariP = {};
  function uyari(n, x, z, yan) { const oda = 'koridor', d = 0.5; for (const s of [-1, 1]) yan ? K(oda, SAMPANYA, 0.08, 2.15, 0.06, x, 0.04, z + s * d) : K(oda, SAMPANYA, 0.06, 2.15, 0.08, x + s * d, 0.04, z); yan ? K(oda, SAMPANYA, 0.08, 0.06, 1.06, x, 2.19, z) : K(oda, SAMPANYA, 1.06, 0.06, 0.08, x, 2.19, z); const l = parca(1, yan ? kutuG(0.14, 0.16, 0.5) : kutuG(0.5, 0.16, 0.14), '#8F7F78', x, 2.34, z, { basic: true }), hale = new THREE.Sprite(isikMat('#FF4F5E')); hale.position.set(x, 2.36, z); hale.scale.setScalar(2.2); katlar[1].add(hale); uyariP[n] = { l, hale }; }

  await nefes();
  /* ---------- ZEMİN KAT: karşılama ---------- */
  zemin('giris', FAYANS, -5, -2.2, -0.9, 4); zemin('wc', '#E3CFC8', -5, -2.2, -4, -0.9); zemin('lounge', '#E2CBB2', -2.2, 1.8, -4, -0.4); zemin('lounge', '#E2CBB2', -2.2, 5, -0.4, 4); zemin('resepsiyon', FAYANS, 1.8, 5, -4, -0.4);
  duvar('wc', 'arka', -5, -2.2, -4); duvar('lounge', 'arka', -2.2, 1.8, -4, [[-0.4, 1.2, 0.55, 2.3, 'cam']]); duvar('resepsiyon', 'arka', 1.8, 5, -4);
  duvar('wc', 'sol', -4, -0.9, -5, [[-2.9, -2.3, 1.5, 2.2, 'cam']]); duvar('giris', 'sol', -0.9, 4, -5, [[1.5, 2.9, 0, 2.2, 'bos']]); duvar('resepsiyon', 'sag', -4, -0.4, 5, [[-2.6, -1.4, 0.9, 2.2, 'cam']]); duvar('lounge', 'sag', -0.4, 4, 5, [[0.8, 3, 0.5, 2.3, 'cam']]);
  duvar('giris', 'on', -5, -2.2, 4, [[-4.2, -3.2, 0.9, 2.2, 'cam']]); duvar('lounge', 'on', -2.2, 5, 4, [[-1.4, 0.2, 0.5, 2.3, 'cam'], [1.2, 3, 0, 2.3, 'cam']]);
  bolme('wc', 'x', -0.9, -5, -2.2, [[-3.2, -2.35]]); bolme('wc', 'z', -2.2, -4, -0.9); bolme('lounge', 'z', -2.2, 1.3, 4); merdiven('merdiven0');
  // Giriş: sensörlü kayar kapı, check-in kiosku, fiber modem
  const kapiP = [1, -1].map((s) => { const p = parca(0, kutuG(0.05, 2.1, 0.72), '#F3E3E0', -5, 1.08, 2.2 + s * 0.36, { ust: dg(0, 'sol'), saydam: 0.6 }); p.userData.s = s; return p; }); hedef('kapi', -5, 1.1, 2.2, 0.3, 2.1, 1.4);
  lamba('giris', [[-3.6, 2.35, 2.4], [-5.35, 2.45, 2.2]], { yaricap: 0.13, kablo: false }); hedef('isik-giris', -3.6, 2.35, 2.4, 0.4, 0.4, 0.4); K('giris', ACIK, 1.3, 0.03, 1.3, -4.1, 0.05, 2.2);
  K('giris', SAMPANYA, 0.46, 1.1, 0.16, -2.75, 0.04, 0.85); K('giris', BEYAZ, 0.62, 0.8, 0.09, -2.75, 1.05, 0.93); const kioskEkran = parca(0, new THREE.PlaneGeometry(0.5, 0.64), ACIK, -2.75, 1.45, 0.985, { basic: true }); for (const [a, b] of [[-0.08, 0.08], [0.08, 0.08], [-0.08, -0.08]]) parca(0, new THREE.PlaneGeometry(0.11, 0.11), BEYAZ, -2.75 + a, 1.45 + b, 0.99, { basic: true }); hedef('kiosk', -2.75, 1.1, 0.95, 0.65, 1.5, 0.35);
  K('giris', KOYUAHSAP, 0.4, 0.75, 0.9, -4.75, 0.04, 3.4); K('giris', BEYAZ, 0.24, 0.09, 0.4, -4.75, 0.79, 3.4); C('giris', KOYU, 0.015, 0.32, -4.83, 0.85, 3.25); C('giris', KOYU, 0.015, 0.32, -4.83, 0.85, 3.55); led(0, -4.62, 0.86, 3.4, 0.045); bitki('giris', -2.6, 3.5, 1.2);
  // WC
  klozet('wc', -4.2, -3.4); lavabo('wc', -2.85, -3.65); K('wc', SAMPANYA, 0.56, 0.76, 0.03, -2.85, 1.3, -3.9); K('wc', '#F6EEEA', 0.48, 0.68, 0.04, -2.85, 1.34, -3.895); K('wc', METAL, 0.05, 0.05, 0.8, -3.78, 0.8, -3.3); K('wc', METAL, 0.05, 0.76, 0.05, -3.78, 0.04, -2.92);
  K('wc', BEYAZ, 0.04, 0.5, 0.5, -4.9, 1.85, -1.75); const wcPervane = new THREE.Group(); wcPervane.position.set(-4.85, 2.1, -1.75); wcPervane.rotation.y = Math.PI / 2; katlar[0].add(wcPervane); for (let i = 0; i < 4; i++) { const b = parca(0, mentese(0.2, 0.07, 0.02, 0.1), GUL, 0, 0, 0, { ust: wcPervane }); b.rotation.z = i * Math.PI / 2; } hedef('fan', -4.86, 2.1, -1.75, 0.2, 0.5, 0.5);
  kacak('wc', -3.3, -1.9); lamba('wc', [[-3.6, 2.2, -2.5]], { havuz: 2.6 }); hedef('isik-wc', -3.6, 2.2, -2.5, 0.4, 0.4, 0.4);
  await nefes();
  // VIP Lounge: ekran, kanepeler, sehpa, ay aynası, HEPA ünitesi, asansör
  perde('lounge', 'arka', -0.4, 1.2, -4); klima('lounge', 0.4, 2.45, -3.8); K('lounge', SAMPANYA, 0.08, 1.1, 1.95, -2.02, 1.35, 2.6); for (const z of [1.9, 3.3]) K('lounge', SAMPANYA, 0.06, 1.35, 0.06, -2.02, 0.04, z);
  const tvTuval = document.createElement('canvas'); tvTuval.width = 384; tvTuval.height = 208; const tvDoku = new THREE.CanvasTexture(tvTuval); tvDoku.colorSpace = THREE.SRGBColorSpace;
  const tvEkran = parca(0, new THREE.PlaneGeometry(1.83, 0.99), '#3A2A26', -1.975, 1.9, 2.6, { basic: true }); tvEkran.rotation.y = Math.PI / 2; const tvHale = new THREE.Sprite(isikMat('#F0B9C0')); tvHale.position.set(-1.6, 1.9, 2.6); tvHale.scale.setScalar(3); katlar[0].add(tvHale); hedef('sira', -1.98, 1.9, 2.6, 0.3, 1.1, 1.95);
  C('lounge', '#F1DDD6', 1.75, 0.025, 1.3, 0.042, 2.1, 1.75); kanepe(1.75, 2.1, 2.2, GUL); kanepe(4, 2.1, 2.2, BEYAZ); C('lounge', SAMPANYA, 0.5, 0.05, 0.6, 0.4, 2.1); C('lounge', SAMPANYA, 0.05, 0.38, 0.6, 0.04, 2.1); C('lounge', BEYAZ, 0.09, 0.14, 0.5, 0.45, 2.2, 0.06); T('lounge', GUL, 0.1, 0.5, 0.66, 2.2); C('lounge', SAMPANYA, 0.38, 0.05, 2.95, 0.4, 2.1); C('lounge', SAMPANYA, 0.04, 0.38, 2.95, 0.04, 2.1);
  const danisanlar = [[1.72, 1.4, '#8D9FA8', 0], [3.97, 2.8, SAMPANYA, 1], [1.72, 2.8, '#7E5A66', 2], [3.97, 1.4, GUL, 3], [1.72, 2.1, BEYAZ, 0], [3.97, 2.1, '#8DA184', 1]].map((a) => oturan(...a));
  K('lounge', SAMPANYA, 1.3, 0.07, 0.36, -1.45, 0.78, -3.75); for (const x of [-1.95, -0.95]) K('lounge', SAMPANYA, 0.05, 0.75, 0.3, x, 0.04, -3.75); koy('lounge', SAMPANYA, new THREE.CylinderGeometry(0.5, 0.5, 0.04, 40).rotateX(Math.PI / 2), -1.45, 1.75, -3.89); koy('lounge', '#F6EEEA', new THREE.CylinderGeometry(0.45, 0.45, 0.05, 40).rotateX(Math.PI / 2), -1.45, 1.75, -3.88); C('lounge', BEYAZ, 0.09, 0.2, -1.8, 0.85, -3.75, 0.06); T('lounge', ACIK, 0.14, -1.8, 1.16, -3.75); T('lounge', GUL, 0.1, -1.68, 1.22, -3.72);
  K('lounge', BEYAZ, 0.62, 1.15, 0.36, -1.75, 0.04, -1.35); const pervane = new THREE.Group(); pervane.position.set(-1.75, 0.82, -1.15); katlar[0].add(pervane); koy('lounge', GUL, new THREE.CylinderGeometry(0.24, 0.24, 0.02, 28).rotateX(Math.PI / 2), -1.75, 0.82, -1.165); for (let i = 0; i < 5; i++) { const b = parca(0, mentese(0.19, 0.075, 0.02, 0.11), BEYAZ, 0, 0, 0, { ust: pervane }); b.rotation.z = i * Math.PI * 0.4; } const havaLed = parca(0, kutuG(0.3, 0.05, 0.02), '#7FE0A0', -1.75, 0.38, -1.16, { basic: true }); hedef('hava', -1.75, 0.65, -1.3, 0.65, 1.15, 0.45);
  bitki('lounge', 4.6, 3.6, 1.2); bitki('lounge', 1.45, -3.6, 1.2); bitki('lounge', -1.85, 0.1, 1); lamba('lounge', [[1.2, 2.05, 2.1], [3.4, 2.05, 2.1], [-0.4, 2.05, -1.9]], { yaricap: 0.2, havuz: 4.2 }); hedef('isik-lounge', 1.2, 2.05, 2.1, 0.5, 0.5, 0.5);
  const AS = [0.9, -0.42]; for (const oda of ['lounge', 'koridor', 'koridor2']) { const u = oda === 'lounge' ? 2.6 : 1.27; for (const a of [-1, 1]) for (const b of [-1, 1]) K(oda, SAMPANYA, 0.05, u, 0.05, AS[0] + a * 0.4, 0.02, AS[1] + b * 0.33); K(oda, SAMPANYA, 0.85, 0.05, 0.05, AS[0], u, AS[1] - 0.33); for (const a of [-1, 1]) K(oda, SAMPANYA, 0.05, 0.05, 0.7, AS[0] + a * 0.4, u, AS[1]); }
  const kabin = new THREE.Group(); kabin.position.set(AS[0], 0.35, AS[1]); sahne.add(kabin); parca(0, kutuG(0.68, 0.06, 0.56), KOYU, 0, 0.05, 0, { ust: kabin }); parca(0, kutuG(0.68, 1.9, 0.03), '#F3E3E0', 0, 1.02, -0.26, { ust: kabin, saydam: 0.7 }); parca(0, kutuG(0.03, 1.9, 0.52), '#F3E3E0', -0.33, 1.02, 0, { ust: kabin, saydam: 0.7 }); parca(0, kutuG(0.68, 0.06, 0.56), LAMBA, 0, 2, 0, { ust: kabin, basic: true }); hedef('asansor', AS[0], 1.2, AS[1], 0.8, 2.2, 0.65);
  await nefes();
  // Resepsiyon: kavisli banko, ürün duvarı
  for (let i = 0; i < 7; i++) { const a = -0.72 + i * 0.24; koy('resepsiyon', i % 2 ? BEYAZ : '#F3E1DA', new THREE.BoxGeometry(0.5, 0.98, 0.3), 3.5 + Math.sin(a) * 2, 0.53, -3.5 + Math.cos(a) * 2, { ry: a }); koy('resepsiyon', SAMPANYA, new THREE.BoxGeometry(0.52, 0.06, 0.46), 3.5 + Math.sin(a) * 1.96, 1.05, -3.5 + Math.cos(a) * 1.96, { ry: a }); }
  K('resepsiyon', KOYU, 0.48, 0.32, 0.04, 3.2, 1.12, -1.65); gorevli('resepsiyon', 3.75, -2.35, ACIK, 0); raf('resepsiyon', 3.4, -3.85, 2.6, 11, [0.7, 1.2, 1.7, 2.15]); lamba('resepsiyon', [[2.7, 1.95, -1.6], [3.5, 1.95, -1.45], [4.3, 1.95, -1.6]], { yaricap: 0.11, havuz: 2.8 }); hedef('isik-resepsiyon', 3.5, 1.95, -1.45, 0.4, 0.4, 0.4);
  await nefes();
  // Veranda ve bahçe
  K('avlu', '#D8BEA4', 7.3, 0.22, 1.7, 1.45, -0.2, 4.95); for (let i = 0; i < 8; i++) K('avlu', AHSAP, 7.3, 0.012, 0.03, 1.45, 0.02, 4.25 + i * 0.2); korkuluk('avlu', -2.15, 0.9, 5.75, 5.75); korkuluk('avlu', 2.6, 5.05, 5.75, 5.75); korkuluk('avlu', 5.05, 5.05, 4.1, 5.75); K('avlu', '#D8BEA4', 1.6, 0.14, 0.4, 1.75, -0.28, 6);
  for (const x of [-1, 4]) { K('avlu', BEYAZ, 1.5, 0.3, 0.5, x, 0.14, 4.7); K('avlu', GUL, 1.4, 0.1, 0.46, x, 0.44, 4.72); } bitki('avlu', 0.4, 5.4, 1); bitki('avlu', 2.9, 5.4, 1); lamba('avlu', [[-0.6, 2, 4.35], [4.2, 2, 4.35]], { yaricap: 0.1, havuz: 2.8, kablo: false }); hedef('isik-avlu', 4.2, 2, 4.35, 0.4, 0.4, 0.4);
  koy('bahce', '#A8B897', new THREE.CylinderGeometry(11.2, 11.4, 0.3, 64), 0.4, -0.46, 1.4); koy('bahce', '#B08D74', new THREE.CylinderGeometry(11.4, 10.2, 0.8, 64), 0.4, -1.01, 1.4);
  K('bahce', '#F3E7DD', 1.7, 0.04, 6.4, -7.5, -0.31, 5.1); K('bahce', '#F3E7DD', 9.6, 0.04, 1.3, -2.7, -0.315, 7.65); koy('bahce', BEYAZ, new THREE.BoxGeometry(1.85, 0.1, 1.5), -6, -0.17, 2.2, { rz: 0.17 }); for (const s of [-0.78, 0.78]) { koy('bahce', SAMPANYA, new THREE.BoxGeometry(1.8, 0.05, 0.05), -6, 0.65, 2.2 + s, { rz: 0.17 }); for (const x of [-6.75, -5.3]) C('bahce', SAMPANYA, 0.025, 0.95, x, -0.3 + (x + 6.75) * 0.17, 2.2 + s); }
  /** Çiçekli ağaç: pembe taç */
  const agac = (x, z, b, r1 = '#DDA9B2', r2 = '#EBC6CB') => { C('bahce', KOYUAHSAP, 0.12 * b, 1.3 * b, x, -0.35, z, 0.08 * b); T('bahce', r1, 0.95 * b, x, 1.6 * b, z); T('bahce', r2, 0.65 * b, x + 0.5 * b, 2.2 * b, z + 0.1); T('bahce', r2, 0.5 * b, x - 0.55 * b, 1.95 * b, z + 0.25); };
  agac(7.7, 4.6, 1); agac(-7.6, -2.8, 1.5, '#8FA283', '#A5B697'); agac(8.2, -2.6, 1.35, '#8FA283', '#A5B697'); for (const [x, z, r] of [[-3.4, 5, '#8FA283'], [-4.4, 5.1, '#DDA9B2'], [6.3, 6.6, '#EBC6CB'], [6.2, 0.4, '#8FA283'], [6.2, 1.5, '#DDA9B2']]) T('bahce', r, 0.42, x, -0.12, z);
  // Tabela: markanın ayı ve adı
  try { await document.fonts.load('400 60px Marcellus', 'Luna Clinic'); } catch { /* yedek fontla çizilir */ }
  const tabela = (() => { const t = document.createElement('canvas'); t.width = 640; t.height = 160; const x = t.getContext('2d'); x.fillStyle = '#FFF9F4'; x.fillRect(0, 0, 640, 160); x.fillStyle = '#D8A7B1'; x.beginPath(); x.arc(92, 80, 46, 0, 7); x.fill(); x.fillStyle = '#8A4B5A'; x.beginPath(); x.arc(92, 80, 46, -Math.PI / 2, Math.PI / 2); x.ellipse(92, 80, 18, 46, 0, Math.PI / 2, -Math.PI / 2, true); x.fill(); x.fillStyle = '#2E2320'; x.font = '400 84px Marcellus, serif'; x.textBaseline = 'middle'; x.fillText('Luna Clinic', 168, 86); const d = new THREE.CanvasTexture(t); d.colorSpace = THREE.SRGBColorSpace; d.anisotropy = 4; return d; })();
  const levha = (k, w, x, y, z) => { parca(k, new THREE.PlaneGeometry(w, w / 4), '#FFFFFF', x, y, z + 0.051, { basic: true, map: tabela }); parca(k, kutuG(w + 0.08, w / 4 + 0.08, 0.1), SAMPANYA, x, y, z); };
  levha(0, 2.8, -2.7, 0.62, 6.45); for (const x of [-3.7, -1.7]) C('bahce', SAMPANYA, 0.05, 0.7, x, -0.35, 6.45); levha(3, 4.4, -1.5, 0.62, 1.38); for (const x of [-3, 0]) K('cati', SAMPANYA, 0.07, 0.3, 0.07, x, 0, 1.35);
  const babalar = [[0.6, 7], [3.4, 8.2], [-5.6, 6.6], [-6.4, 4.2], [6.6, 2.8]]; for (const [x, z] of babalar) C('bahce', SAMPANYA, 0.05, 0.6, x, -0.35, z); lamba('bahce', babalar.map(([x, z]) => [x, 0.33, z]), { yaricap: 0.11, havuz: 3.6, kablo: false }); hedef('isik-bahce', 3.4, 0.2, 8.2, 0.5, 0.8, 0.5);

  await nefes();
  /* ---------- 1. KAT: cilt analizi ve lazer ---------- */
  zemin('koridor', '#E2CBB2', -2.2, 2, -0.8, 0.8); zemin('koridor', '#E2CBB2', -5, -2.2, 0.12, 0.8); zemin('hazirlik', '#E3CFC8', -5, -2, -4, -0.8); zemin('analiz', FAYANS, -2, 2, -4, -0.8); zemin('lazer1', '#EBDAD2', -5, 2, 0.8, 4); zemin('lazer2', '#E6CDB8', 2, 5, -4, 0.95); zemin('spa', '#D9B892', 2, 5, 0.95, 4);
  duvar('hazirlik', 'arka', -5, -2, -4); duvar('analiz', 'arka', -2, 2, -4, [[-0.8, 0.8, 0.85, 2.3, 'cam']]); duvar('lazer2', 'arka', 2, 5, -4, [[2.9, 4.3, 0.95, 2.3, 'cam']]); duvar('hazirlik', 'sol', -4, -0.8, -5); duvar('koridor', 'sol', -0.8, 0.8, -5); duvar('lazer1', 'sol', 0.8, 4, -5, [[1.7, 3.2, 0.7, 2.3, 'cam']]);
  duvar('lazer2', 'sag', -4, 0.95, 5, [[-0.8, 0.6, 1.05, 2.2, 'cam']]); duvar('spa', 'sag', 0.95, 4, 5, [[1.6, 3.4, 1.05, 2.2, 'cam']]); duvar('lazer1', 'on', -5, 2, 4, [[-3.8, -2.2, 0.7, 2.3, 'cam'], [-0.8, 0.9, 0.7, 2.3, 'cam']]); duvar('spa', 'on', 2, 5, 4, [[2.8, 4.2, 0.7, 2.3, 'cam']]);
  bolme('hazirlik', 'x', -0.8, -5, -2, [[-3, -2.25]]); bolme('analiz', 'x', -0.8, -2, 2, [[-1.4, -0.5]]); bolme('analiz', 'z', -2, -4, -0.8); bolme('analiz', 'z', 2, -4, -0.8); bolme('lazer1', 'x', 0.8, -5, 2, [[-0.9, 0.05]]); bolme('lazer2', 'z', 2, -0.8, 0.95, [[-0.1, 0.8]]); bolme('spa', 'z', 2, 0.95, 4); bolme('lazer2', 'x', 0.95, 2, 5, [[2.15, 3]]);
  merdiven('merdiven1'); K('koridor', ACIK, 2.4, 0.02, 0.6, -0.7, 0.05, 0.3); C('koridor', BEYAZ, 0.12, 0.16, -1.9, 1.32, -0.8, 0.1); led(1, -1.9, 1.52, -0.78, 0.045); uyari(1, -0.42, 0.8); uyari(2, 2, 0.35, true); lamba('koridor', [[-1.6, 2.2, 0.2]], { yaricap: 0.13, havuz: 2.4 }); hedef('isik-koridor', -1.6, 2.2, 0.2, 0.4, 0.4, 0.4);
  // Cilt analiz odası: halka cihaz, rapor ekranı, LED muayene ışığı
  masa('analiz', -0.9, -2.7, 1.5, 0.75, 0.74, BEYAZ); K('analiz', BEYAZ, 0.6, 0.12, 0.5, -1.2, 0.8, -2.75); koy('analiz', BEYAZ, new THREE.TorusGeometry(0.3, 0.07, 10, 28), -1.2, 1.22, -2.75, { ry: 0.5 }); const halka = parca(1, new THREE.TorusGeometry(0.24, 0.022, 8, 28), '#E9D7CF', -1.2, 1.22, -2.75, { basic: true }); halka.rotation.y = 0.5; C('analiz', SAMPANYA, 0.03, 0.16, -1.2, 0.92, -2.72);
  K('analiz', KOYU, 0.78, 0.52, 0.05, -0.45, 0.94, -2.95); C('analiz', SAMPANYA, 0.03, 0.15, -0.45, 0.8, -2.95); const anTuval = document.createElement('canvas'); anTuval.width = 192; anTuval.height = 120; const anDoku = new THREE.CanvasTexture(anTuval); anDoku.colorSpace = THREE.SRGBColorSpace; const anEkran = parca(1, new THREE.PlaneGeometry(0.72, 0.45), '#3A2A26', -0.45, 1.2, -2.92, { basic: true }); hedef('analizcihaz', -0.85, 1.1, -2.8, 1.4, 0.85, 0.6);
  C('analiz', METAL, 0.03, 0.42, -1.15, 0.04, -1.85); C('analiz', GUL, 0.24, 0.1, -1.15, 0.46, -1.85); C('analiz', METAL, 0.17, 0.05, 0.35, 0.04, -3.3); C('analiz', SAMPANYA, 0.022, 1.75, 0.35, 0.06, -3.3); K('analiz', SAMPANYA, 0.6, 0.035, 0.035, 0.08, 1.8, -3.3); const ledBas = parca(1, new THREE.TorusGeometry(0.17, 0.035, 8, 26).rotateX(Math.PI / 2), '#A89890', -0.22, 1.78, -3.3, { basic: true }), ledHale = new THREE.Sprite(isikMat()); ledHale.position.set(-0.22, 1.7, -3.1); ledHale.scale.setScalar(2.4); katlar[1].add(ledHale); hedef('muayene', -0.1, 1.78, -3.3, 0.7, 0.35, 0.45);
  gorevli('analiz', 0.25, -2.35, BEYAZ, 2); raf('analiz', 1.45, -3.85, 0.9, 5); perde('analiz', 'arka', -0.8, 0.8, -4); klima('analiz', 1.4, 2.45, -3.8); lamba('analiz', [[1, 2.25, -1.3]], { havuz: 3.4 }); hedef('isik-analiz', 1, 2.25, -1.3, 0.4, 0.4, 0.4);
  // Lazer odası 1
  bakimKoltugu(1, -2, 2.5, GUL); lazerUnitesi(1, -2.9, 1.45); C('lazer1', GUL, 0.18, 0.08, -2.9, 0.5, 3.3); C('lazer1', METAL, 0.03, 0.46, -2.9, 0.04, 3.3); gorevli('lazer1', -3.35, 2.2, BEYAZ, 3); K('lazer1', AHSAP, 1.7, 0.8, 0.42, 0.95, 0.04, 1.1); K('lazer1', BEYAZ, 1.75, 0.05, 0.46, 0.95, 0.84, 1.11); for (let i = 0; i < 5; i++) C('lazer1', [ACIK, BEYAZ, SAMPANYA][i % 3], 0.05, 0.14 + (i % 2) * 0.06, 0.4 + i * 0.16, 0.89, 1.1); for (let i = 0; i < 3; i++) K('lazer1', BEYAZ, 0.34, 0.08, 0.26, 1.5, 0.89 + i * 0.085, 1.1);
  bitki('lazer1', -4.6, 3.6, 1); bitki('lazer1', 1.6, 3.6, 1.1); perde('lazer1', 'sol', 1.7, 3.2, -5); klima('lazer1', -4.8, 2.45, 2.45, true); lamba('lazer1', [[-0.2, 2.1, 2.5]], { yaricap: 0.19, havuz: 4.4 }); hedef('isik-lazer1', -0.2, 2.1, 2.5, 0.4, 0.4, 0.4);
  await nefes();
  // Lazer odası 2: mahremiyet camı, spa köşesi
  bakimKoltugu(2, 3.35, -1.3, BEYAZ); lazerUnitesi(2, 2.7, -2.4); const camP = parca(1, kutuG(1.95, 0.8, 0.05), '#E9C7CB', 4.02, 1.74, 0.95, { saydam: 0.85 }); K('lazer2', SAMPANYA, 2, 0.05, 0.07, 4.02, 2.15, 0.95); hedef('cam', 4.02, 1.74, 0.95, 1.9, 0.8, 0.25);
  bitki('lazer2', 4.6, -3.5, 1); gorevli('lazer2', 3.1, -3, ACIK, 1); perde('lazer2', 'arka', 2.9, 4.3, -4); klima('lazer2', 3.6, 2.5, -3.8); lamba('lazer2', [[3.6, 2.1, -0.4]], { yaricap: 0.17, havuz: 4 }); hedef('isik-lazer2', 3.6, 2.1, -0.4, 0.4, 0.4, 0.4);
  // Spa odası: jakuzi, masaj yatağı, mumlar ve aroma difüzörü
  C('spa', AHSAP, 0.84, 0.6, 3.95, 0.04, 3.02, 0.84); C('spa', BEYAZ, 0.9, 0.07, 3.95, 0.62, 3.02); const jakuziSu = parca(1, new THREE.CylinderGeometry(0.74, 0.74, 0.02, 36), '#BFD9DC', 3.95, 0.7, 3.02, { basic: true }); hedef('jakuzi', 3.95, 0.5, 3.02, 1.7, 0.8, 1.7);
  const kopukler = Array.from({ length: 14 }, (_, n) => { const a = n * 2.4, r = 0.12 + (n % 5) * 0.12, p = parca(1, new THREE.IcosahedronGeometry(0.045 + (n % 3) * 0.015, 1), '#FFFFFF', 3.95 + Math.cos(a) * r, 0.72, 3.02 + Math.sin(a) * r, { basic: true }); p.userData.faz = n * 0.9; return p; }); buhar(1, 3.95, 0.85, 3.02, () => durum.jakuzi.acik, 5, 1);
  K('spa', KOYUAHSAP, 0.7, 0.2, 0.4, 2.98, 0.04, 3.3); K('spa', AHSAP, 1.75, 0.5, 0.62, 3.95, 0.04, 1.55); K('spa', BEYAZ, 1.8, 0.14, 0.68, 3.95, 0.54, 1.55); K('spa', GUL, 0.6, 0.03, 0.7, 4.3, 0.68, 1.55); K('spa', BEYAZ, 0.3, 0.09, 0.42, 3.2, 0.68, 1.55); for (let n = 0; n < 4; n++) T('spa', KOYU, 0.045, 3.6 + n * 0.13, 0.71, 1.55);
  K('spa', AHSAP, 0.42, 0.42, 1.7, 2.32, 0.04, 2.35); for (const [z, h] of [[1.7, 0.16], [1.86, 0.24], [2.02, 0.12]]) { C('spa', BEYAZ, 0.055, h, 2.32, 0.46, z); T('spa', LAMBA, 0.032, 2.32, 0.5 + h, z); } for (let n = 0; n < 3; n++) K('spa', [BEYAZ, ACIK, BEYAZ][n], 0.32, 0.09, 0.28, 2.32, 0.46 + n * 0.09, 2.95);
  C('spa', SAMPANYA, 0.09, 0.2, 2.32, 0.46, 2.45, 0.06); buhar(1, 2.32, 0.75, 2.45, () => durum.difuzor.acik, 3, 0.8); hedef('difuzor', 2.32, 0.6, 2.45, 0.3, 0.4, 0.35); bitki('spa', 2.4, 3.65, 1.1); bitki('spa', 4.72, 3.75, 0.9);
  lamba('spa', [[2.95, 2.1, 2.3], [4.5, 2.1, 2.3]], { yaricap: 0.15, havuz: 3.2 }); hedef('isik-spa', 2.95, 2.1, 2.3, 0.4, 0.4, 0.4);
  // Hazırlık: alet sterilizatörü ve lavabo
  K('hazirlik', AHSAP, 1.5, 0.8, 0.5, -3.1, 0.04, -3.7); K('hazirlik', BEYAZ, 1.55, 0.05, 0.56, -3.1, 0.84, -3.68); K('hazirlik', METAL, 0.5, 0.02, 0.36, -2.75, 0.885, -3.62); musluk('lavabo-hazirlik', -2.75, 0.89, -3.86, 0.24); raf('hazirlik', -3.1, -3.82, 1.4, 7);
  K('hazirlik', '#E6DAD3', 0.95, 1.5, 0.75, -4.45, 0.04, -3.58); koy('hazirlik', BEYAZ, new THREE.CylinderGeometry(0.34, 0.34, 0.06, 28).rotateX(Math.PI / 2), -4.45, 0.95, -3.18); koy('hazirlik', SAMPANYA, new THREE.TorusGeometry(0.2, 0.025, 8, 24), -4.45, 0.95, -3.13); const otoLed = parca(1, kutuG(0.5, 0.09, 0.02), '#8F7F78', -4.45, 1.42, -3.19, { basic: true }); hedef('otoklav', -4.45, 0.9, -3.45, 0.95, 1.5, 0.75); buhar(1, -4.45, 1.6, -3.5, () => durum.otoklav.acik, 4, 0.9);
  K('hazirlik', METAL, 0.5, 0.04, 1.1, -4.6, 0.8, -1.7); for (const z of [-2.2, -1.2]) K('hazirlik', METAL, 0.45, 0.76, 0.04, -4.6, 0.04, z); [-2, -1.7, -1.4].forEach((z) => K('hazirlik', ACIK, 0.34, 0.12, 0.22, -4.6, 0.84, z)); kacak('hazirlik', -3.1, -2.2); lamba('hazirlik', [[-3.5, 2.2, -2.3]], { havuz: 3 }); hedef('isik-hazirlik', -3.5, 2.2, -2.3, 0.4, 0.4, 0.4);

  await nefes();
  /* ---------- 2. KAT: dermatolog, soğuk zincir, çatı terası ---------- */
  zemin('uzman', '#DDBB98', -2.2, 2, -4, -0.9); zemin('koridor2', '#E2CBB2', -2.2, 2, -0.9, 1.2); zemin('koridor2', '#E2CBB2', -5, -2.2, 0.12, 1.2); zemin('soguk', FAYANS, -5, -2.2, -4, -0.8); zemin('teras', '#DCC4AC', 2.1, 5, -4, 4); zemin('teras', '#DCC4AC', -5, 2.1, 1.3, 4);
  duvar('soguk', 'arka', -5, -2.2, -4); duvar('uzman', 'arka', -2.2, 2, -4, [[-0.9, 0.9, 0.85, 2.3, 'cam']]); duvar('soguk', 'sol', -4, -0.8, -5); duvar('koridor2', 'sol', -0.8, 1.2, -5); duvar('koridor2', 'on', -5, 2, 1.2, [[-1.6, 1.2, 0, 2.3, 'cam']]); duvar('uzman', 'sag', -4, -0.9, 2); duvar('koridor2', 'sag', -0.9, 1.2, 2, [[-0.4, 0.8, 0, 2.3, 'cam']]);
  bolme('soguk', 'x', -0.8, -5, -2.2, [[-3.1, -2.35]]); bolme('soguk', 'z', -2.2, -4, -0.8); bolme('uzman', 'x', -0.9, -2.2, 2, [[-1.5, -0.6]]);
  // Dermatolog odası
  K('uzman', '#E4C9C4', 2.6, 0.02, 1.7, 0.1, 0.045, -2.2); masa('uzman', 0.1, -2.5, 1.7, 0.75); K('uzman', KOYU, 0.5, 0.32, 0.04, 0.5, 0.86, -2.55); K('uzman', BEYAZ, 0.3, 0.02, 0.22, -0.3, 0.81, -2.4); gorevli('uzman', 0.05, -3.1, BEYAZ, 1); for (const x of [-0.4, 0.6]) { K('uzman', GUL, 0.5, 0.12, 0.5, x, 0.38, -1.6); K('uzman', GUL, 0.5, 0.45, 0.1, x, 0.45, -1.37); for (const s of [-0.18, 0.18]) K('uzman', SAMPANYA, 0.04, 0.36, 0.4, x + s, 0.03, -1.6); }
  K('uzman', AHSAP, 0.35, 1.7, 1.2, 1.75, 0.04, -3.3); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) K('uzman', [GUL, BEYAZ, SAMPANYA, KOYU][(r + i) % 4], 0.02, 0.32, 0.1, 1.565, 0.25 + r * 0.5, -3.75 + i * 0.17); for (const x of [-1.75, -1.3]) { K('uzman', SAMPANYA, 0.34, 0.44, 0.03, x, 1.55, -3.9); K('uzman', BEYAZ, 0.27, 0.37, 0.04, x, 1.585, -3.895); } bitki('uzman', -1.85, -3.5, 1); perde('uzman', 'arka', -0.9, 0.9, -4); klima('uzman', 1.35, 2.45, -3.8); lamba('uzman', [[0.1, 2.1, -1.9]], { yaricap: 0.17, havuz: 3.6 }); hedef('isik-uzman', 0.1, 2.1, -1.9, 0.4, 0.4, 0.4);
  // Serum ve soğuk zincir odası
  K('soguk', BEYAZ, 0.9, 2, 0.6, -4.35, 0.04, -3.65); const dolapIci = parca(2, new THREE.PlaneGeometry(0.76, 1.5), '#EAF4F6', -4.35, 1.12, -3.345, { basic: true }); for (let r = 0; r < 4; r++) { K('soguk', METAL, 0.74, 0.02, 0.05, -4.35, 0.5 + r * 0.36, -3.32); for (let i = 0; i < 7; i++) C('soguk', [GUL, SAMPANYA, ACIK, '#8D9FA8'][(r + i) % 4], 0.03, 0.15, -4.65 + i * 0.1, 0.52 + r * 0.36, -3.3); }
  const kapi = parca(2, mentese(0.82, 1.6, 0.04, 0.41), '#D8E9EC', -4.76, 1.12, -3.24, { saydam: 0.5 }), dolapLed = parca(2, kutuG(0.4, 0.09, 0.02), '#7FE0A0', -4.35, 1.97, -3.33, { basic: true }); hedef('dolap', -4.35, 1.05, -3.5, 0.9, 1.95, 0.6);
  K('soguk', BEYAZ, 1.35, 0.86, 0.5, -3.05, 0.04, -3.7); K('soguk', SAMPANYA, 1.4, 0.05, 0.55, -3.05, 0.9, -3.68); raf('soguk', -3.05, -3.84, 1.3, 7, [1.4, 1.8]); K('soguk', AHSAP, 0.5, 0.2, 0.3, -3.3, 0.95, -3.65); masa('soguk', -3.9, -1.7, 1, 0.6, 0.86, BEYAZ); [0, 1, 2, 3].forEach((i) => C('soguk', [GUL, SAMPANYA][i % 2], 0.035, 0.14, -4.2 + i * 0.16, 0.93, -1.7)); lamba('soguk', [[-3.6, 2.1, -2.3]], { havuz: 3 }); hedef('isik-soguk', -3.6, 2.1, -2.3, 0.4, 0.4, 0.4);
  K('koridor2', ACIK, 2.2, 0.02, 0.6, -0.8, 0.05, 0.6); lamba('koridor2', [[-0.8, 2.1, 0.4]], { yaricap: 0.13, havuz: 2.6 }); hedef('isik-koridor2', -0.8, 2.1, 0.4, 0.4, 0.4, 0.4); C('koridor2', BEYAZ, 0.12, 0.16, 1.7, 1.32, -0.9, 0.1); led(2, 1.7, 1.52, -0.88, 0.045);
  // Çatı terası: pergola üstünde güneş panelleri, batarya, oturma köşesi
  korkuluk('teras', -5.05, 5.05, 4, 4); korkuluk('teras', 5.05, 5.05, -4, 4); korkuluk('teras', 2.1, 5.05, -4, -4); korkuluk('teras', -5.05, -5.05, 1.3, 4);
  const panel = (oda, x, y, z, w, l, rx = 0.3) => { koy(oda, '#2F3F5C', new THREE.BoxGeometry(w, 0.06, l), x, y, z, { rx }); for (let s = 1; s < 4; s++) koy(oda, '#A9B4C6', new THREE.BoxGeometry(0.02, 0.065, l), x - w / 2 + (s * w) / 4, y + 0.003, z, { rx }); for (const s of [-0.24, 0, 0.24]) koy(oda, '#A9B4C6', new THREE.BoxGeometry(w, 0.065, 0.02).translate(0, 0, s * l), x, y + 0.003, z, { rx }); };
  for (const x of [2.75, 4.75]) for (const z of [-3.7, -1.3]) K('teras', SAMPANYA, 0.07, 2.2, 0.07, x, 0.04, z); panel('teras', 3.2, 2.35, -2.5, 1.0, 2.5, 0.12); panel('teras', 4.3, 2.35, -2.5, 1.0, 2.5, 0.12); K('teras', BEYAZ, 1.5, 0.36, 0.6, 3.8, 0.04, -3.4); K('teras', GUL, 1.4, 0.1, 0.56, 3.8, 0.4, -3.4);
  K('teras', BEYAZ, 1.7, 0.36, 0.6, 3.4, 0.04, 3.3); K('teras', ACIK, 1.6, 0.1, 0.56, 3.4, 0.4, 3.3); K('teras', '#F3E7DD', 0.55, 0.42, 2.4, 4.6, 0.04, 0.8); for (let i = 0; i < 6; i++) T('teras', ['#DDA9B2', '#8FA283', '#EBC6CB'][i % 3], 0.26, 4.6, 0.6, -0.15 + i * 0.4); masa('teras', 0, 2.8, 1.3, 0.8, 0.74, BEYAZ); for (const x of [-0.4, 0.4]) { sandalye('teras', x, 3.45, 1); sandalye('teras', x, 2.15, -1); } bitki('teras', 1.7, 3.5, 1.2); bitki('teras', -4.6, 3.5, 1.2);
  const ip = [[-4.6, 2.1, 3.9], [-2.6, 1.9, 3.9], [-0.4, 1.9, 3.9], [1.8, 1.95, 3.9], [4.8, 2.1, 3.7], [4.9, 1.95, 1.4]]; for (const [x, z] of [[-4.95, 3.9], [4.95, 3.9]]) C('teras', SAMPANYA, 0.03, 2.2, x, 0, z); lamba('teras', ip, { yaricap: 0.075, havuz: 2.6, kablo: false }); hedef('isik-teras', 1.8, 1.95, 3.9, 0.5, 0.4, 0.5);
  K('teras', BEYAZ, 0.28, 1.15, 0.8, 2.28, 0.25, -2.7); const pilG = parca(2, kutuG(0.02, 0.8, 0.09).translate(0, 0.4, 0), GUL, 2.43, 0.42, -2.7, { basic: true }); K('teras', KOYU, 0.012, 0.8, 0.09, 2.425, 0.42, -2.7);
  await nefes();
  // Çatı örtüsü ve güneş panelleri
  K('cati', BEYAZ, 7.6, 0.24, 5.7, -1.5, -0.25, -1.4); K('cati', GUL, 7.6, 0.07, 5.7, -1.5, -0.01, -1.4);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = -4.05 + i * 1.7, z = -2.7 + j * 2.4; koy('cati', '#2F3F5C', new THREE.BoxGeometry(1.55, 0.06, 1.9), x, 0.5, z, { rx: 0.3 }); for (let s = 1; s < 4; s++) koy('cati', '#A9B4C6', new THREE.BoxGeometry(0.02, 0.065, 1.9), x - 0.775 + s * 0.3875, 0.503, z, { rx: 0.3 }); for (const s of [-0.45, 0, 0.45]) koy('cati', '#A9B4C6', new THREE.BoxGeometry(1.55, 0.065, 0.02).translate(0, 0, s), x, 0.503, z, { rx: 0.3 }); K('cati', METAL, 0.05, 0.75, 0.05, x - 0.5, 0, z - 0.8); K('cati', METAL, 0.05, 0.75, 0.05, x + 0.5, 0, z - 0.8); }

  await nefes();
  /* ---------- Birleştir ---------- */
  const merdivenler = {}; // yakından bakılan WC ve banyoyu kapatmasın diye gizlenebilir
  let sira = 0;
  for (const [anahtar, geolar] of kovalar) {
    if (++sira % 6 === 0) await nefes();
    const [oda, yon, cam] = anahtar.split('|');
    const g = mergeGeometries(geolar.map((x) => (x.index ? x.toNonIndexed() : x)));
    const o = new THREE.Mesh(g, cam ? camMat : mat(oda));
    o.castShadow = o.receiveShadow = !cam;
    if (oda.startsWith('merdiven')) merdivenler[oda] = o;
    (yon ? dg(ODA_KATI[oda], yon) : katlar[ODA_KATI[oda]]).add(o);
  }
  await nefes();
  // Gökyüzündeki ay / güneş: markanın işareti
  const ayT = document.createElement('canvas'); ayT.width = ayT.height = 256; const ayDoku = new THREE.CanvasTexture(ayT); ayDoku.colorSpace = THREE.SRGBColorSpace;
  const gokAy = new THREE.Sprite(new THREE.SpriteMaterial({ map: ayDoku, transparent: true, depthWrite: false, toneMapped: false })); gokAy.position.set(...(tekerlek ? [0.5, 9.4, -20] : [-13, 9.6, -17])); gokAy.scale.setScalar(3.4); sahne.add(gokAy);
  function ayCiz() { const x = ayT.getContext('2d'), h = durum.bina.hava; x.clearRect(0, 0, 256, 256); x.fillStyle = h === 'gece' ? ACIK : GOK[h].ay; x.beginPath(); x.arc(128, 128, 122, 0, 7); x.fill(); if (h === 'gece') { x.fillStyle = LAMBA; x.beginPath(); x.arc(128, 128, 122, -Math.PI / 2, Math.PI / 2); x.ellipse(128, 128, 62, 122, 0, Math.PI / 2, -Math.PI / 2, false); x.fill(); } ayDoku.needsUpdate = true; }

  /* ---------- Kamera ve etkileşim ---------- */
  const kontrol = new OrbitControls(kamera, tuval);
  Object.assign(kontrol, { enablePan: false, enableZoom: tekerlek, enableDamping: !sakin.matches, dampingFactor: 0.08, minPolarAngle: 0.25, maxPolarAngle: 1.5, minDistance: 7, maxDistance: 46, rotateSpeed: 0.7 });
  tuval.style.touchAction = 'pan-y';
  let aktif = kat, odak = null, ucus = null, kirli = true, gosterim = true;
  const enBoy = () => Math.max(1, (kaydir && kap.clientWidth >= 1024 ? 1.2 : 1.28) / kamera.aspect);
  function bakis(k) { const o = odak && ODAK[odak], [h, az, el, d] = o ? [o.slice(0, 3), 24, 42, o[3]] : BAKIS[k], a = az * Math.PI / 180, e = el * Math.PI / 180, u = d * enBoy(), hedefN = new THREE.Vector3(...h); return { hedef: hedefN, yer: new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(u).add(hedefN) }; }
  function katSec(k, hemen = false, oda = null) {
    aktif = k; odak = oda; const b = bakis(k);
    if (hemen || sakin.matches) { kamera.position.copy(b.yer); kontrol.target.copy(b.hedef); ucus = null; }
    else ucus = { t: 0, y0: kamera.position.clone(), h0: kontrol.target.clone(), ...b };
    isaretler.forEach((s) => { s.visible = isaret && k !== 'tumu' && isaretKat(k, s.userData); });
    merdivenler.merdiven0.visible = oda !== 'wc'; merdivenler.merdiven1.visible = oda !== 'hazirlik';
    kirli = true; golge();
  }
  const isaretKat = (k, { id }) => ODALAR[CIHAZLAR[id].oda].kat === k;
  const secilir = (k) => k <= BAKIS[aktif][4];
  let golgeSay = 0; const golge = () => { golgeSay = 40; };
  const isin = new THREE.Raycaster(), fare = new THREE.Vector2();
  function bul(e) { const r = tuval.getBoundingClientRect(); fare.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); isin.setFromCamera(fare, kamera); const im = isin.intersectObjects(isaretler.filter((s) => s.visible))[0]; if (im) return im.object.userData.id; const v = isin.intersectObjects(hedefler.filter((h) => secilir(h.userData.k)))[0]; return v?.object.userData.id; }
  const ipucu = document.createElement('div'); ipucu.className = 'ipucu'; ipucu.hidden = true;
  let bas = null;
  tuval.addEventListener('pointerdown', (e) => { bas = [e.clientX, e.clientY]; ucus = null; });
  tuval.addEventListener('pointerup', (e) => { if (!bas || Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) > 6) return; const id = bul(e); if (id) { dokun(id); secildi?.(id); } });
  tuval.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || e.buttons) { ipucu.hidden = true; return; } const id = bul(e); tuval.classList.toggle('ustunde', !!id); ipucu.hidden = !id; if (id) { const x = CIHAZLAR[id], r = kap.getBoundingClientRect(); ipucu.textContent = `${c(ODALAR[x.oda].ad)}: ${c(x.ad)}`; ipucu.style.transform = `translate(${Math.min(e.clientX - r.left + 14, r.width - ipucu.offsetWidth - 8)}px, ${Math.max(8, e.clientY - r.top - 40)}px)`; } });
  tuval.addEventListener('pointerleave', () => { ipucu.hidden = true; });
  tuval.tabIndex = 0; tuval.setAttribute('role', 'img');
  const adla = () => tuval.setAttribute('aria-label', c({ tr: 'Luna Clinic binasının 3D kesiti. Ok tuşlarıyla döndür, artı ve eksiyle yakınlaştır.', en: '3D cutaway of the Luna Clinic building. Rotate with the arrow keys, zoom with plus and minus.' }));
  adla(); dilDegisince(adla);
  const kure = new THREE.Spherical(), v = new THREE.Vector3();
  function dondur(yatay, dikey, carpan = 1) { ucus = null; v.copy(kamera.position).sub(kontrol.target); kure.setFromVector3(v); kure.theta += yatay; kure.phi = Math.min(1.5, Math.max(0.25, kure.phi + dikey)); kure.radius = Math.min(46, Math.max(7, kure.radius * carpan)); kamera.position.copy(kontrol.target).add(v.setFromSpherical(kure)); kirli = true; }
  tuval.addEventListener('keydown', (e) => { const t = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1], '+': [0, 0, 0.88], '=': [0, 0, 0.88], '-': [0, 0, 1.14] }[e.key]; if (t) { e.preventDefault(); dondur(...t); } });
  kontrol.addEventListener('change', () => { kirli = true; });

  /* ---------- Durumu sahneye yansıt ---------- */
  const boyaP = {};
  /** Odanın hareketli parçaları: her birinin kendi malzemesi ve asıl rengi saklanır. */
  function boyanan(oda) {
    if (boyaP[oda]) return boyaP[oda]; const liste = [];
    for (const g of [...(ekip[oda] || []), ...(oda.startsWith('lazer') ? [sirtP[oda.slice(-1)]] : []), ...(oda === 'lounge' ? danisanlar : [])]) g.traverse((p) => { if (p.isMesh && p.material.color) { p.material = p.material.clone(); p.userData.oz = p.material.color.clone(); liste.push(p); } });
    return (boyaP[oda] = liste);
  }
  const klimaRenk = { isitma: '#FF9A7A', sogutma: '#8CC7E0', eco: '#8FD6A0' }, SONUK = '#A89890';
  /** Danışan ekranı: çağrılan numara, bekleyen sayısı ve tahmini süre. */
  function siraCiz() {
    const x = tvTuval.getContext('2d'), en = aktifDil() === 'en', s = durum.sira; x.fillStyle = '#FFF9F4'; x.fillRect(0, 0, 384, 208); x.fillStyle = '#8A4B5A'; x.fillRect(0, 0, 200, 208);
    x.fillStyle = '#FFF9F4'; x.textAlign = 'center'; x.font = '600 26px Figtree, sans-serif'; x.fillText(en ? 'Now' : 'Sıradaki', 100, 42); x.font = '400 128px Marcellus, serif'; x.fillText(s.no, 100, 162);
    x.fillStyle = '#2E2320'; x.font = '400 58px Marcellus, serif'; x.fillText(s.bekleyen, 292, 78); x.fillText(beklemeSuresi(), 292, 164); x.font = '500 23px Figtree, sans-serif'; x.fillText(en ? 'waiting' : 'bekleyen', 292, 106); x.fillText(en ? 'minutes' : 'dakika', 292, 192); tvDoku.needsUpdate = true;
  }
  /** Cilt analiz ekranı: tarama ya da örnek rapor. */
  function analizCiz(t = 0) {
    const x = anTuval.getContext('2d'), s = durum.analizcihaz, r = RAPORLAR[s.ornek]; x.fillStyle = '#FFF9F4'; x.fillRect(0, 0, 192, 120); x.fillStyle = '#EBC6CB'; x.beginPath(); x.ellipse(48, 60, 30, 40, 0, 0, 7); x.fill(); x.fillStyle = '#B57C87'; for (const [a, b] of [[38, 52], [58, 52]]) { x.beginPath(); x.arc(a, b, 3, 0, 7); x.fill(); } x.fillRect(40, 76, 16, 3);
    if (s.kalan > 0) { x.fillStyle = 'rgba(138,75,90,.55)'; x.fillRect(12, 20 + ((t * 45) % 80), 72, 4); }
    [[r.nem, '#8CC7E0'], [r.yagDeger, '#C9A97E'], [70, '#B57C87']].forEach(([v, c2], i) => { x.fillStyle = '#EFE0D8'; x.fillRect(98, 26 + i * 28, 80, 12); if (s.hazir) { x.fillStyle = c2; x.fillRect(98, 26 + i * 28, v * 0.8, 12); } }); anDoku.needsUpdate = true;
  }
  function yansit() {
    const d = durum; ayCiz();
    for (const o in klimaP) klimaP[o].material.color.set(d['klima-' + o].acik ? klimaRenk[d['klima-' + o].mod] : SONUK);
    suP.forEach(({ id, s }) => { s.visible = d[id].acik; });
    for (const o in kapakP) kapakP[o].led.material.color.set(d['klozet-' + o].geceisigi ? '#F2B9C2' : SONUK);
    for (const o in sifonP) sifonP[o].visible = d['klozet-' + o].sifon > 0;
    for (const o in sizinti) { sizinti[o].gol.visible = d['kacak-' + o].kacak; sizinti[o].led.material.color.set(d['kacak-' + o].kacak ? '#FF4A32' : d.bina.vana ? '#6FBF8B' : LAMBA); }
    if (d.sira.acik) siraCiz(); tvEkran.material.map = d.sira.acik ? tvDoku : null; tvEkran.material.color.set(d.sira.acik ? '#FFFFFF' : '#3A2A26'); tvEkran.material.needsUpdate = true; tvHale.material.opacity = d.sira.acik ? 0.25 : 0;
    danisanlar.forEach((k, i) => { k.visible = i < d.sira.bekleyen; });
    const an = d.analizcihaz.kalan > 0 || d.analizcihaz.hazir; if (an) analizCiz(); anEkran.material.map = an ? anDoku : null; anEkran.material.color.set(an ? '#FFFFFF' : '#3A2A26'); anEkran.material.needsUpdate = true; halka.material.color.set(d.analizcihaz.kalan > 0 ? '#FFFFFF' : d.analizcihaz.hazir ? '#8FD6A0' : '#E9D7CF');
    const lt = d.muayene.ton === 'beyaz' ? '#FFFFFF' : '#FFD9A8'; ledBas.material.color.set(d.muayene.acik ? lt : SONUK); ledHale.material.color.set(lt); ledHale.material.opacity = d.muayene.acik ? d.muayene.parlaklik / 125 : 0;
    for (const n of [1, 2]) { const a = d['lazer-' + n].acik; lazerP[n].ekran.material.color.set(a ? '#FF9CA8' : '#6B514A'); lazerP[n].hale.material.opacity = a ? 0.9 : 0; uyariP[n].l.material.color.set(a ? '#FF3B4E' : SONUK); uyariP[n].hale.material.opacity = a ? 0.9 : 0; }
    for (const o in ekip) { const s = d['isik-' + o]; ekip[o].forEach((g) => { g.visible = !(s.acik && s.ton === 'uvc'); }); }
    dolapLed.material.color.set(d.dolap.sicaklik > 8 ? '#FF4A32' : d.dolap.kapi ? '#FFB547' : '#7FD69A'); dolapIci.material.color.set(d.dolap.sicaklik > 8 ? '#FFD3C9' : '#EAF4F6'); havaLed.material.color.set(d.hava.co2 >= 1000 || d.hava.nem >= 60 ? '#FF7A4D' : '#7FD69A'); otoLed.material.color.set(d.otoklav.acik ? '#FF9A4D' : SONUK); kioskEkran.material.color.set(d.sira.bekleyen >= 6 ? SONUK : ACIK);
    jakuziSu.material.color.set(d.jakuzi.acik ? '#8FD0DA' : '#BFD9DC'); kopukler.forEach((k) => { k.visible = d.jakuzi.acik; });
    pilG.scale.y = d.bina.batarya / 100; ledler.forEach((l) => { l.material.color.set(d.bina.internet ? '#7FD69A' : '#FF7A4D'); });
    isaretler.forEach((im) => { im.material = isaretMat[+!!calisiyor(im.userData.id)]; });
    kirli = true;
  }
  dilDegisince(yansit);
  dinle((id, neden) => { yansit(); if (['bina', 'dolap', 'sira', 'kiosk', 'kapi', 'seans'].includes(id) || id.startsWith('perde')) { if (neden !== 'zaman') golge(); } });

  const hedefRenk = new THREE.Color(); let anSon = 0, isikK = GOK[durum.bina.hava].isik;
  const yaklas = (a, b, h) => (sakin.matches || Math.abs(b - a) < 0.002 ? b : a + (b - a) * h);
  function adim(dt, t) {
    const g = GOK[durum.bina.hava], h = 1 - Math.exp(-dt * 6); let surer = false;
    const L = (nes, alan, b, hz = h) => { const y = yaklas(nes[alan], b, hz); if (y !== nes[alan]) { nes[alan] = y; surer = true; } };
    const R = (r, b) => { hedefRenk.set(b); if (r.equals(hedefRenk)) return; if (sakin.matches || Math.abs(r.r - hedefRenk.r) + Math.abs(r.g - hedefRenk.g) + Math.abs(r.b - hedefRenk.b) < 0.004) r.copy(hedefRenk); else r.lerp(hedefRenk, h); surer = true; };
    R(sahne.background, g.gok); R(gunes.color, g.renk); R(camMat.color, g.cam); L(hemi, 'intensity', g.hemi); L(gunes, 'intensity', g.gunes);
    const yeniK = yaklas(isikK, g.isik, h); if (yeniK !== isikK) { isikK = yeniK; surer = true; }
    for (const oda in lambalar) {
      const m = mat(oda), sv = isikSeviye('isik-' + oda), l = lambalar[oda]; L(m.userData, 'simdi', sv, h * 1.2); const s = m.userData.simdi, k = isikK * Math.pow(s, 0.75);
      // Işık modu değişince taban ve ışık rengi yeni tona yumuşakça geçer
      const [t0, t1, amp] = TON[durum['isik-' + oda].ton], y = (m.userData.ton ??= [1, 1, 1, 1, 1, 1]); [...t0, ...t1].forEach((b, i) => { const v2 = yaklas(y[i], b, h); if (v2 !== y[i]) { y[i] = v2; surer = true; } });
      const etki = oda === 'bahce' ? 0.3 : oda === 'teras' || oda === 'avlu' ? 0.6 : 1, g0 = Math.min(1, s * 3); m.color.setRGB(...[0, 1, 2].map((i) => (1 + (y[i] - 1) * g0) * (1 + k * etki * y[i + 3])));
      // Koltuk sırtı ve görevliler de odanın ışığını alır
      if (surer || kirli || !m.userData.boyali) { m.userData.boyali = true; for (const p of boyanan(oda)) p.material.color.copy(p.userData.oz).multiply(m.color); }
      l.ampul.color.set('#A89890').lerp(hedefRenk.set(amp).multiplyScalar(1.8), g0); l.hale.color.set(amp); l.hv.color.set(amp); l.hale.opacity = Math.min(1, s * (0.35 + isikK * 0.25)); l.hv.opacity = s * isikK * 0.16;
    }
    for (const o in perdeP) { const p = perdeP[o]; L(p, 'simdi', durum['perde-' + o].aciklik / 100, h * 0.7); const sc = 1 - p.simdi * 0.8; p.kanat[0].scale.x = p.kanat[1].scale.x = sc; const m = mat(p.oda).color; p.m.color.set(TERRA).multiply(m); }
    for (const o in kapakP) L(kapakP[o].kapak.rotation, 'x', durum['klozet-' + o].kapak ? -1.45 : 0);
    L(kapi.rotation, 'y', durum.dolap.kapi ? -1.7 : 0); for (const n of [1, 2]) L(sirtP[n].rotation, 'z', -durum['koltuk-' + n].sirt * Math.PI / 180);
    L(camP.material, 'opacity', durum.cam.acik ? 0.88 : 0.16); for (const p of kapiP) L(p.position, 'z', 2.2 + p.userData.s * (kapiAcik() ? 1 : 0.36));
    L(kabin.position, 'y', 0.35 + durum.asansor.kat * KAT_BOY, h * 0.35); kabin.visible = kabin.position.y < 0.35 + (Math.min(2, BAKIS[aktif][4]) + 0.5) * KAT_BOY;
    // Üst katlar, alt kat seçilince yukarı kalkıp kaybolur
    katlar.forEach((k, i) => { const gor = i <= BAKIS[aktif][4]; L(k.position, 'y', k.userData.taban + (gor ? 0 : 7), h * 1.3); k.visible = gor || k.position.y < k.userData.taban + 5; if (!gor && sakin.matches) k.visible = false; });
    if (ucus) { ucus.t = Math.min(1, ucus.t + dt / 1.1); const e = ucus.t < 0.5 ? 4 * ucus.t ** 3 : 1 - (-2 * ucus.t + 2) ** 3 / 2; kamera.position.lerpVectors(ucus.y0, ucus.yer, e); kontrol.target.lerpVectors(ucus.h0, ucus.hedef, e); if (ucus.t === 1) ucus = null; surer = true; }
    // Sürekli hareketler
    if (!sakin.matches) {
      if (suP.some((x) => x.s.visible)) { suDoku.offset.y += dt * 2.6; surer = true; }
      if (durum.analizcihaz.kalan > 0) { if (t - anSon > 0.08) { analizCiz(t); anSon = t; } surer = true; }
      for (const n of [1, 2]) if (durum['lazer-' + n].acik) { const p = 0.6 + 0.35 * Math.sin(t * 3); uyariP[n].hale.material.opacity = p; lazerP[n].hale.material.opacity = p; surer = true; }
      if (durum.jakuzi.acik) { kopukler.forEach((k) => { k.position.y = 0.705 + Math.abs(Math.sin(t * 2.2 + k.userData.faz)) * 0.05; }); surer = true; }
      if (wcFan()) { wcPervane.rotation.z -= dt * 9; surer = true; }
      if (fanAcik()) { pervane.rotation.z -= dt * 9; surer = true; }
      for (const b of buharP) { const ac = b.kosul(); b.s.visible = ac; if (ac) { const f = (t * 0.45 + b.faz) % 1; b.s.position.y = b.y + f * b.boy; b.s.position.x = b.x + Math.sin(f * 6 + b.faz * 9) * 0.08; b.s.scale.setScalar(0.35 + f * 0.7); b.s.material.opacity = Math.sin(f * Math.PI) * 0.5; surer = true; } }
      for (const o in sizinti) if (sizinti[o].gol.visible) { sizinti[o].gol.scale.setScalar(0.85 + 0.2 * Math.sin(t * 5)); surer = true; }
    } else { buharP.forEach((b) => { b.s.visible = b.kosul(); b.s.material.opacity = 0.3; b.s.scale.setScalar(0.6); }); }
    return surer;
  }
  const bakisY = new THREE.Vector3();
  function duvarGizle() { bakisY.copy(kamera.position).sub(kontrol.target).normalize(); for (const { grup, yon } of duvarlar) grup.visible = yon[0] * bakisY.x + yon[1] * bakisY.z < 0.12; }

  function boyutla() {
    const w = kap.clientWidth, h = kap.clientHeight; if (!w || !h) return;
    cizer.setPixelRatio(oran); cizer.setSize(w, h, false); kamera.aspect = w / h;
    if (kaydir && w >= 1024) kamera.setViewOffset(w, h, -w * kaydir, 0, w, h); else kamera.clearViewOffset();
    kamera.updateProjectionMatrix(); if (!ucus) katSec(aktif, true, odak); kirli = true;
  }
  new ResizeObserver(boyutla).observe(kap);
  new IntersectionObserver(([e]) => { gosterim = e.isIntersecting; }).observe(kap);

  /* ---------- Çizim döngüsü: iş yoksa çizmez, yavaş cihazda çözünürlüğü düşürür ---------- */
  let son = performance.now(), yavas = 0, sayac = 0;
  function dongu(simdi) {
    requestAnimationFrame(dongu);
    if (!gosterim || document.hidden) { son = simdi; return; }
    const ham = (simdi - son) / 1000, dt = Math.min(0.05, ham); son = simdi;
    const surer = adim(dt, simdi / 1000); kontrol.update();
    if (!surer && !kirli && !golgeSay) { sayac = yavas = 0; return; }
    kirli = false; duvarGizle();
    if (golgeSay && --golgeSay % 8 === 0) cizer.shadowMap.needsUpdate = true;
    cizer.render(sahne, kamera);
    if (surer) { sayac++; if (ham > 0.045) yavas++; if (sayac === 40) { if (yavas > 22 && oran > 0.8) { oran = Math.max(0.8, oran * 0.75); cizer.shadowMap.enabled = false; cizer.setPixelRatio(oran); cizer.setSize(kap.clientWidth, kap.clientHeight, false); } sayac = yavas = 0; } }
  }
  kap.append(tuval, ipucu);
  boyutla(); yansit(); katSec(kat, true);
  // İlk çizim en ağır iştir: renk programları önceden derlenir, parçalar ekran kartına azar azar gönderilir.
  await nefes();
  await cizer.compileAsync(sahne, kamera);
  const parcalar = []; sahne.traverse((o) => { if ((o.isMesh || o.isSprite) && o.material.visible) { parcalar.push(o); o.layers.set(1); } });
  cizer.setViewport(0, 0, 8, 8); // hazırlık çizimi görünmez, küçük alanda ucuza yapılır
  for (let i = 0; i < parcalar.length; i += 20) { const grup = parcalar.slice(i, i + 20); grup.forEach((o) => o.layers.set(0)); cizer.render(sahne, kamera); grup.forEach((o) => o.layers.set(1)); await nefes(); }
  parcalar.forEach((o) => o.layers.set(0)); boyutla(); kirli = true; son = performance.now();
  requestAnimationFrame((t) => { dongu(t); requestAnimationFrame(() => kap.classList.add('hazir')); });
  return { katSec, odaSec: (oda, hemen) => katSec(ODALAR[oda].kat, hemen, oda), dondur, yakinlas: (c2) => dondur(0, 0, c2), bilgi: () => ({ cizim: cizer.info.render.calls, ucgen: cizer.info.render.triangles, oran }) };
}
