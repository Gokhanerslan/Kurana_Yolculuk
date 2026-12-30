// Namaz anlatımı (Hanefî). Adımlar Diyanet Namaz Portalı "Namaz Kılınışı" ve İslam ve İhsan "Beş Vakit Namazın Kılınışı"
// (Erkam, İslam İlmihali) sayfalarıyla karşılaştırıldı. Cümleler ve çizimler bu uygulama için hazırlandı.
window.Namaz = (() => {
  // tur: farz | sunnet (müekked) | gayri (gayr-i müekked) | vitir
  const V = (id, ad, zaman, kilinan) => ({ id, ad, zaman, kilinan: kilinan.map(([n, ad2, rekat, tur]) => ({ ad: ad2, rekat, tur, niyet: n })) })
  const VAKITLER = [
    V('sabah', 'Sabah', 'Tan yeri ağarınca başlar, güneş doğunca biter.', [['bugünkü sabah namazının sünnetini', 'Sünnet', 2, 'sunnet'], ['bugünkü sabah namazının farzını', 'Farz', 2, 'farz']]),
    V('ogle', 'Öğle', 'Güneş tepe noktasını geçince başlar, ikindi vaktine kadar sürer.', [['bugünkü öğle namazının ilk sünnetini', 'İlk sünnet', 4, 'sunnet'], ['bugünkü öğle namazının farzını', 'Farz', 4, 'farz'], ['bugünkü öğle namazının son sünnetini', 'Son sünnet', 2, 'sunnet']]),
    V('ikindi', 'İkindi', 'Öğle vakti çıkınca başlar, güneş batınca biter.', [['bugünkü ikindi namazının sünnetini', 'Sünnet', 4, 'gayri'], ['bugünkü ikindi namazının farzını', 'Farz', 4, 'farz']]),
    V('aksam', 'Akşam', 'Güneş batınca başlar, batıdaki kızıllık kaybolunca biter.', [['bugünkü akşam namazının farzını', 'Farz', 3, 'farz'], ['bugünkü akşam namazının sünnetini', 'Sünnet', 2, 'sunnet']]),
    V('yatsi', 'Yatsı', 'Kızıllık kaybolunca başlar, tan yeri ağarana kadar sürer.', [['bu gecenin yatsı namazının sünnetini', 'İlk sünnet', 4, 'gayri'], ['bu gecenin yatsı namazının farzını', 'Farz', 4, 'farz'], ['bu gecenin yatsı namazının son sünnetini', 'Son sünnet', 2, 'sunnet'], ['bu gecenin vitir namazını', 'Vitir', 3, 'vitir']]),
  ]
  const SIRA = ['', 'Birinci', 'İkinci', 'Üçüncü', 'Dördüncü']
  // Mushaf sırasıyla, kısa sureler: sonraki rekâtta sonraki sure
  const ORNEK = ['', '108', '112', '113', '114']

  /** Her adım: {rekat, ad, tarif, poz:[…], yakin, oku:[{dua|sure, kac}]}. tarif içinde Arapça geçmez: telefon sesi onu okur. */
  function adimlar(n, kadin) {
    const l = [], e = (erkek, k) => kadin ? k : erkek, son = n.rekat
    let r = 1; const ek = (ad, tarif, poz, oku = [], yakin) => l.push({ rekat: r, ad, tarif, poz, oku, yakin })
    const secde = ikinci => ek(ikinci ? 'İkinci secde' : 'Secde',
      ikinci ? 'Tekbir alıp yeniden secdeye var. Tesbihi yine üç kere söyle.'
        : 'Tekbir alarak secdeye var. Önce dizlerini, sonra ellerini, sonra alnını ve burnunu yere koy. Başın iki elinin arasında olsun. ' + e('Dirseklerini yerden kaldır, yanlarından uzak tut.', 'Kollarını yanlarına bitişik tut.') + ' Ayakların yerden kalkmasın.',
      ikinci ? ['secde'] : ['diz', 'secde'], [{ dua: 'tekbir' }, { dua: 'ala', kac: 3 }])
    ek('Niyet', `Kıbleye dön, ayakta dur ve niyet et: “Niyet ettim Allah rızası için ${n.niyet} kılmaya.”` + (n.tur === 'farz' ? e(' Farzdan önce kamet getirilir.', '') : ''), ['ayakta'])
    ek('Başlangıç tekbiri', 'Avuç içlerin kıbleye baksın, ' + e('başparmakların kulak yumuşağı hizasına gelecek şekilde ellerini kaldır.', 'parmak uçların omuz hizasına gelecek şekilde ellerini kaldır.') + ' Tekbir al.', ['tekbir'], [{ dua: 'tekbir' }], 'tekbir')
    ek('Eller bağlanır', e('Sağ elini sol elinin üstüne koy, başparmağın ve serçe parmağınla bileğini kavra. Ellerini göbeğinin altında tut.', 'Sağ elini sol elinin üstüne koy, ellerini göğsünün üstünde tut. Bileğini kavrama.') + ' Secde edeceğin yere bak ve Sübhâneke’yi oku.', ['kiyam'], [{ dua: 'subhaneke' }], 'bagli')
    for (; r <= son; r++) {
      const sure = n.tur !== 'farz' || r <= 2, bastan = r === 1 || (r === 3 && n.tur === 'gayri')
      if (r > 1) ek(`${SIRA[r]} rekâta kalkış`, 'Tekbir alarak ayağa kalk. Önce başını, sonra ellerini, sonra dizlerini yerden kaldır. Ellerini yeniden bağla.' + (bastan ? ' Bu namazda burada yeniden Sübhâneke okunur.' : ''), ['diz', 'kiyam'], [{ dua: 'tekbir' }, ...(bastan ? [{ dua: 'subhaneke' }] : [])], 'bagli')
      ek('Fâtiha', (bastan ? 'Eûzü besmele çek, Fâtiha suresini oku.' : 'Besmele çek, Fâtiha suresini oku.') + ' Bitince âmin de.' + (sure ? '' : ' Farzın bu rekâtında başka sure okunmaz.'), ['kiyam'], [...(bastan ? [{ dua: 'euzu' }] : []), { sure: '1' }])
      if (sure) ek('Bir sure daha', 'Fâtiha’dan sonra besmele çekmeden bir sure oku. Bildiğin başka bir sureyi de okuyabilirsin.', ['kiyam'], [{ sure: ORNEK[r] }])
      if (n.tur === 'vitir' && r === 3) {
        ek('Kunut tekbiri', 'Rükûya gitmeden ellerini yeniden kaldır, tekbir al ve bağla.', ['tekbir', 'kiyam'], [{ dua: 'tekbir' }], 'tekbir')
        ek('Kunut duaları', 'Ellerin bağlıyken Kunut dualarını oku.', ['kiyam'], [{ dua: 'kunut1' }, { dua: 'kunut2' }], 'bagli')
      }
      ek('Rükû', 'Tekbir alarak eğil. ' + e('Dizlerini tut, parmakların açık olsun. Sırtını dümdüz yap, dizlerini bükme.', 'Ellerini dizlerinin üstüne koy, parmaklarını açma. Erkeklerden daha az eğil, dizlerini biraz bük.') + ' Ayaklarının üstüne bak.', ['ruku'], [{ dua: 'tekbir' }, { dua: 'azim', kac: 3 }])
      ek('Doğrulma', 'Birinci sözü söyleyerek doğrul. Ayakta dik durunca ikincisini söyle.', ['ayakta'], [{ dua: 'semi' }, { dua: 'hamd' }])
      secde(false)
      ek('Kısa oturuş', 'Tekbir alarak otur. ' + e('Sol ayağını yatırıp üstüne otur, sağ ayağını dik tut.', 'Ayaklarını sağ yanına çıkarıp otur.') + ' Bir tesbih söyleyecek kadar bekle.', ['otur'], [{ dua: 'tekbir' }])
      secde(true)
      if (r === 2 && son > 2) {
        ek('İlk oturuş', 'Tekbir alarak otur, ellerini uyluklarının üstüne koy ve Ettehiyyâtü’yü oku.' + (n.tur === 'gayri' ? '' : ' Başka dua eklemeden kalk.'), ['otur'], [{ dua: 'tekbir' }, { dua: 'tahiyyat' }])
        if (n.tur === 'gayri') ek('İlk oturuşta salavat', 'Bu sünnette ilk oturuşta salavatlar da okunur.', ['otur'], [{ dua: 'salli' }, { dua: 'barik' }])
      }
    }
    r = son
    ek('Son oturuş', 'Tekbir alarak otur. Ellerini uyluklarının üstüne koy, kucağına bak ve Ettehiyyâtü’yü oku.', ['otur'], [{ dua: 'tekbir' }, { dua: 'tahiyyat' }])
    ek('Salavatlar', 'Oturmaya devam et, salavatları oku.', ['otur'], [{ dua: 'salli' }, { dua: 'barik' }])
    ek('Rabbenâ duaları', 'Selamdan önce Rabbenâ dualarını oku.', ['otur'], [{ dua: 'rabbena' }, { dua: 'rabbenagfirli' }])
    ek('Sağa selam', 'Başını sağa çevir, omzuna bak ve selam ver.', ['selamsag'], [{ dua: 'selam' }], 'sag')
    ek('Sola selam', 'Başını sola çevir, omzuna bak ve selam ver. Namazın tamamlandı.', ['selamsol'], [{ dua: 'selam' }, ...(n.tur === 'farz' ? [{ dua: 'ente' }] : [])], 'sol')
    return l
  }

  // ---------- figür ----------
  // Yandan görünüş, sağa (kıbleye) dönük. h: kalça, açılar derece (0 sağ, 90 aşağı): g gövde, b boyun, u uyluk, a baldır, f ayak; d dirsek, e el.
  const U = { g: 58, b: 27, u: 44, a: 44, f: 17 }
  const E = { // erkek
    ayakta: { h: [150, 127], g: -90, b: -86, u: 90, a: 90, f: 0, d: [146, 103], e: [152, 135] },
    tekbir: { h: [150, 127], g: -90, b: -88, u: 90, a: 90, f: 0, d: [180, 80], e: [165, 52] },
    kiyam: { h: [150, 127], g: -90, b: -76, u: 90, a: 90, f: 0, d: [145, 101], e: [167, 121] },
    ruku: { h: [134, 128], g: 0, b: 4, u: 80, a: 80, f: 0, d: [168, 150], e: [146, 172] },
    diz: { h: [140, 171], g: -84, b: -70, u: 90, a: 188, f: 100, d: [146, 146], e: [156, 172] },
    secde: { h: [138, 171], g: 23, b: 30, r: 98, u: 88, a: 188, f: 100, d: [197, 206], e: [211, 221] },
    otur: { h: [130, 194], g: -86, b: -72, u: 25, a: 186, f: 108, d: [138, 170], e: [160, 196] },
  }
  const K = { // kadın: farklı olan duruşlar
    ...E,
    tekbir: { ...E.tekbir, d: [163, 97], e: [174, 68] },
    kiyam: { ...E.kiyam, d: [146, 99], e: [168, 88] },
    ruku: { h: [131, 134], g: -30, b: -16, u: 66, a: 95, f: 0, d: [167, 132], e: [150, 158] },
    secde: { h: [130, 180], g: 20, b: 18, r: 98, u: 53, a: 184, f: 170, d: [178, 214], e: [205, 221] },
    otur: { h: [130, 199], g: -86, b: -72, u: 19, a: 182, f: 176, d: [138, 173], e: [160, 199] },
  }
  // r: başın dönüşü; yazılmadıysa boyunla aynı yöne bakar
  for (const P of [E, K]) for (const p of Object.values(P)) if (p.r === undefined) p.r = p.b + 90
  for (const P of [E, K]) { P.selamsag = { ...P.otur, b: -86, r: 4 }; P.selamsol = P.selamsag }
  const YUZ = { selamsag: 1, selamsol: -1 }
  // Yakın görünüş (sağ el, sol el): önden bakarken kişinin sağı bizim solumuzdadır; selam arkadan gösterilir.
  const Y = (se, sd, oe, od, bas = 0) => ({ se, sd, oe, od, bas })
  const YAKIN = {
    e: { tekbir: Y([40, 40], [22, 72], [80, 40], [98, 72]), bagli: Y([64, 101], [28, 84], [55, 104], [92, 84]), sag: Y([44, 112], [30, 88], [76, 112], [90, 88], 1), sol: Y([44, 112], [30, 88], [76, 112], [90, 88], -1) },
    k: { tekbir: Y([34, 60], [27, 88], [86, 60], [93, 88]), bagli: Y([68, 77], [32, 92], [52, 82], [88, 92]) },
  }
  Object.assign(YAKIN.k, { sag: YAKIN.e.sag, sol: YAKIN.e.sol })

  const git = ([x, y], a, l) => [x + Math.cos(a * Math.PI / 180) * l, y + Math.sin(a * Math.PI / 180) * l]
  const n1 = v => Math.round(v * 10) / 10, yol = (...p) => 'M' + p.map(q => q.map(n1).join(' ')).join('L')
  const ara = (a, b, t) => typeof a === 'number' ? a + (b - a) * t : Array.isArray(a) ? a.map((x, i) => ara(x, b[i], t)) : Object.fromEntries(Object.keys(a).map(k => [k, ara(a[k], b[k], t)]))

  function ciz(p, kadin, yuz) {
    const omuz = git(p.h, p.g, U.g), bas = git(omuz, p.b, U.b), diz = git(p.h, p.u, U.u), bilek = git(diz, p.a, U.a), uc = git(bilek, p.f, U.f)
    const c = (d, w, sinif, ek = '') => `<path d="${d}" class="${sinif}" stroke-width="${w}"${ek}/>`
    const kol = dx => { const k = q => [q[0] + dx, q[1] + (dx ? -2 : 0)]; return c(yol(k(omuz), k(p.d), k(p.e)), 15, dx ? (kadin ? 'etek2' : 'giysi2') : 'kenar') + (dx ? '' : c(yol(omuz, p.d, p.e), 12, kadin ? 'etek kolu' : 'giysi')) + `<circle cx="${n1(k(p.e)[0])}" cy="${n1(k(p.e)[1])}" r="6" class="ten${dx ? ' uzak' : ''}"/>` }
    const ayak = c(yol(bilek, uc), 9, 'ten')
    const don = n1(p.r), bx = n1(bas[0]), by = n1(bas[1])
    // Baş: yüz ayrıntısı çizilmez, yalnız burun yönü gösterir
    const cephe = yuz ? '' : '<path d="M13 -3l6 5-6 3z" class="ten"/>'
    const kafa = kadin
      ? `<g transform="translate(${bx} ${by}) rotate(${don})">${cephe}<circle r="17" class="ortu"/>${yuz < 0 ? '' : yuz > 0 ? '<ellipse cx="0" cy="1" rx="9.500" ry="11" class="ten"/>' : '<path d="M8 -12a14 14 0 0 1 3 23q-6 -4 -6 -12t3 -11z" class="ten"/>'}</g>`
      : `<g transform="translate(${bx} ${by}) rotate(${don})">${cephe}<circle r="15" class="${yuz < 0 ? 'sac' : 'ten'}"/>${yuz ? '' : '<path d="M-15 0a15 15 0 0 1 9 -13.700q3 9 -2 14.700t-3 9a15 15 0 0 1 -4 -10z" class="sac"/>'}<path d="M-15.500 -3.500a15.500 15.500 0 0 1 31 0z" class="takke"/></g>`
    const boyun = c(yol(omuz, bas), kadin ? 22 : 11, kadin ? 'ortu cizgi' : 'ten cizgi')
    const govde = c(yol(p.h, git(p.h, p.g, U.g - 6)), 27, 'giysi')
    if (kadin) { // uzun elbise: kalça, diz ve bilek arasını kapatır
      const etek = `<path d="${yol(p.h, diz, bilek)}Z" class="etek" stroke-width="29"/>`
      return kol(7) + ayak + etek + c(yol(p.h, git(p.h, p.g, U.g - 6)), 27, 'etek') + boyun + kafa + kol(0)
    }
    const bacak = (dx, s) => { const k = q => [q[0] + dx, q[1]]; return c(yol(k(p.h), k(diz), k(bilek)), 19, s) }
    return kol(7) + bacak(-4, 'etek2') + ayak + bacak(0, 'etek') + govde + boyun + kafa + kol(0)
  }
  function cizYakin(y, kadin, arkadan) {
    const kol = (o, d, e) => `<path d="${yol(o, d, e)}" class="kenar" stroke-width="18"/><path d="${yol(o, d, e)}" class="${kadin ? 'etek kolu' : 'giysi'}" stroke-width="15"/><circle cx="${n1(e[0])}" cy="${n1(e[1])}" r="7.500" class="ten"/>`
    const b = y.bas, ten = arkadan ? '' : kadin ? '<ellipse cx="60" cy="33" rx="11" ry="13" class="ten"/>' : ''
    const yan = arkadan && b ? `<path d="M${n1(60 + b * 15)} 29l${n1(b * 8)} 5l${n1(-b * 8)} 4z" class="ten"/><path d="M60 16a18 18 0 0 ${b > 0 ? 1 : 0} 0 36q${n1(b * 7)} -18 0 -36z" class="ten" transform="translate(${n1(b * 3)} 0)"/>` : ''
    return `<path d="M60 48L60 56" class="ten cizgi" stroke-width="14"/><path d="M42 66L78 66L78 128L42 128Z" class="${kadin ? 'etek' : 'giysi dolu'}" stroke-width="22"/>`
      + (kadin ? `<path d="M60 34L60 56" class="ortu cizgi" stroke-width="38"/><circle cx="60" cy="33" r="20" class="ortu"/>${ten}${yan}` : `<circle cx="60" cy="34" r="18" class="${arkadan ? 'sac' : 'ten'}"/>${yan}<path d="M41.500 28a18.500 17 0 0 1 37 0z" class="takke"/>`)
      + (arkadan ? '' : kol([82, 62], y.od, y.oe) + kol([38, 62], y.sd, y.se)) // sağ el üstte
  }

  /** Sahneyi kurar; oynat(adim, aninda) duruşlar arasında yumuşak geçer. */
  function figur(kap, kadin) {
    kap.innerHTML = `<svg viewBox="36 8 252 236" class="sahne" role="img" aria-label="Duruşu gösteren çizim">
      <path d="M176 232V96q0 -46 42 -68q42 22 42 68V232Z" class="mihrap"/><path d="M190 232V104q0 -36 28 -54q28 18 28 54V232Z" class="mihrap2"/>
      <use href="#lale" x="203" y="112" width="30" height="45"/>
      <path d="M52 226H268L276 238H44Z" class="seccade"/><path d="M66 229.500H254L258 234.500H62Z" class="seccade2"/><g class="kisi2"></g></svg>
      <figure hidden><svg viewBox="0 0 120 120" aria-hidden="true"></svg><figcaption></figcaption></figure>`
    const g = kap.querySelector('.kisi2'), f = kap.querySelector('figure'), P = kadin ? K : E
    let su = P.ayakta, yk = null, tur = 0
    const goster = (p, y) => { su = p; g.innerHTML = ciz(p, kadin, y) }
    const sakin = () => matchMedia('(prefers-reduced-motion:reduce)').matches
    async function oynat(a, bas) {
      const b = ++tur, svg = f.firstChild
      f.hidden = !a.yakin
      if (a.yakin) {
        const hedef = YAKIN[kadin ? 'k' : 'e'][a.yakin], arka = !!hedef.bas; f.lastChild.textContent = arka ? 'Arkadan' : 'Önden'
        const ilk = yk && !arka && !yk.bas ? yk : arka ? { ...hedef, bas: 0 } : Y([44, 112], [30, 88], [76, 112], [90, 88]); yk = hedef
        gec(t => { svg.innerHTML = cizYakin(ara(ilk, hedef, t), kadin, arka) }, b)
      }
      if (bas) goster(P[bas], 0)
      for (const ad of a.poz) { const h = P[ad], i = su; await gec(t => goster(ara(i, h, t), t > .5 ? YUZ[ad] || 0 : 0), b); if (b !== tur) return false; if (!sakin()) await new Promise(r => setTimeout(r, 180)); if (b !== tur) return false }
      return true
    }
    function gec(is, b) {
      if (sakin()) { is(1); return Promise.resolve() }
      return new Promise(r => { const t0 = performance.now(); const k = t => { if (b !== tur || !kap.isConnected) return r(); const x = Math.min(1, Math.max(0, (t - t0) / 950)); is(x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2); x < 1 ? requestAnimationFrame(k) : r() }; requestAnimationFrame(k) })
    }
    goster(su, 0)
    return { oynat, dur() { tur++ } }
  }
  const pozlar = () => ({ E, K })
  return { VAKITLER, SIRA, adimlar, figur, ciz, cizYakin, YAKIN, pozlar }
})()
