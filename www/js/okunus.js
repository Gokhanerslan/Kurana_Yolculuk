// Arapça metnin Türkçe harflerle okunuşu. Elle yazılmaz: harekelerden kurallarla çıkar, tools/test_okunus.cjs iki ayrı kaynakla karşılaştırır.
// Yazım Türkiye'de yaygın olan biçimdir: kalın harflerden sonra a/ı/u, incelerden sonra e/i/ü; uzun sesler şapkalı.
window.Okunus = (() => {
  const U = { 'ب': 'b', 'ت': 't', 'ث': 's', 'ج': 'c', 'ح': 'h', 'خ': 'h', 'د': 'd', 'ذ': 'z', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'ş', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': '\'', 'غ': 'ğ', 'ف': 'f', 'ق': 'k', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'ة': 't', 'و': 'v', 'ي': 'y' }
  const HMZ = 'ءأإؤئ', KALIN = 'خصضطظغقحع', DIS = 'خصضطظغق'
  const FAT = '\u064E', KES = '\u0650', DAM = '\u064F', SED = '\u0651', HANCER = '\u0670'
  const TEN = { '\u064B': FAT, '\u08F0': FAT, '\u064D': KES, '\u08F2': KES, '\u064C': DAM, '\u08F1': DAM }
  const cipla = w => w.replace(/[\u064B-\u0652\u0653\u06D6-\u06ED\u08F0-\u08F2]/g, '').replace(/[\u0670\u0640]/g, '')
  // Baştaki vav'ı kelimenin kendi harfi olanlar; ötekilerde "ve" bağlacıdır ve ayrı yazılır
  const KOKVAV = /^و(?:قب$|جد|ضع|دع|سط|راء|لد|قود|عد$|لي$|اسع|سع$|هن|يل$)/
  // Türkçede yerleşmiş yazılışlar
  const GELENEK = [['müstekîm', 'müstakîm'], ['matle\'il', 'matla\'il'], [/^el hamdü/, 'elhamdü'], [/(^|[ ,])erd/g, '$1ard']]
  // Harf ve işaretlerini bir araya toplar
  function ayir(w) {
    const h = []
    for (const c of w) {
      if (/[\u0621-\u063A\u0641-\u064A\u0671\u0640]/.test(c)) h.push({ c, m: '' })
      else if (c === '\u06E5' || c === '\u06E6') h.push({ c, m: '' })
      else if (h.length) h.at(-1).m += c
    }
    return h.filter(x => x.c !== '\u0640' || /[\u0654\u0670]/.test(x.m)).map(x => x.c === '\u0640' && x.m.includes('\u0654') ? { c: 'ء', m: x.m } : x)
  }
  // Kelimeyi sese çevirir: {c harf, s şedde, v kısa ünlü, u uzun, n tenvin}
  function sesler(w) {
    const h = ayir(w), o = []
    for (let i = 0; i < h.length; i++) {
      const { c, m } = h[i], son = o.at(-1)
      if (c === 'ٱ') { o.push({ vasl: 1 }); continue }
      if (/[\u0652\u06DF\u06E0]/.test(m)) { if (c === 'ا' && son && m.includes('\u06E0')) son.u = 0; continue } // okunmayan harf
      const v = [FAT, KES, DAM].find(x => m.includes(x)), t = Object.keys(TEN).find(x => m.includes(x)), suk = m.includes('\u06E1')
      if (!v && !t && !suk && !m.includes(SED) && son && son.v) { // uzatma harfi
        if (c === 'ا') { if (son.v === FAT && !son.n) son.u = 1; continue }
        if (c === 'ى' || (c === 'و' && m.includes(HANCER))) { if (son.v === FAT && !son.n) son.u = 1; continue }
        if ((c === 'و' || c === '\u06E5') && son.v === DAM) { son.u = 1; son.sila = c === '\u06E5'; continue }
        if ((c === 'ي' || c === '\u06E6') && son.v === KES) { son.u = 1; son.sila = c === '\u06E6' && i === h.length - 1; continue }
        if (c === '\u0640') { son.u = 1; continue }
      }
      if (c === 'ا') continue
      const x = { c: HMZ.includes(c) ? 'ء' : c === 'ى' ? 'ي' : c, s: m.includes(SED), v: v || (t && TEN[t]), n: !!t || (!!v && /[\u06E2\u06ED]/.test(m)) /* iklablı tenvin */, u: m.includes(HANCER) ? 1 : 0 }
      if (c === 'أ' && !x.v && m.includes('\u0653')) { x.v = FAT; x.u = 1 }
      if (x.u && !x.v) x.v = FAT
      x.suk = suk; o.push(x)
    }
    return o
  }
  function unlu(x, kapayan, sonraki) {
    const kapali = kapayan && (kapayan.lafza || (!kapayan.semsi && KALIN.includes(kapayan.c)))
    if (x.v === FAT) return x.u ? 'â' : KALIN.includes(x.c) || x.c === 'ر' || kapali ? 'a' : 'e'
    if (x.v === KES) return x.u ? 'î' : DIS.includes(x.c) ? 'ı' : 'i'
    return x.u ? 'û' : (KALIN + 'ر').includes(x.c) || (sonraki && !sonraki.semsi && (KALIN + 'ر').includes(sonraki.c)) ? 'u' : 'ü'
  }
  /** Kelimeleri birlikte okur. dur: sonunda durulmuş gibi biter */
  function oku(kelimeler, dur = true, duraklar = []) {
    const d = [] // düz ses dizisi; {bosluk} kelime arası, {virgul} durak
    kelimeler.forEach((w, i) => {
      let s = sesler(w); const durak = i === kelimeler.length - 1 ? dur : duraklar.includes(i), c = cipla(w)
      const ayri = j => { s = [...s.slice(0, j), { bosluk: 1 }, ...s.slice(j)] }
      const lam = s.findIndex((x, j) => x.c === 'ل' && x.suk && j && s[j - 1].c === 'ل' && !w.includes('ٱ')); if (lam > 0) ayri(lam + 1)   // lil musallîn
      if (/^يأ/.test(c) && s[0].u) ayri(1)                                                                                                       // yâ eyyühâ
      const ve = /^و\u064E/.test(w) && !KOKVAV.test(c) && s.length > 1, on = ve ? 1 : 0
      if (/^[فبلك]$/.test(s[on]?.c) && !s[on].s && s[on].v && !s[on].u && s[on + 1]?.c === 'ء' && s[on + 1].v && c[on + 1] !== 'ئ' && s.length > on + 2) ayri(on + 1) // bi iznihî, fe inne
      if (ve) ayri(1)
      const lm = /(?:^|[^\u0621-\u064A])?[ٱل]لله$|لله$|ٱلله$/.test(cipla(w)) ? s.findIndex((x, j) => x.c === 'ل' && x.s && x.v === FAT && j === s.length - 2) : -1
      if (lm >= 0) { s[lm].u = 1; s[lm].lafza = 1 }
      if (durak) {
        const x = s.at(-1)
        if (x && x.c) { if (x.c === 'ة') { x.c = 'ه'; x.v = 0; x.n = 0 } else if (x.n && x.v === FAT) { x.n = 0; x.u = 1 } else if (!x.u || x.sila) { x.v = 0; x.n = 0; x.u = 0 } }
      }
      // Önceki kelimenin son sesine kaynaşan ilk harfin şeddesi yazılmaz (min-mesed gibi)
      if (s[0]) s[0].s = false
      s.forEach((x, j) => { if (x.s && j && s[j - 1].c && !s[j - 1].v && !s[j - 1].suk && !s[j - 1].s && !(s[j - 1].c === 'ل' && s.some(y => y.vasl))) x.s = false }) // abedtüm
      d.push(...s, i === kelimeler.length - 1 ? { son: 1 } : durak ? { virgul: 1 } : { bosluk: 1 })
    })
    // Vasl elifi: başta okunur, ortada düşer ve sonraki ünsüz önceki heceyi kapatır
    const e = []
    for (let i = 0; i < d.length; i++) {
      const x = d[i]; if (!x.vasl) { e.push(x); continue }
      const s1 = d[i + 1], s2 = d[i + 2], belirli = s1.c === 'ل' && !s1.v && (s1.suk || (s2 && s2.s)) || s1.c === 'ل' && s1.s
      const semsi = belirli && !s1.s && s2 && s2.s && !s1.suk
      const bas = !e.length || e.at(-1).virgul
      if (bas) e.push({ c: 'ء', v: belirli ? FAT : s2 && d[i + 2].v === DAM ? DAM : KES, bas: 1 })
      else { while (e.at(-1).bosluk) e.pop(); const y = e.at(-1); if (y.n) { y.n = 0; e.push({ c: 'ن', v: KES }) } else y.u = 0 }
      if (semsi) { i++; s2.semsi = 1 }                                        // lam okunmaz, sonraki harf ikizlenir
      else if (belirli && !s1.s) { e.push(s1, { bosluk: 1 }); i++ } // "rabbil âlemîn"
    }
    let r = ''
    e.forEach((x, i) => {
      if (x.bosluk) { r += ' '; return } if (x.virgul) { r += ', '; return } if (x.son) return
      const ara = e.slice(i + 1).filter(y => !y.bosluk), y = ara[0], kapayan = y && y.c && (!y.v || y.s) ? y : null
      let u = x.c === 'ء' ? '\'' : U[x.c]
      if (u === undefined) throw new Error('bilinmeyen harf: ' + x.c)
      const once = r.at(-1), basta = !r || once === ' '
      if (x.c === 'ء' && (basta || (x.v && /[âîûaeıiuü]/.test(once)))) u = ''
      if (x.c === 'ع' && basta) u = ''
      if (x.s && u && u !== '\'' ) u += u
      r += u
      if (x.v) r += unlu(x, x.n || (e[i + 1] && e[i + 1].bosluk) ? null : kapayan, x.n || (e[i + 1] && e[i + 1].bosluk) ? null : y)
      if (x.n) r += 'n'
    })
    return GELENEK.reduce((t, [a, b]) => t.replace(a, b), r.replace(/'+/g, '\'').replace(/ +/g, ' ').trim())
  }
  const buyut = s => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1), duz = w => typeof w[0] === 'string' ? w[0] : w[0].map(x => x[0]).join('')
  return { oku, /** ayet: veri dosyasındaki ayet */ ayet: a => a.o || (a.o = buyut(oku(a.w.map(duz), true, a.d))), kelime: w => oku([w], false) }
})()
