(() => {
  const $ = (s, k = document) => k.querySelector(s), $$ = (s, k = document) => [...k.querySelectorAll(s)]
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')
  const ik = n => `<svg class="i" aria-hidden="true"><use href="#${n}"/></svg>`
  const app = $('#app'), Z = '\u200D'
  const karistir = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]] } return a }
  const yildizlar = n => `<span class="yl" role="img" aria-label="${n} yıldız">${[1, 2, 3].map(i => `<svg class="${i > n ? 'bos' : ''}"><use href="#yildiz"/></svg>`).join('')}</span>`

  // ---------- kayıtlı durum: yalnızca bu telefonda ----------
  const RENK = ['#c93a25', '#0d7c77', '#7a4bb5', '#a35a00', '#1558c9']
  const ANAHTAR = 'kurana-yolculuk-1'
  let D
  // Telefon paketinde kayıt Android'in kalıcı deposundadır: file:// ile açılan sayfanın localStorage'ı kaybolabiliyor.
  // Android deposu boşsa (1.1 ve öncesi) eski kayıt localStorage'dan alınıp oraya taşınır.
  const kopru = window.Android && Android.oku ? Android : null
  for (const oku of [() => kopru && kopru.oku(), () => localStorage.getItem(ANAHTAR)]) if (!D) try { D = JSON.parse(oku()) } catch (_) { }
  const olcek = window.Android && Android.yaziOlcegi ? Android.yaziOlcegi() : 1 // telefonun kendi yazı boyu ayarı
  const yeniKisi = (ad, i) => ({ id: 'k' + Date.now(), ad, renk: RENK[i % RENK.length], boy: 1 + (olcek > 1.12), anlat: false, bitti: {}, hafiza: {} })
  if (!D || !Array.isArray(D.kisiler)) D = { aktif: null, kisiler: [], sure: { tekrar: 1, hiz: 1, ara: false, renk: true, meal: false } }
  // Eski sürümden geçiş: hazır gelen aile adları genelleşir, hiç kullanılmamış olanlar kalkar, ilerleme korunur
  D.kisiler = D.kisiler.filter(k => !({ a: 'Ben', b: 'Annem', c: 'Çocuğum' }[k.id] === k.ad && !Object.keys(k.bitti).length && k.id !== D.aktif))
  D.kisiler.forEach((k, i) => {
    if ({ a: 'Ben', b: 'Annem', c: 'Çocuğum' }[k.id] === k.ad) k.ad = 'Öğrenci ' + (i + 1)
    if (k.boy === undefined) { k.boy = Math.min(3, (k.buyuk ? 2 : 1) + (olcek > 1.12)); delete k.buyuk } // 1.3'e kadar yalnız "büyük yazı" vardı
    if (k.anlat === undefined) { k.anlat = !!k.cocuk; delete k.cocuk }
  })
  D.sure = { tekrar: 1, hiz: 1, ara: false, renk: true, okunus: true, meal: false, ...D.sure }
  const EZBER = { tur: 'tekrar', tekrar: 10, dakika: 30, her: 1, bosluk: 0, hiz: 1, besmele: true }
  D.ezber = { ...EZBER, aralik: {}, ...D.ezber }
  const kaydet = () => { const m = JSON.stringify(D); if (kopru) kopru.yaz(m); try { localStorage.setItem(ANAHTAR, m) } catch (_) { } }
  if (kopru && D.kisiler.length) kaydet()
  const kisi = () => D.kisiler.find(k => k.id === D.aktif)
  const bitir = (id, y) => { const k = kisi(); if ((k.bitti[id] || 0) < y) k.bitti[id] = y; kaydet() }
  const yuz = k => `<span class="yuz" style="background:${esc(k.renk)}">${esc((k.ad.trim()[0] || '?').toLocaleUpperCase('tr'))}</span>`

  let zil
  function bildir(m) { const b = $('#bildirim'); b.textContent = m; b.hidden = false; clearTimeout(zil); zil = setTimeout(() => b.hidden = true, 4500) }
  addEventListener('ses-yok', e => bildir(e.detail === 'NotAllowedError' ? 'Dinlemek için ses düğmesine bir kez dokunun.' : 'Bu sesi dinlemek için internet bağlantısı gerekiyor.'))

  // ---------- ortak parçalar ----------
  const git = h => { location.hash = h }
  const ust = (ad, geri, gor) => `<header class="ust dar"><div class="ic"><a class="yv" href="${geri}" aria-label="Geri">${ik('geri')}</a><h1>${esc(ad)}</h1>${gor ? '<button class="yv aa" id="gor" aria-label="Görünüm ayarları">Aa</button>' : ''}</div></header>`
  const alt = a => `<nav class="alt">${[['', 'اقرأ', 'Dersler'], ['sureler', 'سورة', 'Sureler'], ['namaz', 'صلوٰة', 'Namaz'], ['tecvid', 'مدّ', 'Tecvid'], ['harfler', 'ابت', 'Harfler']].map(([h, i, t]) => `<a href="#/${h}" class="${a === h ? 'on' : ''}"${a === h ? ' aria-current="page"' : ''}><span class="ar" aria-hidden="true">${i}</span>${t}</a>`).join('')}</nav>`
  // − değer + : küçük ekranda da rahat dokunulan ayar satırı. secenekler: [[değer, yazı], ...]
  const adimla = (ad, etiket, secenekler, deger) => { const i = Math.max(0, secenekler.findIndex(x => x[0] === deger)); return `<div class="adimla">${etiket ? `<span>${etiket}</span>` : ''}<div role="group" aria-label="${etiket || ad}"><button data-adim="${ad}" data-y="-1" aria-label="Azalt"${i ? '' : ' disabled'}>−</button><b>${secenekler[i][1]}</b><button data-adim="${ad}" data-y="1" aria-label="Artır"${i < secenekler.length - 1 ? '' : ' disabled'}>+</button></div></div>` }
  const adimBagla = (kap, liste, degis) => $$('[data-adim]', kap).forEach(b => b.onclick = () => { const ad = b.dataset.adim, l = liste(ad), i = Math.max(0, l.secenekler.findIndex(x => x[0] === l.deger)); degis(ad, l.secenekler[i + +b.dataset.y][0]); const y = $(`[data-adim="${ad}"][data-y="${b.dataset.y}"]`, kap); if (y && !y.disabled) y.focus({ preventScroll: true }) })
  const tik = (ad, acik, baslik, alt = '') => `<label class="tik"><input type="checkbox" data-tik="${ad}"${acik ? ' checked' : ''}><span>${baslik}${alt ? `<small>${alt}</small>` : ''}</span></label>`
  const BOY = [[0, 'Küçük'], [1, 'Normal'], [2, 'Büyük'], [3, 'Çok büyük']]
  const GOR = { okunus: ['Türkçe okunuş', 'Ayetin altında Türkçe harflerle yazılır'], meal: ['Meal', 'Türkçe anlamı'], renk: ['Tecvid renkleri', ''], ara: ['Ben de okuyayım', 'Her ayetten sonra okuman için bekler'], yavas: ['Yavaş', 'Kayıt daha ağır çalınır'] }
  // Görünüm penceresi: yazı boyu ve o ekranda işe yarayan seçenekler
  function gorunum(adlar, yenile) {
    const A = D.sure, ac = () => {
      tabaka(`<h2>Görünüm</h2>${adimla('boy', 'Yazı boyu', BOY, kisi().boy)}${adlar.map(a => tik(a, a === 'yavas' ? A.hiz < 1 : A[a], ...GOR[a])).join('')}${adlar.includes('renk') ? `<div class="lej">${Object.entries(RENKLER).map(([c, t]) => `<span style="color:var(--${c})">${t}</span>`).join('')}</div>` : ''}`, 'Tamam')
      adimBagla($('#tabaka'), () => ({ secenekler: BOY, deger: kisi().boy }), (_, d) => { kisi().boy = d; kaydet(); boyut(); yenile(); ac() })
      $$('[data-tik]').forEach(t => t.onchange = () => { const a = t.dataset.tik; if (a === 'yavas') A.hiz = t.checked ? .8 : 1; else A[a] = t.checked; kaydet(); yenile() })
    }
    ac()
  }
  const okunusSat = a => `<p class="oku">${Okunus.ayet(a)}</p>`
  // Alttaki sabit bölüm içeriği örtmesin diye sayfaya onun boyu kadar yer bırakılır
  let yerGoz
  function yerAc() { if (yerGoz) yerGoz.disconnect(); const o = $('.oynat, .alt'), m = $('main'); if (!o || !m) return; const y = () => m.style.paddingBottom = o.offsetHeight + 16 + 'px'; y(); if (window.ResizeObserver) (yerGoz = new ResizeObserver(y)).observe(o) }
  const anlatKutu = m => `<div class="anlat"><button class="yv" data-anlat="${esc(m)}" aria-label="Anlatımı dinle">${ik('ses')}</button><p>${esc(m)}</p></div>`
  document.addEventListener('click', e => { const b = e.target.closest('[data-anlat]'); if (b) Ses.anlat(b.dataset.anlat) })
  const otoAnlat = m => { if (kisi().anlat) Ses.anlat(m) }
  // Kelimede aranan işareti taşıyan harfleri boyar
  const VURGU = {
    cezm: /.\u06E1/g, sedde: /.[\u064B-\u0650]?\u0651[\u064B-\u0650]?/g, tenvin: /.[\u064B-\u064D\u08F0-\u08F2]/g,
    uzatma: /(?<=\u064E)ا|(?<=\u064F)و(?![\u064B-\u0652\u06E1])|(?<=\u0650)ي(?![\u064B-\u0652\u06E1])/g,
  }
  const boya = (w, tur) => VURGU[tur] ? w.replace(VURGU[tur], m => `<span class="vur">${m}</span>`) : w
  const boyaBas = ([h, w, , yer = 0]) => w.slice(0, yer) + `<span class="vur">${w.slice(yer, yer + h.length)}</span>` + w.slice(yer + h.length)
  async function calIsaretle(dugme, anahtar) { $$('.cal').forEach(x => x.classList.remove('cal')); dugme.classList.add('cal'); await Ses.cal(anahtar); dugme.classList.remove('cal') }

  // Kendini dinle: kaydet -> doğrusu -> senin sesin
  function kayitDugmesi(d, dogrusu) {
    if (!Ses.kayit.var()) { d.hidden = true; return }
    d.onclick = async () => {
      if (Ses.kayit.suruyor()) {
        d.classList.remove('rec'); const u = await Ses.kayit.bitir(); d.lastChild.textContent = ' Kendini dinle'
        bildir('Önce doğrusu, sonra senin sesin'); if (await dogrusu() !== false) await Ses.calUrl(u)
        URL.revokeObjectURL(u); return
      }
      try { await Ses.kayit.basla(); d.classList.add('rec'); d.lastChild.textContent = ' Bitirmek için dokun' }
      catch (_) { bildir('Mikrofon izni verilmedi. Telefon ayarlarından izin verebilirsiniz.') }
    }
  }

  // ---------- kişi seçimi ----------
  function kisiler() {
    const ilk = !D.kisiler.length
    app.innerHTML = `<header class="ust ana"><div class="ic"><div><h1>Kur'an'a Yolculuk</h1><p>Sıfırdan, dinleyerek</p></div></div>${lale}</header>
    <main class="kap">${ilk ? '' : `<h2>Kim çalışacak?</h2><div class="liste">${D.kisiler.map(k => `<button class="satir" data-k="${esc(k.id)}">${yuz(k)}<span class="bas">${esc(k.ad)}</span>${ik('ileri')}</button>`).join('')}</div>`}
    <form id="yeni"${ilk ? '' : ' style="margin-top:34px"'}><h2>${ilk ? 'Hoş geldin' : 'Yeni kişi ekle'}</h2>
      <label class="alan">Adın<input type="text" id="yad" maxlength="20" autocomplete="off" placeholder="İstersen boş bırak"></label>
      <label class="tik"><input type="checkbox" id="ybuyuk"><span>Büyük yazı<small>Yazılar ve ayetler daha iri görünür</small></span></label>
      <label class="tik"><input type="checkbox" id="yanlat"><span>Sesli anlatım<small>Açıklamalar kendiliğinden okunur; okuma bilmeyenler için</small></span></label>
      <p style="margin-top:18px"><button class="dgm${ilk ? '' : ' ikinci'}">${ilk ? 'Başla' : 'Ekle'}</button></p></form></main>`
    $$('[data-k]').forEach(b => b.onclick = () => { D.aktif = b.dataset.k; kaydet(); git('/'); ciz() })
    $('#yeni').onsubmit = e => {
      e.preventDefault(); const k = yeniKisi($('#yad').value.trim() || 'Öğrenci ' + (D.kisiler.length + 1), D.kisiler.length)
      if ($('#ybuyuk').checked) k.boy = Math.max(2, k.boy); k.anlat = $('#yanlat').checked; D.kisiler.push(k); D.aktif = k.id; kaydet(); git('/'); ciz()
    }
  }
  const lale = `<div class="laleler" aria-hidden="true"><svg><use href="#lale"/></svg><svg><use href="#lale"/></svg><svg><use href="#lale"/></svg></div>`

  function ayar() {
    const k = kisi()
    app.innerHTML = ust('Ayarlar', '#/') + `<main class="kap"><label class="alan">Ad<input type="text" id="ad" maxlength="20" value="${esc(k.ad)}"></label>
    <div class="alan">Renk<div class="renkler" style="margin-top:8px">${RENK.map((r, i) => `<button style="background:${r}" data-r="${r}" aria-label="Renk ${i + 1}" aria-pressed="${r === k.renk}"></button>`).join('')}</div></div>
    <div id="boyk">${adimla('boy', 'Yazı boyu', BOY, k.boy)}</div>
    <label class="tik"><input type="checkbox" id="anlat"${k.anlat ? ' checked' : ''}><span>Sesli anlatım<small>Açıklamalar kendiliğinden okunur; okuma bilmeyenler için</small></span></label>
    <p style="margin-top:22px"><a class="dgm" href="#/">Tamam</a></p>
    <p style="margin-top:34px"><button class="dgm ikinci" id="sifir">İlerlemeyi sıfırla</button>${D.kisiler.length > 1 ? ' <button class="dgm ikinci" id="sil">Bu kişiyi sil</button>' : ''}</p>
    <h2 style="margin-top:34px">Tekrar nasıl çalışır?</h2>
    <p class="not">Öğrendiğin her harf, kelime ve sure 1, 3, 7, 14, 30, 60 ve 120 gün aralıklarla yeniden sorulur. Bildikçe ara uzar, unutunca ertesi gün geri gelir. Kendini sınamak ve tekrarı günlere yaymak, öğrenme araştırmalarında en çok işe yarayan iki yöntemdir (Dunlosky ve ark., 2013; Cepeda ve ark., 2008).</p>
    <h2 style="margin-top:34px">Sesler nereden geliyor?</h2>
    <p class="not">Sureler: Mahmud Halil el-Husarî, öğretici (muallim) okuyuşu, everyayah.com. Kelimeler: Quran.com kelime kelime okuma. Harf adları: arabic-alphabet-audio kayıtları (MIT lisansı). Namaz duaları: metin Diyanet Namaz Portalı; “Diyanet’ten dinle” düğmesi oradaki kaydı açar. Türkçe anlatımı telefonun kendi sesi okur; Arapça hiçbir zaman bilgisayar sesiyle okutulmaz.</p>
    <p class="not">Metin ve yazı tipi: Kral Fehd Mushaf Basım Kurumu (Hafs), @quran.ws/text. Tecvid işaretleri: @quran.ws/tajweed. Meal: quran-cloud paketi. Türkçe okunuş, harekelerden kurallarla çıkarılır; yol göstermek içindir, doğrusu dinleyerek öğrenilir.</p>
    <p class="not">Uygulamada reklam, üyelik ve takip yoktur. İlerlemen yalnızca bu telefonda durur.</p></main>`
    $('#ad').oninput = e => { k.ad = e.target.value; kaydet() }
    $$('[data-r]').forEach(b => b.onclick = () => { k.renk = b.dataset.r; kaydet(); $$('[data-r]').forEach(x => x.setAttribute('aria-pressed', x === b)) })
    const boyBagla = () => adimBagla($('#boyk'), () => ({ secenekler: BOY, deger: k.boy }), (_, d) => { k.boy = d; kaydet(); boyut(); $('#boyk').innerHTML = adimla('boy', 'Yazı boyu', BOY, d); boyBagla() }); boyBagla()
    $('#anlat').onchange = e => { k.anlat = e.target.checked; kaydet() }
    const iki = (d, soru, is) => { if (d) d.onclick = () => { if (d.dataset.e) return is(); d.dataset.e = 1; d.textContent = soru } }
    iki($('#sifir'), 'Emin misin? Tekrar dokun', () => { k.bitti = {}; k.hafiza = {}; kaydet(); bildir('İlerleme sıfırlandı'); ayar() })
    iki($('#sil'), 'Silinsin mi? Tekrar dokun', () => { D.kisiler = D.kisiler.filter(x => x !== k); D.aktif = null; kaydet(); git('/'); ciz() })
  }
  // Tekrar özelliğinden önce bitirilmiş dersler de tekrara girer
  D.kisiler.filter(k => !k.hafiza).forEach(k => {
    k.hafiza = {}; const g = Hafiza.gun(), ekle = o => k.hafiza[o] = [0, g]
    for (const d of UNITELER.flatMap(u => u.dersler)) if (k.bitti[d.id]) { if (d.tur === 'harf') HARFLER.slice(d.bas, d.son).forEach(h => ekle('h:' + h.h)); if (d.liste) VERI.kelimeler[d.liste].slice(0, 6).forEach(w => ekle('k:' + w[1])) }
    VERI.sureler.forEach(s => { if (k.bitti['s' + s.id]) ekle('s:' + s.id) }); kaydet()
  })
  // Lamelif 1.3'te eklendi: harf derslerini önceden bitirmiş olanlara tekrarda sorulur
  D.kisiler.forEach(k => { if (k.bitti.h6 && !k.hafiza['h:لا']) { k.hafiza['h:لا'] = [0, Hafiza.gun()]; kaydet() } })
  const boyut = () => { const b = kisi() ? kisi().boy : 1 + (olcek > 1.12); document.body.dataset.boy = b; document.body.classList.toggle('buyuk', b > 1) }

  // ---------- ana sayfa ----------
  const DERS = UNITELER.flatMap(u => u.dersler)
  const dersAd = d => d.ad || HARFLER.slice(d.bas, d.son).map(h => h.ad).join(', ')
  const dersAr = d => d.tur === 'harf' ? HARFLER.slice(d.bas, d.son).map(h => h.h).join(' ') : d.isaret || { benzer: 'س ص ث', sekil: 'ع ـعـ ـع', hsinav: 'بَ بِ بُ', kelime: d.liste && VERI.kelimeler[d.liste][d.id === 'oku' ? 6 : 1][0] }[d.tur]
  function ana() {
    const k = kisi(), sirada = DERS.find(d => !k.bitti[d.id]), n = DERS.filter(d => k.bitti[d.id]).length, o = Hafiza.ozet(k.hafiza), q = Math.min(o.bugun, Hafiza.OTURUM)
    app.innerHTML = `<header class="ust ana"><div class="ic"><div class="tepe"><a class="kisi" href="#/kisiler" aria-label="Kişi değiştir">${yuz(k)}<span>${esc(k.ad)}</span></a><a class="yv aa" href="#/ayar" aria-label="Ayarlar ve kaynaklar">Ayar</a></div>
      <div class="baslik"><h1>${q ? 'Önce tekrar' : n ? 'Kaldığın yerden devam' : 'Haydi başlayalım'}</h1><p>${q ? `Bugün ${q} soru var. Unutmadan pekiştir.` : `${DERS.length} dersten ${n} tanesi bitti`}</p></div>
      <div class="ikili">${q ? `<a class="dgm" href="#/tekrar">${ik('cal')}Tekrara başla</a>` : ''}<a class="dgm${q ? ' acik' : ''}" href="#/${sirada ? 'ders/' + sirada.id : 'sureler'}">${q ? '' : ik('cal')}${sirada ? 'Derse gir' : 'Surelere geç'}</a></div></div>${lale}</header>
    <main class="kap" style="padding-top:0">${hafizaKutu(o)}${UNITELER.map(u => `<section class="unite"><h2>${u.ad}</h2><p>${u.alt}</p><div class="dersler">${u.dersler.map(d => {
      const y = k.bitti[d.id]; return `<a class="ders${y ? ' bitti' : ''}${d === sirada ? ' sirada' : ''}" href="#/ders/${d.id}"><span class="ar" lang="ar">${dersAr(d)}</span><b>${dersAd(d)}</b>${y ? yildizlar(y) : ''}</a>`
    }).join('')}</div></section>`).join('')}</main>` + alt('')
  }

  function hafizaKutu(o) {
    if (!o.toplam) return ''
    const p = [['kalici', 'kalıcı'], ['pekisen', 'pekişiyor'], ['yeni', 'yeni']]
    return `<section class="unite hafiza"><h2>Hafızan</h2><div class="hcubuk" aria-hidden="true">${p.map(([c]) => o[c] ? `<i class="${c}" style="flex:${o[c]}"></i>` : '').join('')}</div>
      <div class="hsayi">${p.map(([c, t]) => `<span class="${c}"><b>${o[c]}</b> ${t}</span>`).join('')}</div>${o.bugun ? '' : `<p>Bugünün tekrarı tamam. Sıradaki tekrar ${o.sonraki === 1 ? 'yarın' : o.sonraki + ' gün sonra'}.</p>`}</section>`
  }

  // ---------- sınav ----------
  // soru: {oge, soru, ses?, gor?, secenek:[{html,dogru}], kel?, sonra?} ya da kendi kendine: {oge, soru, gor, soyle:1, ses}
  // İlk seferde bilinemeyen soru, bilinene kadar oturumun sonunda yeniden gelir.
  function sinav(sorular, bitince) {
    let i = 0, hata = 0; const kap = $('main'), asil = sorular.length, islendi = new Map(); sorular = [...sorular]
    const sonuc = (s, bildi) => {
      // Bir öğe oturumda bir kez işlenir; aynı öğe sonra yanlış yapılırsa yanlış sayılır
      if (s.oge && !s.yine) { const once = islendi.get(s.oge); if (once === undefined || (once && !bildi)) { Hafiza.isle(kisi().hafiza, s.oge, bildi); islendi.set(s.oge, bildi); kaydet() } }
      if (!bildi) { if (!s.yine) hata++; if (!s.tek) sorular.push({ ...s, yine: 1, secenek: s.secenek && karistir(s.secenek) }) }
    }
    const ileri = () => { if (++i < sorular.length) return sor(); Ses.dur(); bitince(kap, hata, asil) }
    const cubuk = () => `<div class="cubuk"><i style="width:${i / sorular.length * 100}%"></i></div>`
    function sor() {
      const s = sorular[i]; scrollTo(0, 0); if (s.soyle) return soyle(s)
      let kilit = false, ilk = true
      kap.innerHTML = `${cubuk()}<div class="soru">${s.yine ? '<p class="not">Bir daha deneyelim</p>' : ''}<h2>${s.soru}</h2>${s.gor || ''}${s.ses ? `<button class="dgm" id="dinle">${ik('ses')}Dinle</button>` : ''}</div>
        <div class="dortlu">${s.secenek.map((c, j) => `<button class="sec${s.kel ? ' kel' : ''}" data-j="${j}">${c.html}</button>`).join('')}</div>`
      const dinle = () => Ses.cal(s.ses)
      if (s.ses) { $('#dinle').onclick = dinle; dinle() } else Ses.dur()
      $$('.sec', kap).forEach(b => b.onclick = async () => {
        if (kilit) return; const c = s.secenek[b.dataset.j]
        if (!c.dogru) { b.classList.add('yanlis'); b.disabled = true; if (ilk) { ilk = false; sonuc(s, false) } Ses.tin(false); if (s.ses) setTimeout(() => !kilit && b.isConnected && dinle(), 350); return }
        kilit = true; b.classList.add('dogru'); Ses.tin(true); if (ilk) sonuc(s, true)
        await new Promise(r => setTimeout(r, 420)); if (!b.isConnected) return
        await Promise.race([Ses.cal(s.sonra || s.ses), new Promise(r => setTimeout(r, 4000))]); if (b.isConnected) ileri()
      })
    }
    // Önce hatırla ve sesli söyle, sonra dinleyip kendini değerlendir
    function soyle(s) {
      Ses.dur(); otoAnlat(s.soru)
      kap.innerHTML = `${cubuk()}<div class="soru">${s.yine ? '<p class="not">Bir daha deneyelim</p>' : ''}<h2>${s.soru}</h2>${s.gor}<div id="ac"><button class="dgm" id="kontrol">${ik('ses')}Söyledim, kontrol et</button></div></div>`
      $('#kontrol').onclick = () => {
        $('#ac').innerHTML = `<p><button class="dgm ikinci" id="dinle">${ik('ses')}Tekrar dinle</button></p>${s.cevap || ''}<div class="sabit cevapla"><h3>Doğru söyledin mi?</h3><div class="sirali"><button class="dgm ikinci" id="hayir">Çalışmam gerek</button><button class="dgm" id="evet">Evet, bildim</button></div></div>`
        const dinle = s.dinle || (() => Ses.cal(s.ses)); $('#dinle').onclick = dinle; dinle()
        $('#evet').onclick = () => { sonuc(s, true); ileri() }; $('#hayir').onclick = () => { sonuc(s, false); ileri() }
      }
    }
    sor()
  }
  const sonEkran = (kap, y, baslik, m, dugmeler) => { kap.innerHTML = `<div class="son"><svg class="lale" aria-hidden="true"><use href="#lale"/></svg>${y ? yildizlar(y) : ''}<h2>${baslik}</h2>${m}<div class="sirali">${dugmeler}</div></div>`; scrollTo(0, 0) }
  function dersSinavi(ders, sorular, basla) {
    sinav(sorular, (kap, hata, n) => {
      const y = hata <= 1 ? 3 : hata <= n / 2 ? 2 : 1, s = DERS[DERS.indexOf(ders) + 1]; bitir(ders.id, y)
      sonEkran(kap, y, y === 3 ? 'Maşallah!' : 'Aferin!', `<p>${hata ? `${n} sorudan ${n - hata} tanesini ilk seferde bildin.` : 'Hepsini ilk seferde bildin.'}</p><p>Unutmaman için bunları yarın yeniden soracağım.</p>`,
        `${s ? `<a class="dgm" href="#/ders/${s.id}">Sonraki ders</a>` : '<a class="dgm" href="#/sureler">Surelere geç</a>'}<button class="dgm ikinci" id="tek">Tekrar çalış</button>`)
      $('#tek').onclick = basla; otoAnlat(y === 3 ? 'Maşallah, çok güzel!' : 'Aferin, bitirdin!')
    })
  }

  // ---------- öğeden soru üretme ----------
  const BENZER = UNITELER.flatMap(u => u.dersler).find(d => d.gruplar).gruplar
  const KEL = new Map(); for (const l of [...Object.values(VERI.kelimeler), VERI.hareke.ustun.map(x => [x[1], x[2]])]) for (const w of l) if (!KEL.has(w[1])) KEL.set(w[1], [w, l])
  const harfSec = (h, digerleri) => karistir([h, ...karistir(digerleri.filter(x => x !== h)).slice(0, 3)]).map(x => ({ html: `<span class="ar">${x.h}</span>`, dogru: x === h }))
  const kelimeSoru = (w, liste) => ({ oge: 'k:' + w[1], soru: 'Hangi kelimeyi duydun?', ses: Ses.kelime(w[1]), kel: 1, secenek: karistir([w, ...karistir(liste.filter(x => x !== w)).slice(0, 3)]).map(x => ({ html: `<span class="ar">${x[0]}</span>`, dogru: x === w })) })
  const kelimeSinav = liste => karistir(liste).slice(0, 6).map(w => kelimeSoru(w, liste))
  const HR = { ustun: '\u064E', esre: '\u0650', otre: '\u064F' }, HAD = { ustun: 'Üstün', esre: 'Esre', otre: 'Ötre' }
  const harekeSoru = (t, x) => {
    const h = x[0][0]
    return { oge: `r:${t}:${x[2]}`, soru: 'Kelime hangi heceyle başlıyor?', ses: Ses.kelime(x[2]), kel: 1, secenek: karistir(Object.keys(HR)).map(k => ({ html: `<span><span class="ar">${(h === 'أ' || h === 'إ' ? (k === 'esre' ? 'إ' : 'أ') : h) + HR[k]}</span><br><small>${HAD[k]}</small></span>`, dogru: k === t })) }
  }
  const harekeSinav = turler => karistir(turler.flatMap(t => VERI.hareke[t].filter(x => x[3] === undefined).map(x => [t, x]))).slice(0, 8).map(x => harekeSoru(...x))
  const bagli = h => !AYRIK.includes(h.h.slice(-1)), sekiller = h => [h.h, bagli(h) ? h.h + Z : h.h, bagli(h) ? Z + h.h + Z : Z + h.h, Z + h.h]
  const sekilSoru = h => ({ oge: 'f:' + h.h, soru: 'Bu hangi harf?', gor: `<div class="ar buy">${sekiller(h)[1 + (Math.random() * 3 | 0)]}</div>`, sonra: h.ses, secenek: harfSec(h, HARFLER) })
  const harfSoru = (h, digerleri) => ({ oge: 'h:' + h.h, soru: 'Hangi harfi duydun?', ses: h.ses, secenek: harfSec(h, digerleri) })
  // Tekrarda soru türü adıma göre değişir: bir duyup bulma, bir görüp sesli söyleme
  function tekrarSoru(oge, adim) {
    const [t, ...x] = oge.split(':'), a = x.join(':')
    if (t === 'h' || t === 'f') {
      const h = HARFLER.find(h => h.h === a); if (!h) return
      if (t === 'f') return sekilSoru(h)
      if (adim % 2) return { oge, soyle: 1, soru: 'Bu harfi sesli söyle', gor: `<div class="ar buy">${h.h}</div>`, ses: h.ses, cevap: `<p class="bas" style="font-size:1.5em">${h.ad}</p>` }
      const g = BENZER.find(g => g.includes(a)), yakin = g ? HARFLER.filter(y => y !== h && g.includes(y.h)) : []
      return { ...harfSoru(h, HARFLER), secenek: karistir([h, ...yakin.concat(karistir(HARFLER.filter(y => y !== h && !yakin.includes(y)))).slice(0, 3)]).map(y => ({ html: `<span class="ar">${y.h}</span>`, dogru: y === h })) }
    }
    if (t === 'k') { const e = KEL.get(a); return e && (adim % 2 ? { oge, soyle: 1, soru: 'Bu kelimeyi sesli oku', gor: `<div class="ar buy">${e[0][0]}</div>`, ses: Ses.kelime(a), cevap: `<p class="oku">${Okunus.kelime(e[0][0])}</p>` } : kelimeSoru(...e)) }
    if (t === 'r') { const y = (VERI.hareke[x[0]] || []).find(y => y[2] === x.slice(1).join(':')); return y && harekeSoru(x[0], y) }
    if (t === 's') {
      const s = VERI.sureler.find(s => s.id === a); if (!s) return
      return { oge, soyle: 1, soru: `${s.ad} suresini ezberden oku`.replace('Âyetel Kürsî suresini', 'Âyetel Kürsî’yi'), gor: '<p>Bakmadan, sesli oku. Bitirince kontrol et.</p>',
        cevap: `<div class="ayet" style="text-align:start">${s.ay.map(y => `<div class="ar" lang="ar">${y.w.map(duz).join(' ')}</div>${okunusSat(y)}`).join('')}</div>`,
        dinle: async () => { for (const y of s.ay) if (!await Ses.cal(Ses.ayet(y.k)) || !await Ses.bekle(250)) return } }
    }
  }
  function tekrar() {
    const H = kisi().hafiza, b = Hafiza.bekleyen(H).slice(0, Hafiza.OTURUM)
    // Türler karıştırılır, uzun süren sureler sona kalır
    const l = karistir(b.filter(o => o[0] !== 's')).concat(b.filter(o => o[0] === 's'))
    const sorular = []; for (const o of l) { const s = tekrarSoru(o, H[o][0]); if (s) sorular.push(s); else delete H[o] }
    app.innerHTML = ust('Günün tekrarı', '#/') + '<main class="kap"></main>'
    const bos = kap => sonEkran(kap, 0, 'Bugünlük tamam', '<p>Şimdi yeni bir derse geçebilirsin.</p>', '<a class="dgm" href="#/">Ana sayfa</a>')
    if (!sorular.length) { kaydet(); return bos($('main')) }
    sinav(sorular, (kap, hata, n) => {
      const o = Hafiza.ozet(kisi().hafiza)
      sonEkran(kap, 0, hata ? 'Güzel pekiştirdin' : 'Maşallah, hepsi aklında!', `<p>${n} sorudan ${n - hata} tanesini ilk seferde hatırladın.${hata ? ' Kalanları yarın yeniden soracağım.' : ''}</p>${hafizaKutu(o)}`,
        `${o.bugun ? `<button class="dgm" id="tek">Devam et (${Math.min(o.bugun, Hafiza.OTURUM)} soru)</button>` : ''}<a class="dgm${o.bugun ? ' ikinci' : ''}" href="#/">Ana sayfa</a>`)
      if (o.bugun) $('#tek').onclick = tekrar
      otoAnlat(hata ? 'Güzel pekiştirdin.' : 'Maşallah, hepsi aklında!')
    })
  }

  // ---------- dersler ----------
  function ders(id) {
    const d = DERS.find(x => x.id === id); if (!d) return git('/')
    app.innerHTML = ust(dersAd(d), '#/') + '<main class="kap dersic"></main>'; const kap = $('main')
    const basla = () => { Ses.dur(); T[d.tur](d, kap, basla); scrollTo(0, 0) }
    basla()
  }
  const harfKart = h => `<button class="dev" id="dev" aria-label="${h.ad} harfini dinle"><span class="ar" lang="ar">${h.h}</span><span class="bas">${h.ad}${ik('ses')}</span></button>
    <div class="etk"><span>${h.yer}</span>${h.kalin ? '<span class="kln">Kalın harf</span>' : ''}</div>${anlatKutu(h.tarif)}`
  // Harfin üstünlü örnek kelimesi; lamelif için Alak suresindeki لَا
  const ornek = h => { if (h.h.length === 1) return VERI.hareke.ustun.find(x => x[0][0] === h.h || (h.h === 'ا' && x[0][0] === 'أ')); const w = duz(VERI.sureler.find(s => s.id === '96').ay.find(a => a.k === '96:19').w[1]); return [w, w, '96:19:2'] }
  const T = {
    harf(d, kap, basla) {
      const hs = HARFLER.slice(d.bas, d.son); let i = 0
      const goster = () => {
        const h = hs[i], el = ornek(h)
        kap.innerHTML = `<div class="cubuk"><i style="width:${i / hs.length * 60}%"></i></div>${harfKart(h)}${i === 1 && d.bas === 0 ? '<p class="not">Harf adları kayıtta Arapça söylenir: be harfi “bâ”, te harfi “tâ” diye duyulur. İkisi de aynı harftir.</p>' : ''}
          <div class="sirali"><button class="dgm ikinci" id="ornek">${ik('ses')}<span>Kelimede <span class="ar orn">${boyaBas(el)}</span><small class="oku">${Okunus.kelime(el[1])}</small></span></button><button class="dgm ikinci" id="kayit">${ik('mik')}<span> Kendini dinle</span></button></div>
          <div class="sirali sabit">${i ? `<button class="dgm ikinci" id="onc">Önceki</button>` : ''}<button class="dgm" id="son">${i < hs.length - 1 ? 'Sonraki harf' : 'Şimdi sen bul'}</button></div>`
        const dev = $('#dev'), cal = () => calIsaretle(dev, h.ses)
        dev.onclick = cal; $('#ornek').onclick = () => Ses.cal(Ses.kelime(el[2])); kayitDugmesi($("#kayit"), () => Ses.cal(h.ses))
        if (i) $('#onc').onclick = () => { i--; goster() }
        $('#son').onclick = () => { if (++i < hs.length) goster(); else dersSinavi(d, [...karistir(hs), ...karistir(hs), ...karistir(HARFLER.slice(0, d.bas)).slice(0, 2)].map(h => harfSoru(h, hs.includes(h) ? hs : HARFLER.slice(0, d.son))), basla) }
        cal(); scrollTo(0, 0)
      }
      goster()
    },
    benzer(d, kap, basla) {
      const g = d.gruplar.map(s => [...s].map(c => HARFLER.find(h => h.h === c)))
      const m = 'Bu harflerin sesleri birbirine yakındır. Sırayla dokun ve aradaki farkı dinle.'
      kap.innerHTML = anlatKutu(m) + g.map(x => `<div class="dortlu" style="grid-template-columns:repeat(${x.length},minmax(0,1fr))">${x.map(h => `<button class="sec" data-s="${h.ses}"><span><span class="ar">${h.h}</span><br>${h.ad}</span></button>`).join('')}</div>`).join('') + '<div class="sirali sabit"><button class="dgm" id="son">Şimdi sen bul</button></div>'
      $$('[data-s]').forEach(b => b.onclick = () => calIsaretle(b, b.dataset.s)); otoAnlat(m)
      $('#son').onclick = () => dersSinavi(d, karistir(g.flatMap(x => karistir(x).slice(0, 2).map(h => ({ oge: 'h:' + h.h, soru: 'Hangi harfi duydun?', ses: h.ses, secenek: karistir(x).map(y => ({ html: `<span class="ar">${y.h}</span>`, dogru: y === h })) })))).slice(0, 10), basla)
    },
    sekil(d, kap, basla) {
      const m = 'Arapça sağdan sola yazılır ve harfler birbirine bağlanır. Harfin başta, ortada ve sonda şekli biraz değişir. Kırmızı yazılanlar kendinden sonrakine bağlanmaz.'
      const bag = bagli, sek = sekiller
      kap.innerHTML = anlatKutu(m) + `<table class="sekiller"><thead><tr><th>Sonda</th><th>Ortada</th><th>Başta</th><th>Yalnız</th></tr></thead><tbody>${HARFLER.map((h, i) => `<tr>${sek(h).reverse().map(s => `<td><button class="ar${bag(h) ? '' : ' vur'}" data-i="${i}" aria-label="${h.ad}">${s}</button></td>`).join('')}</tr>`).join('')}</tbody></table><div class="sirali sabit"><button class="dgm" id="son">Şimdi sen bul</button></div>`
      $$('[data-i]').forEach(b => b.onclick = () => Ses.cal(HARFLER[b.dataset.i].ses)); otoAnlat(m)
      $('#son').onclick = () => dersSinavi(d, karistir(HARFLER.filter(bag)).slice(0, 8).map(sekilSoru), basla)
    },
    hareke(d, kap, basla) {
      const l = VERI.hareke[d.id]
      kap.innerHTML = `<div class="ar buy">${d.isaret}</div>${anlatKutu(d.tarif)}<p class="not">Karta dokun, kelimeyi dinle. Kırmızı hece, harfin bu harekeyle okunuşudur.</p><div class="kart">${l.map((x, i) => `<button class="sec" data-i="${i}"><span><span class="ar vur">${x[0]}</span><br><span class="ar kucuk">${boyaBas(x)}</span><small class="oku">${Okunus.kelime(x[1])}</small></span></button>`).join('')}</div><div class="sirali sabit"><button class="dgm" id="son">Şimdi sen bul</button></div>`
      $$('[data-i]').forEach(b => b.onclick = () => calIsaretle(b, Ses.kelime(l[b.dataset.i][2]))); otoAnlat(d.tarif)
      $('#son').onclick = () => dersSinavi(d, d.id === 'ustun' ? kelimeSinav(l.map(x => [x[1], x[2]])) : harekeSinav(d.id === 'esre' ? ['ustun', 'esre'] : ['ustun', 'esre', 'otre']), basla)
    },
    hsinav(d, kap, basla) { dersSinavi(d, harekeSinav(['ustun', 'esre', 'otre']), basla) },
    kelime(d, kap, basla) {
      const l = VERI.kelimeler[d.liste]
      kap.innerHTML = (d.isaret ? `<div class="ar buy">${d.isaret}</div>` : '') + anlatKutu(d.tarif) + `<div class="kart">${l.map((w, i) => `<button class="sec" data-i="${i}"><span><span class="ar">${boya(w[0], d.liste)}</span><small class="oku">${Okunus.kelime(w[0])}</small></span></button>`).join('')}</div><div class="sirali sabit"><button class="dgm" id="son">Şimdi sen bul</button></div>`
      $$('[data-i]').forEach(b => b.onclick = () => calIsaretle(b, Ses.kelime(l[b.dataset.i][1]))); otoAnlat(d.tarif)
      $('#son').onclick = () => dersSinavi(d, kelimeSinav(l), basla)
    },
  }

  // ---------- harf tablosu ----------
  function harfler() {
    app.innerHTML = ust('Harfler', '#/') + `<main class="kap"><div class="kart" style="direction:rtl;grid-template-columns:repeat(auto-fill,minmax(4.4em,1fr))">${HARFLER.map((h, i) => `<button class="sec" data-i="${i}"><span dir="ltr"><span class="ar">${h.h}</span><small>${h.ad}</small></span></button>`).join('')}</div></main>` + alt('harfler')
    $$('[data-i]').forEach(b => b.onclick = () => { const h = HARFLER[b.dataset.i]; tabaka(harfKart(h)); $('#dev').onclick = () => Ses.cal(h.ses); Ses.cal(h.ses) })
  }
  function tabaka(html, kapatYazi = 'Kapat') { const t = $('#tabaka'); t.innerHTML = `<div role="dialog" aria-modal="true">${html}<div class="sirali"><button class="dgm ikinci" id="kapat">${kapatYazi}</button></div></div>`; t.hidden = false; $('#kapat').onclick = kapat; $('#kapat').focus({ preventScroll: true }) }
  function kapat() { const t = $('#tabaka'); if (t.hidden) return false; t.hidden = true; t.innerHTML = ''; Ses.dur(); return true }
  $('#tabaka').onclick = e => { if (e.target.id === 'tabaka') kapat() }
  addEventListener('keydown', e => { if (e.key === 'Escape') kapat() })

  // ---------- sureler ----------
  const kelHtml = (w, ek = '') => `<span class="k${ek}">${typeof w[0] === 'string' ? w[0] : w[0].map(([m, r]) => r ? `<span class="${r}">${m}</span>` : m).join('')}</span>`
  const duz = w => typeof w[0] === 'string' ? w[0] : w[0].map(x => x[0]).join('')
  // Birkaç ayetin ortak meali ilkinde gösterilir
  const mealSat = (ay, i) => ay[i].m && !(i && ay[i - 1].m === ay[i].m) ? `<p class="meal">${esc(ay[i].m)}</p>` : ''
  const goruntule = kap => { const A = D.sure; kap.classList.toggle('renkli', A.renk); $$('.oku', kap).forEach(x => x.hidden = !A.okunus); $$('.meal', kap).forEach(x => x.hidden = !A.meal) }
  function sureler() {
    const k = kisi()
    app.innerHTML = ust('Sureler', '#/') + `<main class="kap"><p>Kolaydan zora sıralı.</p><div class="liste">${VERI.sureler.map(s => `<a class="satir" href="#/sure/${s.id}"><span class="bas">${s.ad}<small>${s.ay.length} ayet${k.bitti['s' + s.id] ? ', ezberlendi' : ''}</small></span>${k.bitti['s' + s.id] ? '<span class="yl"><svg><use href="#yildiz"/></svg></span>' : ''}<span class="ar" lang="ar">${s.ar}</span></a>`).join('')}</div></main>` + alt('sureler')
  }
  function sure(id, odak) {
    const s = VERI.sureler.find(x => x.id === id); if (!s) return git('/sureler')
    const A = D.sure, bes = id !== '1' && id !== 'kursi'
    const ay = (bes ? [{ k: '1:1', w: VERI.besmele, bes: 1 }] : []).concat(s.ay)
    app.innerHTML = ust(s.ad, '#/sureler', 1) + `<main class="kap">
      <div class="ayar"><a class="cip" href="#/ezber/${id}">Ezber için dinle</a><button class="cip" id="ezber"></button></div>
      <div id="ayetler">${ay.map((a, i) => { const no = a.k.split(':')[1]
        return `<div class="ayet" data-i="${i}"><div class="ar" lang="ar">${a.w.map((w, j) => kelHtml(w).replace('<span', `<span data-j="${j}"`)).join(' ')}</div><div class="yan">${a.bes ? '' : `<button class="no" data-no="${i}" aria-label="${no}. ayeti dinle">${no}</button>`}<div>${okunusSat(a)}${mealSat(ay, i)}</div></div></div>` }).join('')}</div>
      <p class="not">Bir kelimeye dokunursan tek başına dinler, okunuşunu ve tecvidini görürsün. Ayet numarasına dokunursan oradan başlar.${id === '96' ? ' Son ayet secde ayetidir; okuyan ve dinleyen tilavet secdesi yapar.' : ''}</p></main>
      <div class="oynat"><p id="durum" aria-live="polite"></p><div><button class="yv" id="kayit" aria-label="Kendini dinle">${ik('mik')}<span hidden></span></button><button class="yv" id="onc" aria-label="Önceki ayet">${ik('geri')}</button><button class="yv ana2" id="cd" aria-label="Dinle">${ik('cal')}</button><button class="yv" id="snr" aria-label="Sonraki ayet">${ik('ileri')}</button><button class="yv aa" data-a="tekrar"></button></div></div>`
    let i = 0, calan = false, tur = 0
    const durum = m => $('#durum').textContent = m
    const ad = () => ay[i].bes ? 'Besmele' : ay[i].k.split(':')[1] + '. ayet'
    const dg = () => { const b = $('#cd'); b.innerHTML = ik(calan ? 'dur' : 'cal'); b.setAttribute('aria-label', calan ? 'Durdur' : 'Dinle') }
    const sec = kay => { $$('.ayet').forEach((x, j) => x.classList.toggle('cal', j === i)); if (kay) $(`.ayet[data-i="${i}"]`).scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }) }
    const dur = () => { tur++; calan = false; Ses.dur(); if ($('#cd')) { dg(); durum(ad()) } }
    async function oynat() {
      const b = ++tur; calan = true; dg()
      for (; i < ay.length; i++) {
        sec(true)
        for (let t = 1; t <= A.tekrar; t++) {
          durum(ad() + (A.tekrar > 1 ? `, ${t}. dinleme` : ''))
          const ok = await Ses.cal(Ses.ayet(ay[i].k), A.hiz); if (b !== tur) return
          if (!ok) return dur()
          if (A.ara) { durum('Şimdi sen oku'); const sn = Ses.el.duration || 4; if (!await Ses.bekle((sn / A.hiz + 1) * 1000) || b !== tur) return }
          else if (!await Ses.bekle(350) || b !== tur) return
        }
      }
      i = 0; dur(); sec(false)
    }
    const adim = n => { i = Math.max(0, Math.min(ay.length - 1, i + n)); if (calan) { Ses.dur(); oynat() } else { sec(true); durum(ad()) } }
    $('#cd').onclick = () => calan ? dur() : oynat(); $('#onc').onclick = () => adim(-1); $('#snr').onclick = () => adim(1)
    $('#ayetler').onclick = e => {
      const n = e.target.closest('[data-no]'); if (n) { i = +n.dataset.no; Ses.dur(); return oynat() }
      const k = e.target.closest('.k'); if (!k) return
      dur(); const a = ay[+k.closest('.ayet').dataset.i], w = a.w[+k.dataset.j], r = w[1].filter(x => TECVID[x])
      tabaka(`<button class="dev" id="dev"><span class="ar renkli" style="font-size:3.2rem">${kelHtml(w)}</span><span class="bas" style="font-size:1.3em">${Okunus.kelime(duz(w))}${ik('ses')}</span></button>${r.map(x => `<h3${TECVID[x].renk ? ` style="color:var(--${TECVID[x].renk})"` : ''}>${TECVID[x].ad}</h3>${anlatKutu(TECVID[x].tarif)}`).join('') || '<p style="margin-top:14px">Bu kelimede ayrı bir tecvid kuralı yok.</p>'}`)
      const c = () => Ses.cal(Ses.kelime(a.k + ':' + (+k.dataset.j + 1))); $('#dev').onclick = c; c()
    }
    const mik = $("#kayit"); kayitDugmesi(mik, () => Ses.cal(Ses.ayet(ay[i].k)))
    const m0 = mik.onclick; if (m0) mik.onclick = async () => { if (calan) dur(); sec(true); const oku = !Ses.kayit.suruyor(); durum(oku ? 'Oku, bitince mikrofona dokun' : ad()); await m0() }
    const ayarla = () => {
      goruntule($('#ayetler')); const b = $('[data-a=tekrar]'); b.textContent = A.tekrar + '×'; b.setAttribute('aria-label', `Her ayet ${A.tekrar} kere dinlenir; değiştirmek için dokun`)
      const e = kisi().bitti['s' + id]; $('#ezber').textContent = e ? 'Ezberlendi' : 'Ezberledim'; $('#ezber').setAttribute('aria-pressed', !!e); Ses.el.playbackRate = A.hiz
    }
    $('[data-a=tekrar]').onclick = () => { A.tekrar = { 1: 3, 3: 5, 5: 10 }[A.tekrar] || 1; kaydet(); ayarla() }
    $('#gor').onclick = () => { dur(); gorunum(['okunus', 'meal', 'renk', 'ara', 'yavas'], ayarla) }
    $('#ezber').onclick = () => { const k = kisi().bitti; const H = kisi().hafiza; if (k['s' + id]) { delete k['s' + id]; delete H['s:' + id] } else { k['s' + id] = 3; Hafiza.isle(H, 's:' + id, true); bildir('Maşallah! Unutmaman için arada ezberden okumanı isteyeceğim.'); Ses.tin(true) } kaydet(); ayarla() }
    ayarla(); durum(ad())
    if (odak) { const [a, j] = odak.split('.'); i = ay.findIndex(x => x.k.split(':')[1] === a && !x.bes); if (i < 0) i = 0; else { sec(true); const w = $(`.ayet[data-i="${i}"] [data-j="${j}"]`); if (w) w.classList.add('odak') } durum(ad()) }
    return dur
  }

  // ---------- namaz ----------
  const NAMAZ_SURE = ['1', '105', '106', '107', '108', '109', '110', '111', '112', '113', '114'] // mushaf sırası
  const kiminki = () => `<div class="ayar" role="group" aria-label="Kılınış">${[['', 'Erkek'], ['k', 'Kadın']].map(([v, t]) => `<button class="cip" data-cins="${v}" aria-pressed="${(kisi().cins || '') === v}">${t}</button>`).join('')}</div>`
  const cinsBagla = yenile => $$('[data-cins]').forEach(b => b.onclick = () => { kisi().cins = b.dataset.cins; kaydet(); yenile() })
  function namaz() {
    const v = Namaz.VAKITLER.find(x => x.id === kisi().vakit) || Namaz.VAKITLER[0], r = v.kilinan.filter(n => n.tur !== 'vitir').reduce((t, n) => t + n.rekat, 0)
    app.innerHTML = ust('Namaz', '#/') + `<main class="kap"><div class="ikikart">
      <a class="ders" href="#/namazsureleri"><b>Namaz sureleri</b><small>Dinle ve ezberle</small></a><a class="ders" href="#/dualar"><b>Namaz duaları</b><small>Okunuşu ve anlamı</small></a></div>
      <h2 style="margin-top:22px">Nasıl kılınır?</h2>${kiminki()}
      <div class="parcali" role="group" aria-label="Vakit">${Namaz.VAKITLER.map(x => `<button data-v="${x.id}" aria-pressed="${x === v}">${x.ad}</button>`).join('')}</div>
      <p><b>${r} rekât${v.id === 'yatsi' ? ' ve vitir' : ''}.</b> ${v.zaman}</p><div class="kilinan">${v.kilinan.map((n, i) => `<a class="ders" href="#/kil/${v.id}/${i}"><b>${n.ad}</b><span>${n.rekat} rekât</span></a>`).join('')}</div>
      <p class="not">Hanefî mezhebine göre anlatılır. Adımlar Diyanet Namaz Portalı ile karşılaştırıldı.</p></main>` + alt('namaz')
    cinsBagla(() => { namaz(); yerAc() }); $$('[data-v]').forEach(b => b.onclick = () => { kisi().vakit = b.dataset.v; kaydet(); namaz(); yerAc() })
  }
  function kil(vid, no) {
    const v = Namaz.VAKITLER.find(x => x.id === vid), n = v && v.kilinan[no]; if (!n) return git('/namaz')
    const kadin = kisi().cins === 'k', l = Namaz.adimlar(n, kadin); let i = 0, oto = false, tur = 0
    app.innerHTML = ust(`${v.ad}, ${n.ad.toLocaleLowerCase('tr')}`, '#/namaz', 1) + `<main class="kap"><div class="rekatlar">${Array.from({ length: n.rekat }, (_, r) => `<button class="cip" data-r="${r + 1}" aria-label="${r + 1}. rekât">${r + 1}</button>`).join('')}<span>rekât</span></div>
      <div class="sahnekap" id="sahne"></div><div id="adim" aria-live="polite"></div></main>
      <div class="oynat"><p id="durum"></p><div><button class="yv" id="onc" aria-label="Önceki adım">${ik('geri')}</button><button class="yv ana2" id="cd"></button><button class="yv" id="snr" aria-label="Sonraki adım">${ik('ileri')}</button></div></div>`
    const F = Namaz.figur($('#sahne'), kadin)
    const okunan = o => {
      if (o.sure) { const s = VERI.sureler.find(x => x.id === o.sure); return { ad: s.ad + ' suresi', ses: s.ay.map(a => Ses.ayet(a.k)), html: `<details><summary>${s.ad} suresini göster</summary><div class="ayet">${s.ay.map(a => `<div class="ar" lang="ar">${a.w.map(duz).join(' ')}</div>${okunusSat(a)}`).join('')}</div></details>` } }
      const d = DUALAR[o.dua]; return { ad: d.ad, ses: d.ses, html: `<div class="ar" lang="ar">${d.ar}</div><p>${d.oku}</p>${o.kac ? `<p class="kac">${o.kac} kere</p>` : ''}` }
    }
    // Biterse true; kullanıcı araya girerse false
    async function dinle(sesler) { for (const s of sesler) if (!await Ses.cal(s) || !await Ses.bekle(300)) return false; return true }
    async function goster(bas) {
      const a = l[i], b = ++tur, oku = a.oku.map(okunan); Ses.dur()
      $('#durum').textContent = `${i + 1} / ${l.length}`; $$('[data-r]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.r === a.rekat))
      $('#adim').innerHTML = `<h2>${a.ad}</h2>${anlatKutu(a.tarif)}${oku.map((o, j) => `<div class="okunan">${o.html}${o.ses ? `<button class="dgm ikinci" data-d="${j}">${ik('ses')}${esc(o.ad)}, dinle</button>` : ''}</div>`).join('')}`
      $$('[data-d]').forEach(x => x.onclick = () => { otoDur(); dinle(oku[x.dataset.d].ses) })
      $('#onc').disabled = !i; $('#snr').disabled = i === l.length - 1; dg()
      if (!oto) otoAnlat(a.tarif)
      if (!await F.oynat(a, bas) || !oto || b !== tur) return
      // Kendiliğinden ilerlerken: kaydı olan okunuşlar çalınır, kalanlar için okuma süresi bırakılır
      for (const o of oku) if (o.ses) { if (!await dinle(o.ses)) { if (b === tur) otoDur(); return } } 
      const yazi = a.tarif.length + a.oku.reduce((t, o) => t + (o.dua && !DUALAR[o.dua].ses ? DUALAR[o.dua].oku.length * (o.kac || 1) : 0), 0)
      if (!await Ses.bekle(1500 + yazi * 55) || b !== tur || !oto) return
      if (i < l.length - 1) { i++; goster() } else otoDur()
    }
    const dg = () => { const b = $('#cd'); b.innerHTML = ik(oto ? 'dur' : 'cal'); b.setAttribute('aria-label', oto ? 'Durdur' : 'Kendiliğinden ilerlet') }
    const otoDur = () => { oto = false; tur++; Ses.dur(); if ($('#cd')) dg() }
    const gitAdim = j => { i = Math.max(0, Math.min(l.length - 1, j)); goster(i ? l[i - 1].poz.slice(-1)[0] : 'ayakta'); scrollTo(0, 0) }
    $('#cd').onclick = () => { if (oto) return otoDur(); oto = true; if (i === l.length - 1) i = 0; goster() }
    $('#onc').onclick = () => gitAdim(i - 1); $('#snr').onclick = () => gitAdim(i + 1)
    $('#sahne').onclick = () => { oto = false; gitAdim(i) } // çizime dokununca hareket yeniden gösterilir
    $$('[data-r]').forEach(b => b.onclick = () => gitAdim(l.findIndex(a => a.rekat === +b.dataset.r)))
    $('#gor').onclick = () => { otoDur(); gorunum([], () => { }) }
    goster('ayakta')
    return () => { tur++; oto = false; F.dur() }
  }
  function dualar() {
    const g = ['subhaneke', 'euzu', 'azim', 'semi', 'hamd', 'ala', 'tahiyyat', 'salli', 'barik', 'rabbena', 'rabbenagfirli', 'kunut1', 'kunut2', 'selam', 'ente']
    app.innerHTML = ust('Namaz duaları', '#/namaz', 1) + `<main class="kap"><p>Namazdaki sırasıyla. Birine dokun, açılsın.</p><div class="liste">${g.map(k => { const d = DUALAR[k]; return `<details class="okunan dua"><summary><span class="bas">${d.ad}<small>${d.yer}</small></span></summary><div class="ar" lang="ar">${d.ar}</div><p>${d.oku}</p><p class="not">${d.anlam}</p>
      ${d.ses ? `<button class="dgm ikinci" data-d="${k}">${ik('ses')}Dinle</button>` : d.diyanet ? `<a class="dgm ikinci" href="${DIYANET + d.diyanet}.mp3" target="_blank" rel="noreferrer">${ik('ses')}Diyanet’ten dinle</a>` : ''}</details>` }).join('')}</div>
      <p class="not" style="margin-top:22px">“Diyanet’ten dinle” düğmesi internet ister; Diyanet’in kendi kaydını tarayıcıda açar.</p></main>`
    $('#gor').onclick = () => gorunum([], () => { }); const l = $$('details'); l.forEach(x => x.ontoggle = () => { if (x.open) { l.forEach(y => { if (y !== x) y.open = false }); x.scrollIntoView({ block: 'nearest' }) } })
    $$('[data-d]').forEach(b => b.onclick = async () => { for (const s of DUALAR[b.dataset.d].ses) if (!await Ses.cal(s)) return })
  }

  // ---------- namaz sureleri ve arkada tekrar ----------
  function namazSureleri() {
    const k = kisi()
    app.innerHTML = ust('Namaz sureleri', '#/namaz') + `<main class="kap"><p>Birini seç; ekran kapalıyken de tekrar tekrar çalar.</p><div class="liste">${NAMAZ_SURE.map((id, i) => { const s = VERI.sureler.find(x => x.id === id); return `<a class="satir" href="#/ezber/${id}"><span class="sirano">${i + 1}</span><span class="bas">${s.ad}<small>${s.ay.length} ayet${k.bitti['s' + id] ? ', ezberlendi' : ''}</small></span>${k.bitti['s' + id] ? '<span class="yl"><svg><use href="#yildiz"/></svg></span>' : ''}<span class="ar" lang="ar">${s.ar}</span></a>` }).join('')}</div></main>` + alt('namaz')
    return cubukKur()
  }
  const TEKRAR = [1, 2, 3, 5, 7, 10, 15, 20, 25, 30, 40, 50, 75, 100].map(n => [n, n + ' kere']), DAKIKA = [5, 10, 15, 20, 30, 45, 60, 90, 120].map(n => [n, n < 60 ? n + ' dk' : n === 60 ? '1 saat' : n === 90 ? '1,5 saat' : '2 saat'])
  const HER = [1, 2, 3, 5, 10].map(n => [n, n + ' kere']), BOSLUK = [[0, 'Yok'], [2, '2 saniye'], [4, '4 saniye'], [7, '7 saniye'], [10, '10 saniye'], [-1, 'Ayet kadar']], HIZ = [[.7, 'Çok yavaş'], [.85, 'Yavaş'], [1, 'Normal'], [1.2, 'Hızlı']]
  const sureYaz = sn => sn < 50 ? Math.max(5, Math.round(sn / 5) * 5) + ' saniye' : sn < 3570 ? Math.max(1, Math.round(sn / 60)) + ' dakika' : `${Math.floor(Math.round(sn / 60) / 60)} saat${Math.round(sn / 60) % 60 ? ' ' + Math.round(sn / 60) % 60 + ' dakika' : ''}`
  function ezber(id) {
    const s = VERI.sureler.find(x => x.id === id); if (!s) return git('/namazsureleri')
    const E = D.ezber, n = s.ay.length, besmeleli = id !== '1'
    const aralik = () => E.aralik[id] || [1, n], ayar = () => ({ ...E, ilk: aralik()[0], son: aralik()[1] })
    const ay = (besmeleli ? [{ k: '1:1', w: VERI.besmele, bes: 1 }] : []).concat(s.ay)
    app.innerHTML = ust(s.ad, NAMAZ_SURE.includes(id) ? '#/namazsureleri' : '#/sure/' + id, 1) + `<main class="kap"><div class="ayar"><a class="cip" href="#/sure/${id}">Ayet ayet çalış</a><a class="cip" href="#/sina/${id}">Bakmadan oku</a></div>
      <div id="ayetler">${ay.map((a, i) => `<div class="ayet" data-i="${i}" data-f="${Arka.dosya(a)}"><div class="ar" lang="ar">${a.w.map(w => kelHtml(w)).join(' ')}</div><div class="yan">${a.bes ? '' : `<span class="no">${a.k.split(':')[1]}</span>`}<div>${okunusSat(a)}${mealSat(ay, i)}</div></div></div>`).join('')}</div></main>
      <div class="oynat" id="panel"></div>`
    let son = '', yer = '', dokun = 0
    const kisim = () => { const [a, b] = aralik(), p = [n === 1 ? '' : a === 1 && b === n ? 'Bütün sure' : a === b ? `Yalnız ${a}. ayet` : `${a}-${b}. ayetler`, E.her > 1 && `her ayet ${E.her} kere`, E.bosluk && (E.bosluk < 0 ? 'ayet kadar ara' : `${E.bosluk} saniye ara`), E.hiz !== 1 && HIZ.find(x => x[0] === E.hiz)[1].toLocaleLowerCase('tr'), besmeleli && !E.besmele && 'besmelesiz'].filter(Boolean).join(', '); return p.charAt(0).toLocaleUpperCase('tr') + p.slice(1) }
    const tahmin = () => { const t = Arka.tekrarSn(s, ayar()); return E.tur === 'sure' ? `yaklaşık ${Math.max(1, Math.ceil(E.dakika * 60 / t))} tekrar` : `yaklaşık ${sureYaz(t * E.tekrar)}` }
    const isaretle = d => {
      const [a, b] = aralik(), f = d && !d.bitti && d.id === id ? d.dosya : ''; $$('.ayet').forEach(x => { const no = +x.dataset.i + (besmeleli ? 0 : 1); x.classList.toggle('disarda', x.dataset.f !== f && (no ? no < a || no > b : besmeleli && !E.besmele)); x.classList.toggle('cal', x.dataset.f === f) })
      if (f !== yer) { yer = f; const x = f && $('.ayet.cal'); if (x && Date.now() - dokun > 5000) x.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }) }
    }
    const ciz2 = () => {
      const d = Arka.durum(), benim = d && d.id === id, m = !d ? '' : d.bitti ? (benim ? 'b' + d.bitti : '') : d.id + d.ad + Arka.ozet(d); isaretle(d); if (m === son && $('#panel').firstChild) return; son = m
      $('#panel').innerHTML = m && d.bitti ? `<div class="arkada"><p><b>${d.bitti} tekrar bitti.</b> <span>Şimdi bakmadan okumayı dene.</span></p><div class="sirali"><a class="dgm" href="#/sina/${id}">Bakmadan oku</a><button class="dgm acik" id="yine">Yeniden dinle</button></div></div>`
        : m ? arkaKutu(d) : `<div class="kur"><div class="parcali" role="group" aria-label="Ne kadar çalsın">${[['tekrar', 'Tekrar'], ['sure', 'Süre']].map(([t, y]) => `<button data-tur="${t}" aria-pressed="${E.tur === t}">${y}</button>`).join('')}</div>
          ${E.tur === 'sure' ? adimla('dakika', '', DAKIKA, E.dakika) : adimla('tekrar', '', TEKRAR, E.tekrar)}
          <button class="ozet" id="ince"><span>${kisim() ? kisim() + ', ' : ''}<span id="tahmin">${tahmin()}</span></span><b>Ayarla</b></button>
          <button class="dgm" id="basla">${ik('cal')}Dinlemeye başla</button></div>`
      const yenile = () => { son = null; ciz2() }
      if ($('#basla')) {
        adimBagla($('#panel'), ad => ({ secenekler: ad === 'dakika' ? DAKIKA : TEKRAR, deger: E[ad] }), (ad, d) => { E[ad] = d; kaydet(); yenile() })
        $$('[data-tur]').forEach(b => b.onclick = () => { E.tur = b.dataset.tur; kaydet(); yenile() })
        $('#ince').onclick = () => inceAyar(yenile)
        $('#basla').onclick = () => { Arka.basla(s, ayar()); $('#basla').disabled = true; dokun = 0; setTimeout(ciz2, 400) }
      }
      if ($('#yine')) $('#yine').onclick = () => { Arka.komut('dur'); ciz2() }
      arkaBagla(ciz2)
    }
    function inceAyar(yenile) {
      const ac = () => {
        const [a, b] = aralik(), no = (x, y) => Array.from({ length: y - x + 1 }, (_, i) => [x + i, x + i + '. ayet']), L = { ilk: [no(1, b), a], son: [no(a, n), b], her: [HER, E.her], bosluk: [BOSLUK, E.bosluk], hiz: [HIZ, E.hiz] }
        tabaka(`<h2>Dinleme ayarları</h2>${n > 1 ? adimla('ilk', 'Baştaki ayet', ...L.ilk) + adimla('son', 'Sondaki ayet', ...L.son) : ''}${adimla('her', 'Her ayeti', ...L.her)}${adimla('bosluk', 'Ayet arası', ...L.bosluk)}${E.bosluk < 0 ? '<p class="not">Her ayetten sonra o ayet kadar susar; sen de okursun.</p>' : ''}${adimla('hiz', 'Hız', ...L.hiz)}${besmeleli ? tik('besmele', E.besmele, 'Her tekrar besmeleyle başlasın') : ''}
          <p class="not">Bir tekrar yaklaşık ${sureYaz(Arka.tekrarSn(s, ayar()))}. ${E.tur === 'sure' ? '' : `${E.tekrar} tekrar ${tahmin()}.`}</p><p><button class="dgm ikinci" id="sifirla">İlk ayarlara dön</button></p>`, 'Tamam')
        adimBagla($('#tabaka'), ad => ({ secenekler: L[ad][0], deger: L[ad][1] }), (ad, d) => { if (ad === 'ilk') E.aralik[id] = [d, b]; else if (ad === 'son') E.aralik[id] = [a, d]; else E[ad] = d; son2() })
        if ($('[data-tik]')) $('[data-tik]').onchange = e => { E.besmele = e.target.checked; son2() }
        $('#sifirla').onclick = () => { Object.assign(E, EZBER, { tur: E.tur, tekrar: E.tekrar, dakika: E.dakika }); delete E.aralik[id]; son2() }
      }
      const son2 = () => { const [a, b] = aralik(); if (a === 1 && b === n) delete E.aralik[id]; kaydet(); yenile(); const y = $('#tabaka>div').scrollTop; ac(); $('#tabaka>div').scrollTop = y }
      ac()
    }
    const gorus = () => goruntule($('#ayetler')); gorus(); $('#gor').onclick = () => gorunum(['okunus', 'meal', 'renk'], gorus)
    const dk = () => { dokun = Date.now() }; $('main').addEventListener('touchmove', dk, { passive: true }); $('main').addEventListener('wheel', dk, { passive: true })
    ciz2(); const z = setInterval(ciz2, 1000); return () => clearInterval(z)
  }
  const arkaKutu = d => `<div class="arkada"><p><b>${esc(d.ad)}</b> <span>${esc(Arka.ozet(d))}</span></p>${d.hedef || d.sureMs ? `<div class="cubuk"><i style="width:${Math.min(100, (d.hedef ? d.biten / d.hedef : d.gecenMs / d.sureMs) * 100)}%"></i></div>` : ''}<div class="sirali"><button class="dgm ikinci" data-arka="${d.duruyor ? 'devam' : 'duraklat'}">${ik(d.duruyor ? 'cal' : 'dur')}${d.duruyor ? 'Devam et' : 'Duraklat'}</button><button class="dgm ikinci" data-arka="dur">Durdur</button></div></div>`
  const arkaBagla = yenile => $$('[data-arka]').forEach(b => b.onclick = () => { if (b.dataset.arka === 'devam') Ses.dur(); Arka.komut(b.dataset.arka); setTimeout(yenile, 250) })
  // Arkada çalan varsa listenin üstünde gösterir
  function cubukKur() {
    const y = document.createElement('div'); $('main').prepend(y); let son
    const c = () => { const d = Arka.durum(), m = d && !d.bitti ? d.ad + Arka.ozet(d) : ''; if (m === son) return; son = m; y.innerHTML = m ? arkaKutu(d) : ''; arkaBagla(c) }
    c(); const z = setInterval(c, 1000); return () => clearInterval(z)
  }
  // Bakmadan okuma: bilirse sure ezberlenmiş sayılır ve aralıklı tekrara girer
  function sina(id) {
    const s = VERI.sureler.find(x => x.id === id); if (!s) return git('/namazsureleri')
    app.innerHTML = ust(s.ad, '#/ezber/' + id) + '<main class="kap"></main>'; Arka.sustur()
    sinav([{ ...tekrarSoru('s:' + id, 0), oge: null, tek: 1 }], (kap, hata) => {
      if (!hata) { Hafiza.isle(kisi().hafiza, 's:' + id, true); bitir('s' + id, 3) }
      sonEkran(kap, 0, hata ? 'Az kaldı' : 'Maşallah, ezberledin!', `<p>${hata ? 'Birkaç kere daha dinle, sonra yeniden dene.' : 'Unutmaman için arada ezberden okumanı isteyeceğim.'}</p>`, hata ? `<a class="dgm" href="#/ezber/${id}">Dinlemeye dön</a>` : '<a class="dgm" href="#/namazsureleri">Sureler</a>')
    })
  }

  // ---------- tecvid ----------
  function tecvid() {
    app.innerHTML = ust('Tecvid', '#/') + `<main class="kap"><p>Harfleri ve harekeleri öğrendikten sonra sırayla çalış.</p>${TECVID_GRUP.map(([ad, l]) => `<section class="unite"><h2>${ad}</h2><div class="liste">${l.map(t => `<a class="satir" href="#/tecvid/${t}"><span class="bas"${TECVID[t].renk ? ` style="color:var(--${TECVID[t].renk})"` : ''}>${TECVID[t].ad}</span>${kisi().bitti['t' + t] ? '<span class="yl"><svg><use href="#yildiz"/></svg></span>' : ''}${ik('ileri')}</a>`).join('')}</div></section>`).join('')}</main>` + alt('tecvid')
  }
  function tecvidDers(t) {
    const K = TECVID[t]; if (!K) return git('/tecvid')
    const or = []
    for (const s of VERI.sureler) for (const a of s.ay) { const j = a.w.findIndex(w => w[1].includes(t)); if (j >= 0 && !or.some(o => duz(o.a.w[o.j]) === duz(a.w[j]))) or.push({ s, a, j }) }
    const l = or.sort((x, y) => x.a.w.length - y.a.w.length).slice(0, 6)
    app.innerHTML = ust(K.ad, '#/tecvid') + `<main class="kap">${anlatKutu(K.tarif)}<h2>Ayetlerde dinle</h2>${l.map((o, i) => `<div class="ayet"><div class="ar renkli" lang="ar">${o.a.w.map((w, j) => kelHtml(w, j === o.j ? ' odak' : '')).join(' ')}</div><div class="sirali" style="margin-top:4px"><button class="dgm ikinci" data-i="${i}">${ik('ses')}Dinle</button><a class="not" href="#/sure/${o.s.id}/${o.a.k.split(':')[1]}.${o.j}">${o.s.ad}, ${o.a.k.split(':')[1]}. ayet</a></div></div>`).join('')}
      <div class="sirali"><button class="dgm" id="ogr">Öğrendim</button></div></main>`
    $$('[data-i]').forEach(b => b.onclick = async () => { const a = b.closest('.ayet'); $$('.ayet').forEach(x => x.classList.toggle('cal', x === a)); await Ses.cal(Ses.ayet(l[b.dataset.i].a.k)); a.classList.remove('cal') })
    $('#ogr').onclick = () => { bitir('t' + t, 3); Ses.tin(true); git('/tecvid') }; otoAnlat(K.tarif)
  }

  // ---------- yönlendirme ----------
  let temizle
  function ciz() {
    if (typeof temizle === 'function') temizle(); temizle = null; Ses.dur(); if (Ses.kayit.suruyor()) Ses.kayit.bitir(); kapat(); boyut()
    const [a, b, c] = location.hash.replace(/^#\/?/, '').split('/'); scrollTo(0, 0)
    if (!kisi() || a === 'kisiler') return kisiler()
    temizle = ({ '': ana, sure: () => sure(b, c), namaz, kil: () => kil(b, c), dualar, namazsureleri: namazSureleri, ezber: () => ezber(b), sina: () => sina(b), ayar, ders: () => ders(b), tekrar, sureler, harfler, tecvid: () => b ? tecvidDers(b) : tecvid() }[a] || ana)(); yerAc()
  }
  addEventListener('hashchange', ciz)
  document.addEventListener('visibilitychange', () => { if (document.hidden && Ses.kayit.suruyor()) Ses.kayit.bitir() })
  // Android geri tuşu: açık pencere varsa onu kapatır (true), yoksa uygulama kendi geri gider
  window.geriTusu = () => kapat()
  ciz()
  if ('serviceWorker' in navigator && /^http/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { })
})()
