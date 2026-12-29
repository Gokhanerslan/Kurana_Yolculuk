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
  try { D = JSON.parse(localStorage.getItem(ANAHTAR)) } catch (_) { }
  if (!D || !Array.isArray(D.kisiler)) D = { aktif: null, kisiler: [
    { id: 'a', ad: 'Ben', renk: RENK[1], buyuk: false, cocuk: false, bitti: {} },
    { id: 'b', ad: 'Annem', renk: RENK[2], buyuk: true, cocuk: false, bitti: {} },
    { id: 'c', ad: 'Çocuğum', renk: RENK[0], buyuk: false, cocuk: true, bitti: {} }], sure: { tekrar: 1, hiz: 1, ara: false, renk: true, meal: false } }
  const kaydet = () => { try { localStorage.setItem(ANAHTAR, JSON.stringify(D)) } catch (_) { } }
  const kisi = () => D.kisiler.find(k => k.id === D.aktif)
  const bitir = (id, y) => { const k = kisi(); if ((k.bitti[id] || 0) < y) k.bitti[id] = y; kaydet() }
  const yuz = k => `<span class="yuz" style="background:${esc(k.renk)}">${esc((k.ad.trim()[0] || '?').toLocaleUpperCase('tr'))}</span>`

  let zil
  function bildir(m) { const b = $('#bildirim'); b.textContent = m; b.hidden = false; clearTimeout(zil); zil = setTimeout(() => b.hidden = true, 4500) }
  addEventListener('ses-yok', e => bildir(e.detail === 'NotAllowedError' ? 'Dinlemek için ses düğmesine bir kez dokunun.' : 'Bu sesi dinlemek için internet bağlantısı gerekiyor.'))

  // ---------- ortak parçalar ----------
  const git = h => { location.hash = h }
  const ust = (ad, geri) => `<header class="ust dar"><div class="ic"><a class="yv" href="${geri}" aria-label="Geri">${ik('geri')}</a><h1>${esc(ad)}</h1></div></header>`
  const alt = a => `<nav class="alt">${[['', 'اقرأ', 'Dersler'], ['sureler', 'سورة', 'Sureler'], ['tecvid', 'مدّ', 'Tecvid'], ['harfler', 'ابت', 'Harfler']].map(([h, i, t]) => `<a href="#/${h}" class="${a === h ? 'on' : ''}"${a === h ? ' aria-current="page"' : ''}><span class="ar" aria-hidden="true">${i}</span>${t}</a>`).join('')}</nav>`
  const anlatKutu = m => `<div class="anlat"><button class="yv" data-anlat="${esc(m)}" aria-label="Anlatımı dinle">${ik('ses')}</button><p>${esc(m)}</p></div>`
  document.addEventListener('click', e => { const b = e.target.closest('[data-anlat]'); if (b) Ses.anlat(b.dataset.anlat) })
  const cocukAnlat = m => { if (kisi().cocuk) Ses.anlat(m) }
  // Kelimede aranan işareti taşıyan harfleri boyar
  const VURGU = {
    cezm: /.\u06E1/g, sedde: /.[\u064B-\u0650]?\u0651[\u064B-\u0650]?/g, tenvin: /.[\u064B-\u064D\u08F0-\u08F2]/g,
    uzatma: /(?<=\u064E)ا|(?<=\u064F)و(?![\u064B-\u0652\u06E1])|(?<=\u0650)ي(?![\u064B-\u0652\u06E1])/g,
  }
  const boya = (w, tur) => VURGU[tur] ? w.replace(VURGU[tur], m => `<span class="vur">${m}</span>`) : w
  const boyaBas = ([h, w, , yer = 0]) => w.slice(0, yer) + `<span class="vur">${w.slice(yer, yer + 2)}</span>` + w.slice(yer + 2)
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
    app.innerHTML = `<header class="ust ana"><div class="ic"><div><h1>Kur'an'a Yolculuk</h1><p>Sıfırdan, dinleyerek</p></div></div>${lale}</header>
    <main class="kap"><h2>Kim öğreniyor?</h2><div class="liste">${D.kisiler.map(k => `<button class="satir" data-k="${esc(k.id)}">${yuz(k)}<span class="bas">${esc(k.ad)}</span><svg class="i"><use href="#ileri"/></svg></button>`).join('')}</div>
    <p style="margin-top:18px"><button class="dgm ikinci" id="ekle">Kişi ekle</button></p></main>`
    $$('[data-k]').forEach(b => b.onclick = () => { D.aktif = b.dataset.k; kaydet(); git('/'); ciz() })
    $('#ekle').onclick = () => { const k = { id: 'k' + Date.now(), ad: 'Yeni kişi', renk: RENK[D.kisiler.length % 5], buyuk: false, cocuk: false, bitti: {} }; D.kisiler.push(k); D.aktif = k.id; kaydet(); git('/ayar') }
  }
  const lale = `<div class="laleler" aria-hidden="true"><svg><use href="#lale"/></svg><svg><use href="#lale"/></svg><svg><use href="#lale"/></svg></div>`

  function ayar() {
    const k = kisi()
    app.innerHTML = ust('Ayarlar', '#/') + `<main class="kap"><label class="alan">Ad<input type="text" id="ad" maxlength="20" value="${esc(k.ad)}"></label>
    <div class="alan">Renk<div class="renkler" style="margin-top:8px">${RENK.map((r, i) => `<button style="background:${r}" data-r="${r}" aria-label="Renk ${i + 1}" aria-pressed="${r === k.renk}"></button>`).join('')}</div></div>
    <label class="tik"><input type="checkbox" id="buyuk"${k.buyuk ? ' checked' : ''}><span>Büyük yazı<small>Yazılar ve ayetler daha iri görünür</small></span></label>
    <label class="tik"><input type="checkbox" id="cocuk"${k.cocuk ? ' checked' : ''}><span>Çocuk modu<small>Anlatımlar kendiliğinden sesli okunur</small></span></label>
    <p style="margin-top:22px"><a class="dgm" href="#/">Tamam</a></p>
    <p style="margin-top:34px"><button class="dgm ikinci" id="sifir">İlerlemeyi sıfırla</button>${D.kisiler.length > 1 ? ' <button class="dgm ikinci" id="sil">Bu kişiyi sil</button>' : ''}</p>
    <h2 style="margin-top:34px">Sesler nereden geliyor?</h2>
    <p class="not">Sureler: Mahmud Halil el-Husarî, öğretici (muallim) okuyuşu, everyayah.com. Kelimeler: Quran.com kelime kelime okuma. Harf adları: Elsanussi Mneina'nın kendi ses kaydı (MIT lisansı). Türkçe anlatımı telefonun kendi sesi okur; Arapça hiçbir zaman bilgisayar sesiyle okutulmaz.</p>
    <p class="not">Metin ve yazı tipi: Kral Fehd Mushaf Basım Kurumu (Hafs), @quran.ws/text. Tecvid işaretleri: @quran.ws/tajweed. Meal: quran-cloud paketi.</p>
    <p class="not">Uygulamada reklam, üyelik ve takip yoktur. İlerlemen yalnızca bu telefonda durur.</p></main>`
    $('#ad').oninput = e => { k.ad = e.target.value; kaydet() }
    $$('[data-r]').forEach(b => b.onclick = () => { k.renk = b.dataset.r; kaydet(); $$('[data-r]').forEach(x => x.setAttribute('aria-pressed', x === b)) })
    $('#buyuk').onchange = e => { k.buyuk = e.target.checked; kaydet(); boyut() }
    $('#cocuk').onchange = e => { k.cocuk = e.target.checked; kaydet() }
    const iki = (d, soru, is) => { if (d) d.onclick = () => { if (d.dataset.e) return is(); d.dataset.e = 1; d.textContent = soru } }
    iki($('#sifir'), 'Emin misin? Tekrar dokun', () => { k.bitti = {}; kaydet(); bildir('İlerleme sıfırlandı'); ayar() })
    iki($('#sil'), 'Silinsin mi? Tekrar dokun', () => { D.kisiler = D.kisiler.filter(x => x !== k); D.aktif = null; kaydet(); git('/'); ciz() })
  }
  const boyut = () => document.body.classList.toggle('buyuk', !!(kisi() && kisi().buyuk))

  // ---------- ana sayfa ----------
  const DERS = UNITELER.flatMap(u => u.dersler)
  const dersAd = d => d.ad || HARFLER.slice(d.bas, d.bas + 4).map(h => h.ad).join(', ')
  const dersAr = d => d.tur === 'harf' ? HARFLER.slice(d.bas, d.bas + 4).map(h => h.h).join(' ') : d.isaret || { benzer: 'س ص ث', sekil: 'ع ـعـ ـع', hsinav: 'بَ بِ بُ', kelime: d.liste && VERI.kelimeler[d.liste][d.id === 'oku' ? 6 : 1][0] }[d.tur]
  function ana() {
    const k = kisi(), sirada = DERS.find(d => !k.bitti[d.id]), n = DERS.filter(d => k.bitti[d.id]).length
    app.innerHTML = `<header class="ust ana"><div class="ic"><a class="kisi" href="#/kisiler" aria-label="Kişi değiştir">${yuz(k)}${esc(k.ad)}</a>
      <div><h1>${n ? 'Kaldığın yerden devam' : 'Haydi başlayalım'}</h1><p>${DERS.length} dersten ${n} tanesi bitti</p></div>
      <a class="dgm" href="#/${sirada ? 'ders/' + sirada.id : 'sureler'}">${ik('cal')}${sirada ? 'Derse gir' : 'Surelere geç'}</a></div>${lale}</header>
    <main class="kap" style="padding-top:0">${UNITELER.map(u => `<section class="unite"><h2>${u.ad}</h2><p>${u.alt}</p><div class="dersler">${u.dersler.map(d => {
      const y = k.bitti[d.id]; return `<a class="ders${y ? ' bitti' : ''}${d === sirada ? ' sirada' : ''}" href="#/ders/${d.id}"><span class="ar" lang="ar">${dersAr(d)}</span><b>${dersAd(d)}</b>${y ? yildizlar(y) : ''}</a>`
    }).join('')}</div></section>`).join('')}
    <section class="unite"><p><a class="dgm ikinci" href="#/ayar">Ayarlar ve kaynaklar</a></p></section></main>` + alt('')
  }

  // ---------- sınav ----------
  // sorular: [{ses, soru, secenek:[{html,dogru,ses?}], kel}]
  function sinav(ders, sorular, basla) {
    let i = 0, hata = 0; const kap = $('main')
    const sor = () => {
      const s = sorular[i]; let kilit = false, ilk = true
      kap.innerHTML = `<div class="cubuk"><i style="width:${i / sorular.length * 100}%"></i></div><div class="soru"><h2>${s.soru}</h2>${s.gor || ''}${s.ses ? `<button class="dgm" id="dinle">${ik('ses')}Dinle</button>` : ''}</div>
        <div class="dortlu">${s.secenek.map((c, j) => `<button class="sec${s.kel ? ' kel' : ''}" data-j="${j}">${c.html}</button>`).join('')}</div>`
      const dinle = () => Ses.cal(s.ses)
      if (s.ses) { $('#dinle').onclick = dinle; if (kisi().cocuk && i === 0) setTimeout(dinle, 300); else dinle() }
      $$('.sec', kap).forEach(b => b.onclick = async () => {
        if (kilit) return; const c = s.secenek[b.dataset.j]
        if (!c.dogru) { b.classList.add('yanlis'); b.disabled = true; if (ilk) { hata++; ilk = false } Ses.tin(false); if (s.ses) setTimeout(() => !kilit && b.isConnected && dinle(), 350); return }
        kilit = true; b.classList.add('dogru'); Ses.tin(true)
        await new Promise(r => setTimeout(r, 420)); if (!b.isConnected) return
        await Promise.race([Ses.cal(s.sonra || s.ses), new Promise(r => setTimeout(r, 4000))]); if (!b.isConnected) return
        ++i < sorular.length ? sor() : son()
      })
    }
    const son = () => {
      Ses.dur(); const y = hata <= 1 ? 3 : hata <= sorular.length / 2 ? 2 : 1; bitir(ders.id, y)
      const s = DERS[DERS.indexOf(ders) + 1]
      kap.innerHTML = `<div class="son"><svg class="lale" aria-hidden="true"><use href="#lale"/></svg>${yildizlar(y)}<h2>${y === 3 ? 'Maşallah!' : 'Aferin!'}</h2><p>${hata ? `${sorular.length} sorudan ${sorular.length - hata} tanesini ilk seferde bildin.` : 'Hepsini ilk seferde bildin.'}</p>
        <div class="sirali">${s ? `<a class="dgm" href="#/ders/${s.id}">Sonraki ders</a>` : '<a class="dgm" href="#/sureler">Surelere geç</a>'}<button class="dgm ikinci" id="tek">Tekrar çalış</button></div></div>`
      $('#tek').onclick = basla; cocukAnlat(y === 3 ? 'Maşallah, çok güzel!' : 'Aferin, bitirdin!')
    }
    sor()
  }
  const harfSec = (h, digerleri) => karistir([h, ...karistir(digerleri.filter(x => x !== h)).slice(0, 3)]).map(x => ({ html: `<span class="ar">${x.h}</span>`, dogru: x === h }))
  const kelimeSinav = liste => karistir(liste).slice(0, 6).map(w => ({ soru: 'Hangi kelimeyi duydun?', ses: Ses.kelime(w[1]), kel: 1, secenek: karistir([w, ...karistir(liste.filter(x => x !== w)).slice(0, 3)]).map(x => ({ html: `<span class="ar">${x[0]}</span>`, dogru: x === w })) }))
  const HR = { ustun: '\u064E', esre: '\u0650', otre: '\u064F' }, HAD = { ustun: 'Üstün', esre: 'Esre', otre: 'Ötre' }
  const harekeSinav = turler => karistir(karistir(turler.flatMap(t => VERI.hareke[t].filter(x => x[3] === undefined).map(x => [t, x]))).slice(0, 8)).map(([t, x]) => {
    const h = x[0][0]
    return { soru: 'Kelime hangi heceyle başlıyor?', ses: Ses.kelime(x[2]), kel: 1, secenek: karistir(Object.keys(HR)).map(k => ({ html: `<span><span class="ar">${(h === 'أ' || h === 'إ' ? (k === 'esre' ? 'إ' : 'أ') : h) + HR[k]}</span><br><small>${HAD[k]}</small></span>`, dogru: k === t })) }
  })

  // ---------- dersler ----------
  function ders(id) {
    const d = DERS.find(x => x.id === id); if (!d) return git('/')
    app.innerHTML = ust(dersAd(d), '#/') + '<main class="kap"></main>'; const kap = $('main')
    const basla = () => { Ses.dur(); T[d.tur](d, kap, basla); scrollTo(0, 0) }
    basla()
  }
  const harfKart = h => `<button class="dev" id="dev" aria-label="${h.ad} harfini dinle"><span class="ar" lang="ar">${h.h}</span><span class="bas">${h.ad}${ik('ses')}</span></button>
    <div class="etk"><span>${h.yer}</span>${h.kalin ? '<span class="kln">Kalın harf</span>' : ''}</div>${anlatKutu(h.tarif)}`
  const T = {
    harf(d, kap, basla) {
      const hs = HARFLER.slice(d.bas, d.bas + 4); let i = 0
      const goster = () => {
        const h = hs[i], el = VERI.hareke.ustun[HARFLER.indexOf(h)]
        kap.innerHTML = `<div class="cubuk"><i style="width:${i / 4 * 60}%"></i></div>${harfKart(h)}${i === 0 && d.bas === 0 ? '<p class="not">Kayıtta harf adları Arapça söylenir: elif için “elifun”, be için “bâun” duyarsın. Sondaki “un” harfin adına ait değildir.</p>' : ''}
          <div class="sirali"><button class="dgm ikinci" id="ornek">${ik('ses')}<span>Kelimede<br><span class="ar orn">${boyaBas(el)}</span></span></button><button class="dgm ikinci" id="kayit">${ik('mik')}<span> Kendini dinle</span></button></div>
          <div class="sirali">${i ? `<button class="dgm ikinci" id="onc">Önceki</button>` : ''}<button class="dgm" id="son">${i < 3 ? 'Sonraki harf' : 'Şimdi sen bul'}</button></div>`
        const dev = $('#dev'), cal = () => calIsaretle(dev, h.ses)
        dev.onclick = cal; $('#ornek').onclick = () => Ses.cal(Ses.kelime(el[2])); kayitDugmesi($("#kayit"), () => Ses.cal(h.ses))
        if (i) $('#onc').onclick = () => { i--; goster() }
        $('#son').onclick = () => { if (++i < 4) goster(); else sinav(d, [...karistir(hs), ...karistir(hs), ...karistir(HARFLER.slice(0, d.bas)).slice(0, 2)].map(h => ({ soru: 'Hangi harfi duydun?', ses: h.ses, secenek: harfSec(h, hs.includes(h) ? hs : HARFLER.slice(0, d.bas + 4)) })), basla) }
        cal(); scrollTo(0, 0)
      }
      goster()
    },
    benzer(d, kap, basla) {
      const g = d.gruplar.map(s => [...s].map(c => HARFLER.find(h => h.h === c)))
      const m = 'Bu harflerin sesleri birbirine yakındır. Sırayla dokun ve aradaki farkı dinle.'
      kap.innerHTML = anlatKutu(m) + g.map(x => `<div class="dortlu" style="grid-template-columns:repeat(${x.length},minmax(0,1fr))">${x.map(h => `<button class="sec" data-s="${h.ses}"><span><span class="ar">${h.h}</span><br>${h.ad}</span></button>`).join('')}</div>`).join('') + '<div class="sirali"><button class="dgm" id="son">Şimdi sen bul</button></div>'
      $$('[data-s]').forEach(b => b.onclick = () => calIsaretle(b, b.dataset.s)); cocukAnlat(m)
      $('#son').onclick = () => sinav(d, karistir(g.flatMap(x => karistir(x).slice(0, 2).map(h => ({ soru: 'Hangi harfi duydun?', ses: h.ses, secenek: karistir(x).map(y => ({ html: `<span class="ar">${y.h}</span>`, dogru: y === h })) })))).slice(0, 10), basla)
    },
    sekil(d, kap, basla) {
      const m = 'Arapça sağdan sola yazılır ve harfler birbirine bağlanır. Harfin başta, ortada ve sonda şekli biraz değişir. Kırmızı yazılan altı harf kendinden sonrakine bağlanmaz.'
      const bag = h => !AYRIK.includes(h.h), sek = h => [h.h, bag(h) ? h.h + Z : h.h, bag(h) ? Z + h.h + Z : Z + h.h, Z + h.h]
      kap.innerHTML = anlatKutu(m) + `<table class="sekiller"><thead><tr><th>Sonda</th><th>Ortada</th><th>Başta</th><th>Yalnız</th></tr></thead><tbody>${HARFLER.map((h, i) => `<tr>${sek(h).reverse().map(s => `<td><button class="ar${bag(h) ? '' : ' vur'}" data-i="${i}" aria-label="${h.ad}">${s}</button></td>`).join('')}</tr>`).join('')}</tbody></table><div class="sirali"><button class="dgm" id="son">Şimdi sen bul</button></div>`
      $$('[data-i]').forEach(b => b.onclick = () => Ses.cal(HARFLER[b.dataset.i].ses)); cocukAnlat(m)
      $('#son').onclick = () => sinav(d, karistir(HARFLER.filter(bag)).slice(0, 8).map(h => ({ soru: 'Bu hangi harf?', gor: `<div class="ar buy">${sek(h)[1 + (Math.random() * 3 | 0)]}</div>`, sonra: h.ses, secenek: harfSec(h, HARFLER) })), basla)
    },
    hareke(d, kap, basla) {
      const l = VERI.hareke[d.id]
      kap.innerHTML = `<div class="ar buy">${d.isaret}</div>${anlatKutu(d.tarif)}<p class="not">Karta dokun, kelimeyi dinle. Kırmızı hece, harfin bu harekeyle okunuşudur.</p><div class="kart">${l.map((x, i) => `<button class="sec" data-i="${i}"><span><span class="ar vur" style="font-size:2.9rem">${x[0]}</span><br><span class="ar" style="font-size:1.9rem">${boyaBas(x)}</span></span></button>`).join('')}</div><div class="sirali"><button class="dgm" id="son">Şimdi sen bul</button></div>`
      $$('[data-i]').forEach(b => b.onclick = () => calIsaretle(b, Ses.kelime(l[b.dataset.i][2]))); cocukAnlat(d.tarif)
      $('#son').onclick = () => sinav(d, d.id === 'ustun' ? kelimeSinav(l.map(x => [x[1], x[2]])) : harekeSinav(d.id === 'esre' ? ['ustun', 'esre'] : ['ustun', 'esre', 'otre']), basla)
    },
    hsinav(d, kap, basla) { sinav(d, harekeSinav(['ustun', 'esre', 'otre']), basla) },
    kelime(d, kap, basla) {
      const l = VERI.kelimeler[d.liste]
      kap.innerHTML = (d.isaret ? `<div class="ar buy">${d.isaret}</div>` : '') + anlatKutu(d.tarif) + `<div class="kart">${l.map((w, i) => `<button class="sec" data-i="${i}"><span class="ar">${boya(w[0], d.liste)}</span></button>`).join('')}</div><div class="sirali"><button class="dgm" id="son">Şimdi sen bul</button></div>`
      $$('[data-i]').forEach(b => b.onclick = () => calIsaretle(b, Ses.kelime(l[b.dataset.i][1]))); cocukAnlat(d.tarif)
      $('#son').onclick = () => sinav(d, kelimeSinav(l), basla)
    },
  }

  // ---------- harf tablosu ----------
  function harfler() {
    app.innerHTML = ust('Harfler', '#/') + `<main class="kap"><div class="kart" style="direction:rtl;grid-template-columns:repeat(auto-fill,minmax(5.2em,1fr))">${HARFLER.map((h, i) => `<button class="sec" data-i="${i}"><span dir="ltr"><span class="ar">${h.h}</span><small>${h.ad}</small></span></button>`).join('')}</div></main>` + alt('harfler')
    $$('[data-i]').forEach(b => b.onclick = () => { const h = HARFLER[b.dataset.i]; tabaka(harfKart(h)); $('#dev').onclick = () => Ses.cal(h.ses); Ses.cal(h.ses) })
  }
  function tabaka(html) { const t = $('#tabaka'); t.innerHTML = `<div role="dialog" aria-modal="true">${html}<div class="sirali"><button class="dgm ikinci" id="kapat">Kapat</button></div></div>`; t.hidden = false; $('#kapat').onclick = kapat; $('#kapat').focus({ preventScroll: true }) }
  function kapat() { const t = $('#tabaka'); if (t.hidden) return false; t.hidden = true; t.innerHTML = ''; Ses.dur(); return true }
  $('#tabaka').onclick = e => { if (e.target.id === 'tabaka') kapat() }
  addEventListener('keydown', e => { if (e.key === 'Escape') kapat() })

  // ---------- sureler ----------
  const kelHtml = (w, ek = '') => `<span class="k${ek}">${typeof w[0] === 'string' ? w[0] : w[0].map(([m, r]) => r ? `<span class="${r}">${m}</span>` : m).join('')}</span>`
  const duz = w => typeof w[0] === 'string' ? w[0] : w[0].map(x => x[0]).join('')
  function sureler() {
    const k = kisi()
    app.innerHTML = ust('Sureler', '#/') + `<main class="kap"><p>Kolaydan zora sıralı. Fâtiha'dan başla.</p><div class="liste">${VERI.sureler.map(s => `<a class="satir" href="#/sure/${s.id}"><span class="bas">${s.ad}<small>${s.ay.length} ayet${k.bitti['s' + s.id] ? ', ezberlendi' : ''}</small></span>${k.bitti['s' + s.id] ? '<span class="yl"><svg><use href="#yildiz"/></svg></span>' : ''}<span class="ar" lang="ar">${s.ar}</span></a>`).join('')}</div></main>` + alt('sureler')
  }
  function sure(id, odak) {
    const s = VERI.sureler.find(x => x.id === id); if (!s) return git('/sureler')
    const A = D.sure, bes = id !== '1' && id !== 'kursi'
    const ay = (bes ? [{ k: '1:1', w: VERI.besmele, bes: 1 }] : []).concat(s.ay)
    let mealler = ''
    app.innerHTML = ust(s.ad, '#/sureler') + `<main class="kap" style="padding-bottom:210px">
      <div class="ayar"><button class="cip" data-a="tekrar"></button><button class="cip" data-a="ara">Ben de okuyayım</button><button class="cip" data-a="hiz">Yavaş</button><button class="cip" data-a="renk">Tecvid renkleri</button><button class="cip" data-a="meal">Meal</button></div>
      <div class="lej">${Object.entries(RENKLER).map(([c, t]) => `<span style="color:var(--${c})">${t}</span>`).join('')}</div>
      <div id="ayetler">${ay.map((a, i) => { const m = a.m && a.m !== mealler ? (mealler = a.m) : ''; const no = a.k.split(':')[1]
        return `<div class="ayet" data-i="${i}"><div class="ar" lang="ar">${a.w.map((w, j) => kelHtml(w).replace('<span', `<span data-j="${j}"`)).join(' ')} ${a.bes ? '' : `<button class="no" data-no="${i}" aria-label="${no}. ayeti dinle">${no}</button>`}</div>${m ? `<p class="meal">${esc(m)}</p>` : ''}</div>` }).join('')}</div>
      <div class="sirali"><button class="dgm" id="ezber"></button></div><p class="not">Bir kelimeye dokunursan tek başına dinler, tecvidini görürsün. Ayet numarasına dokunursan oradan başlar.${id === '96' ? ' Son ayet secde ayetidir; okuyan ve dinleyen tilavet secdesi yapar.' : ''}</p></main>
      <div class="oynat"><p id="durum" aria-live="polite"></p><div><button class="yv" id="kayit" aria-label="Kendini dinle">${ik('mik')}<span hidden></span></button><button class="yv" id="onc" aria-label="Önceki ayet">${ik('geri')}</button><button class="yv ana2" id="cd" aria-label="Dinle">${ik('cal')}</button><button class="yv" id="snr" aria-label="Sonraki ayet">${ik('ileri')}</button><button class="yv" id="bas" aria-label="Baştan dinle" style="font-weight:800">Baş</button></div></div>`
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
    $('#cd').onclick = () => calan ? dur() : oynat(); $('#onc').onclick = () => adim(-1); $('#snr').onclick = () => adim(1); $('#bas').onclick = () => { Ses.dur(); i = 0; oynat() }
    $('#ayetler').onclick = e => {
      const n = e.target.closest('[data-no]'); if (n) { i = +n.dataset.no; Ses.dur(); return oynat() }
      const k = e.target.closest('.k'); if (!k) return
      dur(); const a = ay[+k.closest('.ayet').dataset.i], w = a.w[+k.dataset.j], r = w[1].filter(x => TECVID[x])
      tabaka(`<button class="dev" id="dev"><span class="ar renkli" style="font-size:3.6rem">${kelHtml(w)}</span><span class="bas" style="font-size:1.2em">Dinle${ik('ses')}</span></button>${r.map(x => `<h3${TECVID[x].renk ? ` style="color:var(--${TECVID[x].renk})"` : ''}>${TECVID[x].ad}</h3>${anlatKutu(TECVID[x].tarif)}`).join('') || '<p style="margin-top:14px">Bu kelimede ayrı bir tecvid kuralı yok.</p>'}`)
      const c = () => Ses.cal(Ses.kelime(a.k + ':' + (+k.dataset.j + 1))); $('#dev').onclick = c; c()
    }
    const mik = $("#kayit"); kayitDugmesi(mik, () => Ses.cal(Ses.ayet(ay[i].k)))
    const m0 = mik.onclick; if (m0) mik.onclick = async () => { if (calan) dur(); sec(true); const oku = !Ses.kayit.suruyor(); durum(oku ? 'Oku, bitince mikrofona dokun' : ad()); await m0() }
    const ayarla = () => {
      $('#ayetler').classList.toggle('renkli', A.renk); $('.lej').hidden = !A.renk; $$('.meal').forEach(x => x.hidden = !A.meal)
      const p = { tekrar: A.tekrar > 1, ara: A.ara, hiz: A.hiz < 1, renk: A.renk, meal: A.meal }
      $$('[data-a]').forEach(b => { b.setAttribute('aria-pressed', p[b.dataset.a]); if (b.dataset.a === 'tekrar') b.textContent = A.tekrar > 1 ? `${A.tekrar} kere tekrar` : 'Tekrar et' })
      const e = kisi().bitti['s' + id]; $('#ezber').textContent = e ? 'Ezberlendi, işareti kaldır' : 'Bu sureyi ezberledim'
    }
    $$('[data-a]').forEach(b => b.onclick = () => { const a = b.dataset.a; if (a === 'tekrar') A.tekrar = { 1: 3, 3: 5, 5: 10 }[A.tekrar] || 1; else if (a === 'hiz') { A.hiz = A.hiz < 1 ? 1 : .8; Ses.el.playbackRate = A.hiz } else A[a] = !A[a]; kaydet(); ayarla() })
    $('#ezber').onclick = () => { const k = kisi().bitti; if (k['s' + id]) delete k['s' + id]; else { k['s' + id] = 3; bildir('Maşallah! Allah kabul etsin.'); Ses.tin(true) } kaydet(); ayarla() }
    ayarla(); durum(ad())
    if (odak) { const [a, j] = odak.split('.'); i = ay.findIndex(x => x.k.split(':')[1] === a && !x.bes); if (i < 0) i = 0; else { sec(true); const w = $(`.ayet[data-i="${i}"] [data-j="${j}"]`); if (w) w.classList.add('odak') } durum(ad()) }
    return dur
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
    $('#ogr').onclick = () => { bitir('t' + t, 3); Ses.tin(true); git('/tecvid') }; cocukAnlat(K.tarif)
  }

  // ---------- yönlendirme ----------
  let temizle
  function ciz() {
    if (temizle) temizle(); temizle = null; Ses.dur(); if (Ses.kayit.suruyor()) Ses.kayit.bitir(); kapat(); boyut()
    const [a, b, c] = location.hash.replace(/^#\/?/, '').split('/'); scrollTo(0, 0)
    if (!kisi() || a === 'kisiler') return kisiler()
    if (a === 'sure') temizle = sure(b, c)
    else ({ '': ana, ayar, ders: () => ders(b), sureler, harfler, tecvid: () => b ? tecvidDers(b) : tecvid() }[a] || ana)()
  }
  addEventListener('hashchange', ciz)
  document.addEventListener('visibilitychange', () => { if (document.hidden && Ses.kayit.suruyor()) Ses.kayit.bitir() })
  // Android geri tuşu: açık pencere varsa onu kapatır (true), yoksa uygulama kendi geri gider
  window.geriTusu = () => kapat()
  ciz()
  if ('serviceWorker' in navigator && /^http/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { })
})()
