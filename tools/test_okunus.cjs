// Türkçe okunuşu sınar: 1) tools/okunus-kaynak.json içindeki Quran.com kelime okunuşlarıyla ünsüz, ünlü ve uzunluk sırası aynı mı
// 2) veri dosyasındaki her kelime okunabiliyor mu, sonuçta Arapça harf kalıyor mu. Kaynağı yenilemek için: node tools/test_okunus.cjs --indir
const fs = require('fs'), path = require('path'), K = path.join(__dirname, 'okunus-kaynak.json')
global.window = {}; require('../www/js/data.js'); require('../www/js/okunus.js'); const { VERI, Okunus } = window
const AY = VERI.sureler.flatMap(s => s.ay)
async function indir() {
  const o = {}
  await Promise.all(AY.map(async a => { const r = await fetch(`https://api.quran.com/api/v4/verses/by_key/${a.k}?words=true`); o[a.k] = (await r.json()).verse.words.filter(w => w.char_type_name === 'word').map(w => w.transliteration.text) }))
  fs.writeFileSync(K, JSON.stringify(o).replace(/\],/g, '],\n') + '\n')
}
const duz = w => typeof w[0] === 'string' ? w[0] : w[0].map(x => x[0]).join('')
// İki yazımı ortak bir iskelete indirger: ince/kalın ünlü ve Türkçede aynı yazılan harfler birleşir, uzunluk kalır
const tr = s => s.toLocaleLowerCase('tr').replace(/[ ',]/g, '').replace(/[ae]/g, 'a').replace(/[ıi]/g, 'i').replace(/[uü]/g, 'u')
const en = s => s.normalize('NFC').toLowerCase().replace(/[-ʿʾ' ]/g, '').replace(/dh/g, 'z').replace(/th/g, 's').replace(/kh/g, 'h').replace(/sh/g, 'ş').replace(/gh/g, 'ğ').replace(/j/g, 'c').replace(/q/g, 'k').replace(/w/g, 'v')
  .replace(/ḥ/g, 'h').replace(/ṣ/g, 's').replace(/ḍ/g, 'd').replace(/ṭ/g, 't').replace(/ẓ/g, 'z').replace(/ā|á/g, 'â').replace(/ī/g, 'î').replace(/ū/g, 'û')
// Kaynak vavlı elifi (salâte, zekâte) kısa, "ene"yi uzun yazar; "th" ise iki ayrı harftir (câet-hüm). Elle bakılıp onaylandı.
const ISTISNA = { '98:5:11': 'essalâte', '98:5:13': 'ezzekâte', '109:4:2': 'ene', '98:4:10': 'câethümü' }
async function sina() {
  if (process.argv[2] === '--indir') await indir()
  const kay = JSON.parse(fs.readFileSync(K)); let hata = 0, n = 0
  for (const a of AY) a.w.forEach((w, i) => {
    const m = duz(w), o = Okunus.kelime(m), x = tr(o), y = en(kay[a.k][i]); n++
    // Kaynağın yazım alışkanlıkları eşitlenir: "l-raḥmān" kaynaşmamış yazılır, şedde çoğunlukla tek harftir, zamir uzatması gösterilmez
    const tek = s => s.replace(/([^aiuâîû])\1+/g, '$1'), zamir = /\u06E5\u0653?$|\u06E6\u0653?$/.test(m)
    let p = tek(x), q = /ٱ/.test(m) ? y.replace(/^(va+|fa)[iu](?=[^aiuâîû]{2})/, (_, a) => a.slice(0, 2)).replace(/^bii/, 'bi').replace(/^va+l/, 'val') : y
    if (/ٱ/.test(m)) { q = q.replace(/^(va|bi|a)?l([tsdzrşn])/, (_, on, h) => (on || 'a') + h).replace(/^l/, 'al'); q = q.replace(/^al(l?)ah/, 'al$1âh') }
    if (o === 'lillâhi') q = q.replace('lah', 'lâh'); if (zamir) p = p.replace(/û$/, 'u').replace(/î$/, 'i')
    q = tek(q); if (ISTISNA[a.k + ':' + (i + 1)] === o) return
    if (p !== q) { hata++; console.log(a.k, i + 1, m, '|', o, '|', kay[a.k][i], '|', p, q) }
  })
  for (const a of AY) if (/[^a-zçğıöşüâîû' ,]/i.test(Okunus.ayet(a).replace(/İ/g, 'i'))) { hata++; console.log('garip harf', a.k, Okunus.ayet(a)) }
  for (const l of [...Object.values(VERI.kelimeler).flat(), ...Object.values(VERI.hareke).flat().map(x => [x[1]])]) if (/[^a-zçğıöşüâîû' ]/i.test(Okunus.kelime(l[0]))) { hata++; console.log('garip', l[0], Okunus.kelime(l[0])) }
  console.log(hata ? hata + ' fark, ' + n + ' kelime' : `Okunuş: ${n} kelime, hepsi geçti`); process.exit(hata ? 1 : 0)
}
sina()
