// www/js/data.js dosyasını üretir. Arapça metin elle yazılmaz: hepsi KFGQPC metninden okunur.
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import corpus from '@quran.ws/tajweed-rules' with { type: 'json' }
import { Tajweed } from '@quran.ws/tajweed'

const NM = new URL('../node_modules/', import.meta.url)
const WWW = new URL('../www/', import.meta.url)
const read = p => JSON.parse(readFileSync(new URL(p, NM)))
const hafs = read('@quran.ws/text/data/hafs.json')
const tr = read('quran-cloud/dist/quran_tr.json')

// --- metin ---
const ayahs = new Map()
hafs.surahs.forEach(s => {
  for (let i = 0; i < s.ayah_count; i++) {
    const n = s.first_ayah + i
    ayahs.set(`${s.number}:${i + 1}`, hafs.words.slice(hafs.ayah_starts[n], hafs.ayah_starts[n + 1] ?? hafs.words.length))
  }
})
if (ayahs.size !== 6236) throw new Error('ayet sayısı 6236 değil: ' + ayahs.size)

// --- tecvid: motor kuralı -> uygulamadaki ad ve renk ---
const RULES = [
  [/^madd-muttasil/, 'muttasil', 'med4'], [/^madd-munfasil|^madd-silah-kubra/, 'munfasil', 'med4'],
  [/^madd-lazim/, 'lazim', 'med4'], [/^madd-arid/, 'ariz', 'med'], [/^madd-(tabee|silah-sughra)/, 'tabii', 'med'],
  [/^(noon|meem)-mushaddadah/, 'gunne', 'gun'], [/^ikhfa-haqiqi/, 'ihfa', 'gun'], [/^iqlab/, 'iklab', 'gun'],
  [/^idgham-bi-ghunnah/, 'idgamg', 'gun'], [/^idgham-shafawi/, 'dudakidgam', 'gun'], [/^ikhfa-shafawi/, 'dudakihfa', 'gun'],
  [/^idgham-bila-ghunnah/, 'idgamsiz', 'sus'], [/^laam-shamsiyyah/, 'semsi', 'sus'], [/^(silent-letter|suqut-hamzat)/, 'okunmaz', 'sus'],
  [/^raa-tafkheem/, 'rakalin', ''], [/^raa-tarqeeq/, 'raince', ''],
  [/^qalqalah/, 'kalkale', 'kal'], [/^izhar-halqi/, 'izhar', ''], [/^lam-jalalah-tafkheem/, 'lafzakalin', ''], [/^lam-jalalah-tarqeeq/, 'lafzaince', ''],
]
const PRIO = ['med4', 'gun', 'kal', 'sus', 'med']
const engine = new Tajweed(corpus)
const MARK = /[\u064B-\u065F\u0670\u06D6-\u06ED\u08F0-\u08F2]/
function tajweed(words) {
  const text = words.join(' '), chars = [...text]
  if (chars.length !== text.length) throw new Error('beklenmeyen karakter')
  const color = Array(chars.length).fill(''), rules = words.map(() => new Set())
  const at = []; words.forEach((w, i) => { for (let k = 0; k <= w.length; k++) at.push(i) })
  const found = engine.analyze(text).map(s => [s, RULES.find(r => r[0].test(s.ruleId))]).filter(x => x[1])
  const from = s => s.focusStart ?? s.start
  const special = new Set(found.filter(([, r]) => ['muttasil', 'munfasil', 'lazim', 'ariz'].includes(r[1])).map(([s]) => from(s)))
  for (const [s, r] of found) {
    let a = from(s)
    if (r[1] === 'tabii' && special.has(a)) continue                                       // özel med varsa tabiî deme
    if (/^madd-silah-sughra/.test(s.ruleId) && at[a] === words.length - 1) continue          // ayet sonunda durulunca uzatılmaz
    while (a > 0 && MARK.test(chars[a])) a--                                               // işareti harfinden ayırma
    let b = s.focusEnd ?? s.end
    while (b < chars.length && MARK.test(chars[b])) b++
    rules[at[a]].add(r[1])
    for (let k = a; k < b; k++) if (r[2] && (!color[k] || PRIO.indexOf(r[2]) < PRIO.indexOf(color[k]))) color[k] = r[2]
  }
  let p = 0
  return words.map((w, i) => {
    const spans = []
    for (let k = 0; k < w.length; k++) { const c = color[p + k]; const l = spans.at(-1); if (l && l[1] === c) l[0] += w[k]; else spans.push([w[k], c]) }
    p += w.length + 1
    return [spans.length === 1 && !spans[0][1] ? w : spans, [...rules[i]]]
  })
}

// --- sureler ---
const NAMES = { 1: 'Fâtiha', 93: 'Duhâ', 94: 'İnşirâh', 95: 'Tîn', 96: 'Alak', 97: 'Kadir', 98: 'Beyyine', 99: 'Zilzâl', 100: 'Âdiyât', 101: 'Kâria', 102: 'Tekâsür', 103: 'Asr', 104: 'Hümeze', 105: 'Fîl', 106: 'Kureyş', 107: 'Mâûn', 108: 'Kevser', 109: 'Kâfirûn', 110: 'Nasr', 111: 'Tebbet', 112: 'İhlâs', 113: 'Felak', 114: 'Nâs' }
const ORDER = [1, 108, 112, 103, 110, 114, 113, 105, 106, 107, 109, 111, 97, 94, 104, 95, 102, 101, 99, 93, 100, 96, 98]
// Durulabilen yerler (ۖ ۗ ۘ ۚ): okunuş yazısında virgülle gösterilir
const DURAK = new Map(hafs.marks.filter(([, t]) => '\u06D6\u06D7\u06D8\u06DA'.includes(hafs.mark_types[t].sign) && hafs.mark_types[t].side === 'after'))
const durak = (s, a) => { const b = hafs.ayah_starts[hafs.surahs[s - 1].first_ayah + a - 1]; return ayahs.get(`${s}:${a}`).map((_, i) => i).filter(i => DURAK.has(b + i)) }
const verse = (s, a) => { const d = durak(s, a); return { k: `${s}:${a}`, w: tajweed(ayahs.get(`${s}:${a}`)), m: tr[s - 1].verses[a - 1].translation, ...(d.length ? { d } : {}) } }
const sureler = ORDER.map(n => ({ id: String(n), ad: NAMES[n], ar: hafs.surahs[n - 1].name_ar, ay: Array.from({ length: hafs.surahs[n - 1].ayah_count }, (_, i) => verse(n, i + 1)) }))
sureler.splice(12, 0, { id: 'kursi', ad: 'Âyetel Kürsî', ar: '', ay: [verse(2, 255)] })

// --- örnek kelimeler (ses anahtarı sure:ayet:kelime) ---
const pool = new Map()
for (const [k, ws] of ayahs) ws.forEach((w, i) => {
  const s = +k.split(':')[0], e = pool.get(w) ?? { w, n: 0, ref: null, late: false }
  e.n++; const late = s >= 78 || s === 1
  if (!e.ref || (late && !e.late)) { e.ref = `${k}:${i + 1}`; e.late = late }
  pool.set(w, e)
})
// Geçişte esre almış kelimeler (عَنِ gibi) ve çocuk dersine uygun olmayanlar örnek seçilmez
const skip = new Set(['قَتَلَ', 'قُتِلَ', 'جَهَنَّمَ', 'وَيۡلࣱ', 'فَوَيۡلࣱ', 'هَلَكَ', 'لُعِنَ'])
const all = [...pool.values()].filter(e => ![...skip].some(x => x.normalize() === e.w.normalize()) && !(e.w.endsWith('\u0650') && pool.has(e.w.slice(0, -1) + '\u06E1')))
const L = 'ءأإابتثجحخدذرزسشصضطظعغفقكلمنهويةىؤئ', len = w => [...w].filter(c => L.includes(c)).length
const pick = (test, n, min, max, used = new Set()) => all.filter(e => test(e.w) && len(e.w) >= min && len(e.w) <= max && !used.has(e.w))
  .sort((a, b) => b.late - a.late || b.n - a.n).slice(0, n).map(e => (used.add(e.w), [e.w, e.ref]))
const SHORT = '\u064E\u064F\u0650', SUK = '\u06E1', SHD = '\u0651', cons = 'ءأإبتثجحخدذرزسشصضطظعغفقكلمنهويةؤئ'
const plain = new RegExp(`^(?:[${cons}][${SHORT}])+$`)                       // yalnız kısa hareke
const withSuk = new RegExp(`^(?:[${cons}][${SHORT}${SUK}])+$`)
const LET = [...'ابتثجحخدذرزسشصضطظعغفقكلمنوهي']
const hareke = {}
for (const [name, h] of [['ustun', '\u064E'], ['esre', '\u0650'], ['otre', '\u064F']]) {
  hareke[name] = LET.map(l => {
    const f = l === 'ا' ? (name === 'esre' ? 'إ' : 'أ') : l
    const starts = w => w[0] === f && w[1] === h
    const loose = new RegExp(`^(?:[${cons}ا][${SHORT}${SUK}${SHD}\u0670]{0,2})+$`)
    const c = [w => starts(w) && plain.test(w), w => starts(w) && withSuk.test(w), w => starts(w) && loose.test(w), starts]
    for (const t of c) { const r = pick(t, 1, 2, 5); if (r.length) return [f + h, ...r[0]] }
    // Kur'an'da yâ + esre ile başlayan kelime yok; hece kelimenin içinde gösterilir (4. alan: yeri)
    const r = pick(w => w.includes(f + h) && withSuk.test(w), 1, 3, 6)[0]
    if (!r) throw new Error('örnek yok: ' + l + name)
    return [f + h, ...r, r[0].indexOf(f + h)]
  })
}
const tenvin = c => w => new RegExp(`^(?:[${cons}][${SHORT}${SUK}])+[${cons}](?:${c})$`).test(w)
const uz = {
  elif: new RegExp(`^(?=.*\u064Eا)(?:[${cons}][${SHORT}]|(?<=\u064E)ا)+$`),
  vav: new RegExp(`^(?=.*\u064Fو(?![${SHORT}${SUK}]))(?:[${cons}][${SHORT}${SUK}]|(?<=\u064F)و)+$`),
  ye: new RegExp(`^(?=.*\u0650ي(?![${SHORT}${SUK}]))(?:[${cons}][${SHORT}${SUK}]|(?<=\u0650)ي)+$`),
}
const u = new Set()
const kelimeler = {
  kisa: pick(w => plain.test(w), 12, 3, 4, u),
  cezm: pick(w => withSuk.test(w) && w.split(SUK).length === 2, 12, 3, 4, u),
  sedde: pick(w => new RegExp(`^(?:[${cons}](?:${SHD}?[${SHORT}]|[${SHORT}]|${SUK}))+$`).test(w) && w.split(SHD).length === 2 && w[1] !== SHD, 12, 3, 5, u),
  tenvin: [...pick(tenvin('[\u064B\u08F0]ا'), 4, 3, 5, u), ...pick(tenvin('[\u064D\u08F2]'), 4, 3, 4, u), ...pick(tenvin('[\u064C\u08F1]'), 4, 3, 4, u)],
  uzatma: Object.values(uz).flatMap(r => pick(w => r.test(w), 4, 3, 5, u)),
  oku: ['1:2:1', '1:2:4', '1:5:2', '1:6:2', '112:1:1', '112:1:4', '108:1:2', '108:1:3', '113:1:4', '114:1:4', '103:2:2', '110:1:4']
    .map(r => { const [s, a, i] = r.split(':'); return [ayahs.get(`${s}:${a}`)[i - 1], r] }),
}

const out = { sureler, hareke, kelimeler, besmele: verse(1, 1).w }
writeFileSync(new URL('js/data.js', WWW), '// tools/build_data.mjs tarafından üretildi; elle değiştirmeyin.\nwindow.VERI=' + JSON.stringify(out) + ';\n')
const refs = new Set([...Object.values(hareke).flat().map(x => x[2]), ...Object.values(kelimeler).flat().map(x => x[1]),
  ...sureler.flatMap(s => s.ay.flatMap(a => a.w.map((_, i) => `${a.k}:${i + 1}`)))])
const list = { ayet: [...new Set(sureler.flatMap(s => s.ay.map(a => a.k))), '14:41' /* Rabbenağfirlî */], kelime: Object.fromEntries([...refs].map(r => { const [s, a, i] = r.split(':'); return [r, ayahs.get(`${s}:${a}`)[i - 1]] })) }
writeFileSync(new URL('ses-listesi.json', import.meta.url), JSON.stringify(list))
for (const [a, b] of [['@quran.ws/text/data/UthmanicHafs-v-3.0.ttf', 'hafs.ttf'],
  ...['latin', 'latin-ext'].flatMap(x => [[`@fontsource/baloo-2/files/baloo-2-${x}-700-normal.woff2`, `baloo-${x}.woff2`], ...[500, 800].map(w => [`@fontsource/nunito/files/nunito-${x}-${w}-normal.woff2`, `nunito-${x}-${w}.woff2`])])])
  copyFileSync(new URL(a, NM), new URL('fonts/' + b, WWW))
console.log(list.ayet.length, 'ayet,', refs.size, 'kelime')
if (process.argv[2] === '-v') { for (const k in hareke) console.log(k, hareke[k].map(x => x.join(' ')).join(' | ')); for (const k in kelimeler) console.log(k, kelimeler[k].map(x => x.join(' ')).join(' | ')) }
