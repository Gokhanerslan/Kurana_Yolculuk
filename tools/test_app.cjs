// Uygulamayı gerçek tarayıcıda baştan sona dener. Playwright gerekir.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), assert = require('assert')
const KOK = path.join(__dirname, '..'), U = 'http://localhost:8124/index.html' // file:// localStorage'ı yenilemede kaybolabildiği için küçük bir sunucu
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/json' }
const sunucu = require('http').createServer((q, r) => fs.readFile(path.join(KOK, 'www', path.normalize(decodeURIComponent(q.url.split('?')[0]))), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TUR[path.extname(q.url)] || 'application/octet-stream' }); r.end(d) })).listen(8124, 'localhost')
global.window = {}; require('../www/js/data.js'); require('../www/js/icerik.js'); require('../www/js/hafiza.js'); require('../www/js/dualar.js'); require('../www/js/namaz.js'); require('../www/js/okunus.js'); require('../www/js/sure-sn.js'); Object.assign(global, { VERI: window.VERI, DUALAR: window.DUALAR, Okunus: window.Okunus }); require('../www/js/ezber.js'); const Ezber = window.Ezber; const { VERI, HARFLER, TECVID, UNITELER, DUALAR, Namaz } = window
const D = { aktif: 'a', kisiler: [{ id: 'a', ad: 'Deneme', renk: '#0d7c77', bitti: {} }], sure: { tekrar: 1, hiz: 1, ara: false, renk: true, meal: false } }
;(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] })
  let hata = 0
  const dene = async (ad, is, boy = 390, durum = D) => {
    const c = await b.newContext({ viewport: { width: boy, height: 800 }, serviceWorkers: 'block' }), p = await c.newPage(), hs = []
    p.on('pageerror', e => hs.push(e.message))
    // Sesler hızlı bitsin: çalınan adresler kaydedilir
    await p.addInitScript(d => { if (d && !localStorage.length) localStorage.setItem('kurana-yolculuk-1', d); window.CAL = []; Object.defineProperty(HTMLMediaElement.prototype, 'src', { set(v) { this._s = new URL(v, location.href).href }, get() { return this._s } }); HTMLMediaElement.prototype.play = function () { CAL.push(this.src); setTimeout(() => this.onended && this.onended(), window.SES_MS || 30); return Promise.resolve() } }, durum && JSON.stringify(durum))
    try { await p.goto(U); await is(p, h => p.goto(U + h)); assert.deepEqual(hs, []); console.log('ok   ' + ad) } catch (e) { hata++; console.log('HATA ' + ad + ': ' + e.message.split('\n').slice(0, 4).join(' ')) }
    await c.close()
  }
  const cal = p => p.evaluate(() => CAL.map(x => decodeURIComponent(x.split('/audio/')[1] || x)))
  // Sınavı, duyulan sese göre doğru cevabı seçerek çözer
  const coz = async (p, dogru) => {
    for (let n = 0; n < 14; n++) {
      await p.waitForSelector('.soru, .son'); if (await p.$('.son')) return n
      const w = await p.$eval('.cubuk i', x => x.style.width); await p.waitForTimeout(40)
      await dogru(p); await p.waitForFunction(w => document.querySelector('.son') || document.querySelector('.cubuk i').style.width !== w, w, { timeout: 6000 })
    }
  }
  const metinle = async (p, t) => { for (const s of await p.$$('.sec')) if ((await s.$eval('.ar', x => x.textContent)) === t) return s.click(); throw new Error('seçenek yok: ' + t) }
  const son = async p => (await cal(p)).filter(x => !x.startsWith('blob')).pop()
  const isler = []
  let kelimeRef = {}; for (const [w, r] of [...Object.values(VERI.kelimeler).flat(), ...Object.values(VERI.hareke).flat().map(x => [x[1], x[2]])]) kelimeRef['kelime/' + r.split(':').map(x => x.padStart(3, '0')).join('_') + '.mp3'] = w
  const dersTest = d => dene('ders ' + d.id, async (p, git) => {
    await git('#/ders/' + d.id)
    if (d.tur === 'harf') for (let i = 0; i < d.son - d.bas; i++) { await p.waitForTimeout(60); assert.equal(await son(p), HARFLER[d.bas + i].ses + '.mp3'); await p.click('#son') }
    else if (d.tur !== 'hsinav') await p.click('#son')
    const n = await coz(p, async p => {
      const soru = await p.$eval('.soru h2', x => x.textContent), s = await son(p)
      if (soru === 'Hangi harfi duydun?') return metinle(p, HARFLER.find(h => h.ses + '.mp3' === s).h)
      if (soru === 'Hangi kelimeyi duydun?') return metinle(p, kelimeRef[s])
      if (soru === 'Bu hangi harf?') return metinle(p, (await p.$eval('.soru .ar', x => x.textContent)).replace(/\u200D/g, ''))
      const h = kelimeRef[s].slice(0, 2); return metinle(p, h)
    })
    assert(n >= 6, 'soru sayısı ' + n)
    const k = await p.evaluate(() => JSON.parse(localStorage.getItem('kurana-yolculuk-1'))); assert.equal(k.kisiler[0].bitti[d.id], 3)
  })
  for (const d of UNITELER.flatMap(u => u.dersler)) isler.push(dersTest(d))
  isler.push(dene('sure sırayla, tekrar ve kelime penceresi', async (p, git) => {
    await git('#/sure/112'); await p.click('[data-a=tekrar]'); await p.click('#cd'); await p.waitForFunction(() => CAL.length >= 15, null, { timeout: 15000 }); await p.waitForTimeout(700)
    assert.deepEqual(await cal(p), ['001001', '112001', '112002', '112003', '112004'].flatMap(x => Array(3).fill('sure/' + x + '.mp3')))
    await p.click('.ayet[data-i="1"] .k[data-j="3"]'); assert.equal(await son(p), 'kelime/112_001_004.mp3'); assert.match(await p.textContent('#tabaka'), /Kalkale/)
    assert.equal(await p.evaluate(() => geriTusu()), true); assert.equal(await p.isVisible('#tabaka'), false)
  }))
  isler.push(dene('kendini dinle: önce doğrusu, sonra kayıt', async (p, git) => {
    await git('#/ders/h1'); await p.waitForTimeout(200); await p.click('#kayit'); await p.waitForSelector('#kayit.rec'); await p.waitForTimeout(400); await p.click('#kayit'); await p.waitForFunction(() => CAL.at(-1).startsWith('blob:'), null, { timeout: 4000 })
  }))
  isler.push(dene('bütün tecvid konularında örnek var', async (p, git) => { for (const t in TECVID) { await git('#/tecvid/' + t); await p.waitForTimeout(30); assert((await p.$$('.odak')).length >= 1, t) } }))
  for (const w of [320, 390, 768]) isler.push(dene(`taşma yok, ${w}px, büyük yazı`, async (p, git) => {
    await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('kurana-yolculuk-1')); d.kisiler[0].boy = 3; d.sure.meal = true; d.kisiler[0].hafiza = { 'k:112:1:4': [1, 0], 'h:ب': [4, 9e6], 'h:ت': [2, 9e6] }; localStorage.setItem('kurana-yolculuk-1', JSON.stringify(d)) }); await p.reload()
    for (const h of ['#/', '#/tekrar', '#/kisiler', '#/ayar', '#/sureler', '#/sure/98', '#/sure/kursi', '#/harfler', '#/tecvid', '#/tecvid/idgamg', '#/ders/h3', '#/ders/sekil', '#/ders/esre', '#/ders/benzer', '#/ders/h6', '#/namaz', '#/kil/ogle/0', '#/kil/yatsi/3', '#/ezberle/dualar', '#/ezberle/sureler', '#/ezber/105', '#/ezber/d-tahiyyat', '#/ezber/d-euzu', '#/calis/98', '#/calis/d-kunut1', '#/sina/109', '#/sina/d-kunut1']) { await git(h); await p.waitForTimeout(40); const g = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)); assert(g <= w, h + ' ' + g)
      // Hiçbir yazı ekrandan ya da kendi düğmesinden taşmaz; sabit bölümler ekranın yarısını geçmez
      const t = await p.evaluate(() => { const o = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while (n = w.nextNode()) { if (!n.data.trim() || !n.parentElement.checkVisibility()) continue; const r = document.createRange(); r.selectNodeContents(n); const k = n.parentElement.closest('button, a, td')?.getBoundingClientRect(); for (const q of r.getClientRects()) if (q.right > innerWidth + 1 || q.left < -1 || (k && (q.right > k.right + 2 || q.left < k.left - 2))) o.push(n.data.trim().slice(0, 30)) } const y = document.querySelector('.oynat, .alt'); if (y && y.offsetHeight > innerHeight / 2) o.push('alt bölüm ' + y.offsetHeight); return o }); assert.deepEqual(t, [], h) }
  }, w))
  const oku = p => p.evaluate(() => JSON.parse(localStorage.getItem('kurana-yolculuk-1')))
  const G = window.Hafiza.gun(), kisi = o => ({ ...D, kisiler: [{ ...D.kisiler[0], hafiza: {}, ...o }] })
  // Tek bir tekrar sorusunu yanıtlar; bilmeyen=true ise yanlış yapar
  const yanitla = async (p, bilmeyen) => {
    const soru = await p.$eval('.soru h2', x => x.textContent)
    if (await p.$('#kontrol')) { await p.click('#kontrol'); return p.click(bilmeyen ? '#hayir' : '#evet') }
    await p.waitForTimeout(60); const s = await son(p)
    const dogru = soru === 'Hangi harfi duydun?' ? HARFLER.find(h => h.ses + '.mp3' === s).h : soru === 'Hangi kelimeyi duydun?' ? kelimeRef[s] : soru === 'Bu hangi harf?' ? (await p.$eval('.soru .ar', x => x.textContent)).replace(/\u200D/g, '') : kelimeRef[s].slice(0, 2)
    if (bilmeyen) for (const x of await p.$$('.sec')) if ((await x.$eval('.ar', y => y.textContent)) !== dogru) { await x.click(); break }
    return metinle(p, dogru)
  }
  isler.push(dene('hafıza: aralık uzar, unutunca başa döner', async () => {
    const H = {}, { isle, bekleyen, ARA } = window.Hafiza; let g = 100
    isle(H, 'x', true, g); assert.deepEqual(H.x, [0, 101]); isle(H, 'x', true, g); assert.deepEqual(H.x, [0, 101])
    for (let a = 1; a < ARA.length; a++) { g = H.x[1]; assert.deepEqual(bekleyen(H, g - 1), []); assert.deepEqual(bekleyen(H, g), ['x']); isle(H, 'x', true, g); assert.deepEqual(H.x, [a, g + ARA[a]]) }
    isle(H, 'x', false, g); assert.deepEqual(H.x, [4, g + 1])
  }))
  isler.push(dene('günün tekrarı: her soru türü, yanlış geri gelir', async (p, git) => {
    await git('#/'); assert.match(await p.textContent('.ust'), /Bugün 7 soru/); await p.click('a[href="#/tekrar"]')
    const w0 = await p.$eval('.cubuk i', x => x.style.width); await yanitla(p, true); await p.waitForFunction(w => document.querySelector('.cubuk i').style.width !== w, w0)
    for (let n = 1; n < 20 && !(await p.$('.son')); n++) { const w = await p.$eval('.cubuk i', x => x.style.width); await yanitla(p); await p.waitForFunction(w => document.querySelector('.son') || document.querySelector('.cubuk i').style.width !== w, w, { timeout: 6000 }); if (n < 7) assert(!(await p.$('.son')), 'yanlış bilinen yeniden sorulmadı') }
    assert.match(await p.textContent('.son'), /7 sorudan 6 tanesini/)
    const H = (await oku(p)).kisiler[0].hafiza, d = Object.values(H); assert.equal(d.filter(m => m[1] === G + 1).length, 1 + 1 /* yanlış + günü gelmemiş */); assert.equal(H['h:ا'][0], 2)
  }, 390, kisi({ hafiza: { 'h:ب': [0, G], 'h:ح': [1, G - 2], 'f:ع': [0, G], 'k:87:2:2': [0, G], 'k:112:1:4': [1, G], 'r:esre:109:6:4': [2, G], 's:112': [0, G], 'h:ا': [2, G + 1] } })))
  isler.push(dene('ders bitince öğeler yarına yazılır', async (p, git) => {
    await git('#/ders/h0'); for (let i = 0; i < 4; i++) { await p.waitForTimeout(40); await p.click('#son') } await coz(p, p => yanitla(p))
    assert.deepEqual((await oku(p)).kisiler[0].hafiza, Object.fromEntries([...'ابتث'].map(h => ['h:' + h, [0, G + 1]])))
    await p.clock.install({ time: Date.now() + 864e5 }); await git('#/'); await p.reload(); assert.match(await p.textContent('.ust'), /Bugün 4 soru/)
  }))
  isler.push(dene('ezberlenen sure tekrara girer, işaret kalkınca çıkar', async (p, git) => { await git('#/sure/112'); await p.click('#ezber'); assert.deepEqual((await oku(p)).kisiler[0].hafiza['s:112'], [0, G + 1]); await p.click('#ezber'); assert.equal((await oku(p)).kisiler[0].hafiza['s:112'], undefined) }))
  const eski = (id, ad, o) => ({ id, ad, renk: '#0d7c77', buyuk: false, cocuk: false, bitti: {}, ...o })
  isler.push(dene('1.1 sürümünden geçiş: ilerleme korunur, adlar genelleşir', async (p, git) => {
    await git('#/kisiler'); assert.deepEqual(await p.$$eval('[data-k] .bas', x => x.map(y => y.textContent)), ['Öğrenci 1', 'Zeynep']); await p.click('[data-k=a]'); assert.match(await p.textContent('.ust'), /Bugün 11 soru/)
    const k = (await oku(p)).kisiler; assert.deepEqual(k[0].bitti, { h0: 3, cezm: 2, s112: 3 }); assert.equal(k[1].anlat, true); assert.deepEqual(k.map(x => x.boy), [1, 1]); assert.equal(k[0].buyuk, undefined)
  }, 390, { ...D, kisiler: [eski('a', 'Ben', { bitti: { h0: 3, cezm: 2, s112: 3 } }), eski('b', 'Annem', { buyuk: true }), eski('c', 'Zeynep', { cocuk: true })] }))
  isler.push(dene('ilk açılış: hazır kişi yok, adsız başlanır; ad güvenle gösterilir', async (p, git) => {
    assert.match(await p.textContent('main'), /Hoş geldin/); assert.equal(await p.$('[data-k]'), null); await p.check('#ybuyuk'); await p.click('#yeni button'); await p.waitForSelector('.kisi'); assert.match(await p.textContent('.kisi'), /Öğrenci 1/)
    assert.equal(await p.evaluate(() => document.body.dataset.boy), '2'); await git('#/kisiler'); await p.fill('#yad', '<b>x'); await p.click('#yeni button'); await p.waitForFunction(() => /<b>x/.test(document.querySelector('.kisi')?.textContent)); assert.equal((await oku(p)).kisiler.length, 2)
  }, 390, null))
  isler.push(dene('Android deposu: eski kayıt taşınır, sonra asıl kaynak odur', async p => {
    const ac = async depo => { const q = await p.context().newPage(); await q.addInitScript(d => { window.DEPO = d; window.Android = { oku: () => DEPO, yaz: m => { DEPO = m }, konus() { }, sus() { } } }, depo); await q.goto(U); return q }
    let q = await ac(''); assert.deepEqual(JSON.parse(await q.evaluate(() => DEPO)).kisiler[0].bitti, { h0: 3 })
    await q.goto(U + '#/sure/112'); await q.click('#ezber'); const m = await q.evaluate(() => DEPO); assert.match(m, /"s:112"/); await q.evaluate(() => localStorage.clear())
    q = await ac(m); assert.match(await q.textContent('.kisi'), /Deneme/); assert.deepEqual(JSON.parse(await q.evaluate(() => DEPO)).kisiler[0].bitti, { h0: 3, s112: 3 })
  }, 390, kisi({ bitti: { h0: 3 }, hafiza: undefined })))
  // ---------- 1.3 ----------
  const TUM = Namaz.VAKITLER.flatMap(v => v.kilinan.map((n, i) => ({ ...n, yol: `#/kil/${v.id}/${i}`, v: v.id })))
  isler.push(dene('29 harf, lamelif he ile ye arasında; önceden bitirene tekrarda sorulur', async (p, git) => {
    assert.equal(HARFLER.length, 29); assert.equal(HARFLER.map(h => h.ad).slice(-3).join(), 'He,Lamelif,Ye'); assert(fs.existsSync(path.join(KOK, 'www/audio/harf/lamelif.mp3')))
    await git('#/tekrar'); assert.deepEqual((await oku(p)).kisiler[0].hafiza['h:لا'], [0, G]); await yanitla(p); await p.waitForSelector('.son'); assert.deepEqual((await oku(p)).kisiler[0].hafiza['h:لا'], [1, G + 3])
  }, 390, kisi({ bitti: { h6: 3 } })))
  isler.push(dene('dualar: hareke eksiksiz ve okunuşla aynı', async () => {
    const unlu = s => s.replace(/İ/g, 'i').toLowerCase().replace(/[âe]/g, 'a').replace(/[îı]/g, 'i').replace(/[ûüôoö]/g, 'u').replace(/[^aiu]/g, '')
    for (const [k, d] of Object.entries(DUALAR)) {
      const desen = d.ar.split(' ').map(w => {
        const y = w.replace(/أٓ/g, 'أ\u064E').replace(/(?<!\u064E)(?<!ى)\u0670/g, '\u064E').replace(/[\u064B\u08F0]/g, '\u064E').replace(/[\u064C\u08F1]/g, '\u064F').replace(/[\u064D\u08F2]/g, '\u0650')
        const v = [...y].filter(c => '\u064E\u0650\u064F'.includes(c)).map(c => ({ '\u064E': 'a', '\u0650': 'i', '\u064F': 'u' })[c])
        return (/^ٱ/.test(w) ? 'a?' : '') + v.slice(0, -1).join('') + v.slice(-1) + '?'
      }).join('')
      assert.match(unlu(d.oku), new RegExp('^' + desen + '$'), k); assert.doesNotMatch(d.ar, /[بتثجحخدذرزسشصضطظعغفقكمنه](?![\u064B-\u0652\u0670\u06E1\u08F0-\u08F2])/, k)
      for (const s of d.ses || []) assert(fs.existsSync(path.join(KOK, 'www/audio', s + '.mp3')), s)
    }
  }))
  isler.push(dene('namaz adımları: rekât, secde, sure, oturuş ve kunut sayıları', async () => {
    assert.deepEqual(Namaz.VAKITLER.map(v => v.kilinan.filter(n => n.tur !== 'vitir').reduce((t, n) => t + n.rekat, 0)), [4, 10, 8, 5, 10])
    const { E, K } = Namaz.pozlar()
    for (const n of TUM) for (const kadin of [false, true]) {
      const l = Namaz.adimlar(n, kadin), say = re => l.filter(a => re.test(a.ad)).length, dua = k => l.filter(a => a.oku.some(o => o.dua === k)).length, ne = n.yol
      assert.equal(say(/^Rükû$/), n.rekat, ne); assert.equal(dua('ala'), 2 * n.rekat, ne); assert.equal(dua('hamd'), n.rekat, ne); assert.equal(l.filter(a => a.oku.some(o => o.sure === '1')).length, n.rekat, ne)
      assert.equal(say(/^Bir sure daha$/), n.tur === 'farz' ? 2 : n.rekat, ne); assert.equal(dua('tahiyyat'), n.rekat > 2 ? 2 : 1, ne)
      assert.equal(dua('subhaneke'), n.tur === 'gayri' ? 2 : 1, ne); assert.equal(dua('euzu'), n.tur === 'gayri' ? 2 : 1, ne); assert.equal(dua('salli'), n.tur === 'gayri' ? 2 : 1, ne)
      assert.equal(dua('kunut1') + dua('kunut2'), n.tur === 'vitir' ? 2 : 0, ne); if (n.tur === 'vitir') { const i = l.findIndex(a => a.ad === 'Kunut tekbiri'); assert.equal(l[i - 1].ad, 'Bir sure daha'); assert.equal(l[i].rekat, 3); assert.equal(l[i + 2].ad, 'Rükû') }
      assert.deepEqual(l.slice(-2).map(a => a.ad), ['Sağa selam', 'Sola selam']); assert.equal(l[0].ad, 'Niyet')
      for (const a of l) { assert.doesNotMatch(a.tarif, /[\u0600-\u06FF]|Allâhü|Sübhâne r|undefined/, a.ad); for (const x of a.poz) assert((kadin ? K : E)[x], x); for (const o of a.oku) assert(o.dua ? DUALAR[o.dua] : VERI.sureler.some(s => s.id === o.sure)) }
    }
    assert(TUM.filter(n => n.tur === 'gayri').map(n => n.v).join() === 'ikindi,yatsi')
  }))
  for (const cins of ['', 'k']) isler.push(dene('bütün namazlar baştan sona gezilir, ' + (cins ? 'kadın' : 'erkek'), async (p, git) => {
    await p.emulateMedia({ reducedMotion: 'reduce' })
    for (const n of TUM) { await git(n.yol); const l = Namaz.adimlar(n, !!cins); for (let i = 0; i < l.length; i++) { assert.equal(await p.textContent('#adim h2'), l[i].ad); assert.doesNotMatch(await p.innerHTML('.kisi2'), /NaN|undefined/); if (i < l.length - 1) await p.evaluate(() => document.querySelector('#snr').click()) } assert(await p.isDisabled('#snr')) }
  }, 390, kisi({ cins })))
  isler.push(dene('namaz kendiliğinden ilerler, Fâtiha’yı okur, dokununca durur', async (p, git) => {
    await p.clock.install(); await git('#/kil/sabah/1'); await p.click('#cd')
    for (let i = 0; i < 400 && (await p.textContent('#adim h2')) !== 'Bir sure daha'; i++) await p.clock.runFor(500)
    assert.deepEqual(await cal(p), ['dua/euzu.mp3', ...[1, 2, 3, 4, 5, 6, 7].map(i => `sure/00100${i}.mp3`)]); await p.click('#cd'); const a = await p.textContent('#adim h2'); await p.clock.runFor(60000); assert.equal(await p.textContent('#adim h2'), a)
  }))
  isler.push(dene('ezber sayfası: sureler mushaf, dualar namaz sırasında; eski adresler de açılır', async (p, git) => {
    const l = () => p.$$eval('.yol:not(.diger .yol) a', x => x.map(y => y.hash.split('/')[2])); await git('#/ezberle/sureler'); assert.deepEqual((await l()).map(Number), [1, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114])
    assert.equal((await p.$$('.diger li')).length, VERI.sureler.length - 11); await git('#/dualar'); assert.deepEqual((await l()).slice(0, 7), ['d-subhaneke', 'd-euzu', 'd-azim', 'd-semi', 'd-hamd', 'd-ala', 'd-tahiyyat']); assert.match(await p.textContent('.devam'), /Sıradaki.*Sübhâneke.*Başla/s)
    await git('#/ezberle'); assert.match(await p.textContent('.devam'), /Sübhâneke/) // son bakılan bölüm hatırlanır
  }))
  isler.push(dene('dua parçaları: hiçbir kelime kaybolmaz, Arapça ile okunuş aynı yerden bölünür', async () => {
    const f = x => x.toLocaleLowerCase('tr').replace(/[âe]/g, 'a').replace(/[îı]/g, 'i').replace(/[ûü]/g, 'u').replace(/[^a-zçğş]/g, '')
    for (const id of Ezber.BOLUM.dualar) {
      const o = Ezber.bul(id), d = DUALAR[o.dua], ar = a => a.w.map(w => w[0]); assert.equal(o.ay.flatMap(ar).join(' '), d.ar); assert.equal(o.ay.map(a => a.o).join(' '), d.oku)
      for (const a of o.ay) { const x = f(a.o), y = f(Okunus.oku(ar(a))); assert.equal(x.slice(0, 2).replace('al', 'el'), y.slice(0, 2).replace('al', 'el'), a.o); assert(Math.abs(x.length - y.length) <= 2, a.o + ' / ' + y); assert(a.w.length <= 11) }
    }
  }))
  isler.push(dene('parça parça ezber: dinle, gizle, ipucu, birleştir, ezberlendi, tekrara girer', async (p, git) => {
    await p.clock.install(); await git('#/ezberle/sureler'); await git('#/calis/108'); await p.clock.runFor(4000); assert.deepEqual(await cal(p), Array(3).fill('sure/108001.mp3')); assert.equal((await p.$$('.sayac .dolu')).length, 3)
    await p.click('#dene'); assert.equal((await p.$$('.giz.acik')).length, 0); await p.click('#ipucu'); assert.equal(await p.$eval('.oku .acik', x => x.textContent), 'İnnâ'); assert.equal((await p.$$('.ar .acik')).length, 1); await p.click('#ipucu'); assert.equal((await p.$$('.ar .acik')).length >= 2, true)
    await p.click('#kontrol'); await p.click('#hayir'); assert.match(await p.textContent('.yonerge'), /1\. ayet.*Dinle/s); await p.click('#dene'); await p.click('#kontrol'); await p.click('#evet'); assert.match(await p.textContent('.yonerge'), /2\. ayet.*Dinle/s); assert.equal((await oku(p)).kisiler[0].ezb['108'], 1)
    await git('#/ezberle/sureler'); assert.match(await p.textContent('.devam'), /Kaldığın yer.*Kevser.*3 ayetten 1 tanesi tamam.*Devam et/s); await p.click('.devam a')
    for (const y of [/1-2\. ayetler/, /1-3\. ayetler/]) { await p.click('#dene'); await p.click('#kontrol'); await p.click('#evet'); assert.match(await p.textContent('.yonerge'), y); await p.click('#kontrol'); await p.click('#evet') }
    assert.match(await p.textContent('.son'), /Maşallah, ezberledin.*Sıradaki: Kâfirûn/s); const k = (await oku(p)).kisiler[0]; assert.equal(k.bitti.s108, 3); assert.deepEqual(k.hafiza['s:108'], [0, G + 1])
  }, 390, kisi({})))
  isler.push(dene('sessiz dua: çalma denenmez, ezberlenir, günü gelince sorulur', async (p, git) => {
    await git('#/ezber/d-kunut2'); assert.match(await p.$eval('#panel a', x => x.href), /namaz\.diyanet\.gov\.tr.*6_KUNUT/); assert.match(await p.textContent('.anlam'), /kulluk eder/); await git('#/sina/d-kunut2'); await p.click('#kontrol'); assert.equal(await p.$('#dinle'), null); await p.click('#evet')
    await p.waitForSelector('.son'); assert.deepEqual(await cal(p), []); assert.deepEqual((await oku(p)).kisiler[0].hafiza['d:kunut2'], [0, G + 1]); await git('#/tekrar'); assert.match(await p.textContent('.soru'), /Ettehiyyâtü: ezberden oku/); await p.click('#kontrol'); await p.click('#hayir')
    await git('#/ezberle/dualar'); assert.match(await p.textContent('.devam'), /./)
  }, 390, kisi({ bitti: { 'd:tahiyyat': 3 }, hafiza: { 'd:tahiyyat': [1, G] } })))
  isler.push(dene('tekrar günü gelen ezber en başta gösterilir', async (p, git) => { await git('#/ezberle/sureler'); assert.match(await p.textContent('.devam'), /Unutmadan tekrar et.*Fîl.*Tekrar et/s); await p.click('.devam a'); await p.click('#kontrol'); await p.click('#hayir'); await p.waitForSelector('.son'); assert.deepEqual((await oku(p)).kisiler[0].hafiza['s:105'], [0, G + 1]) }, 390, kisi({ bitti: { s1: 3, s105: 3 }, hafiza: { 's:1': [1, G + 2], 's:105': [2, G] } })))
  const kevser = ['001001', '108001', '108002', '108003'].map(x => `sure/${x}.mp3`), kat = (n, l) => Array(n).fill(l).flat()
  isler.push(dene('arkada 10 tekrar: her biri besmeleyle, sonra kendini sınama', async (p, git) => {
    await p.clock.install(); await git('#/ezber/108'); await p.click('#basla'); await p.clock.runFor(2000); assert.match(await p.textContent('#panel'), /2\. tekrar \/ 10/)
    await git('#/harfler'); await p.clock.runFor(60000); assert.deepEqual(await cal(p), kat(10, kevser)); await git('#/ezber/108'); assert.match(await p.textContent('#panel'), /10 tekrar bitti/); assert.match(await p.$eval('#panel a', x => x.hash), /calis\/108/)
    await p.click('.adimlar a[href="#/sina/108"]'); await p.click('#kontrol'); await p.click('#hayir'); assert.match(await p.textContent('.son'), /Az kaldı/); assert.deepEqual((await oku(p)).kisiler[0].hafiza, {}); await p.click('.son a'); await p.click('.adimlar a[href="#/sina/108"]'); await p.click('#kontrol'); await p.click('#evet'); await p.waitForSelector('.son'); const k = (await oku(p)).kisiler[0]; assert.equal(k.bitti.s108, 3); assert(k.hafiza['s:108'])
  }, 390, kisi({})))
  isler.push(dene('arkada yarım saat: süre dolunca sure tamamlanır; Fâtiha’da besmele bir kere', async (p, git) => {
    await p.clock.install(); await git('#/ezber/1'); await p.evaluate(() => { SES_MS = 7000 }); await p.click('[data-tur=sure]'); assert.match(await p.textContent('.adimla b'), /30 dk/); await p.click('#basla'); await p.clock.runFor(29.5 * 6e4); assert.match(await p.textContent('#panel'), /29 \/ 30 dakika/); await p.clock.runFor(6e4); const c = await cal(p); assert.equal(c.length % 7, 0); assert.deepEqual(c.slice(0, 8), ['001001', '001002', '001003', '001004', '001005', '001006', '001007', '001001'].map(x => `sure/${x}.mp3`)); assert.match(await p.textContent('#panel'), /tekrar bitti/)
  }))
  isler.push(dene('arkadaki ses, derste ses çalınca susar ve kaldığı yerden sürer', async (p, git) => {
    await p.clock.install(); await git('#/ezber/108'); await p.click('[data-adim=tekrar][data-y="1"]'); await p.click('#basla'); await p.clock.runFor(2500); await git('#/harfler'); await p.click('[data-i="2"]'); await p.clock.runFor(20000); const c = await cal(p); assert.equal(c.at(-1), HARFLER[2].ses + '.mp3')
    await git('#/ezber/108'); assert.match(await p.textContent('#panel'), /duraklatıldı/); await p.click('[data-arka=devam]'); await p.clock.runFor(3000); assert((await cal(p)).length > c.length); await p.click('[data-arka=dur]'); await p.clock.runFor(1500); assert.match(await p.textContent('.adimla b'), /15 kere/)
  }))
  isler.push(dene('Android: arkada çalma telefonun hizmetine verilir', async p => {
    const q = await p.context().newPage(); await q.addInitScript(d => { window.K = []; window.Android = { oku: () => d, yaz() { }, konus() { }, sus() { }, arkaBasla: m => { K.push(JSON.parse(m)); Android.D = JSON.stringify({ id: '112', ad: 'İhlâs', biten: 0, hedef: 15, sureMs: 0, gecenMs: 0, duruyor: false }) }, arkaKomut: k => K.push(k), arkaDurum: () => Android.D || '' } }, JSON.stringify(D))
    await q.goto(U + '#/ezber/112'); await q.click('[data-adim=tekrar][data-y="1"]'); await q.click('#basla'); await q.waitForSelector('[data-arka=duraklat]'); await q.click('[data-arka=duraklat]')
    assert.deepEqual(await q.evaluate(() => K), [{ id: '112', ad: 'İhlâs', dosyalar: ['001001', '112001', '112002', '112003', '112004'].map(x => 'sure/' + x), tekrar: 15, bosluk: 0, hiz: 1 }, 'duraklat'])
  }))
  // ---------- 1.4 ----------
  isler.push(dene('ezber ayarları: aralık, ayet tekrarı, ara, hız, besmele; saklanır', async (p, git) => {
    await p.clock.install(); await git('#/ezber/105'); await p.click('#ince'); const bas = async (ad, y, n = 1) => { for (let i = 0; i < n; i++) await p.click(`#tabaka [data-adim=${ad}][data-y="${y}"]`) }
    await bas('ilk', 1); await bas('son', -1, 2); await bas('her', 1); await bas('bosluk', -1).catch(() => 0); await bas('bosluk', 1, 5); await bas('hiz', -1); await p.click('[data-tik=besmele]')
    assert(await p.isDisabled('#tabaka [data-adim=bosluk][data-y="1"]')); await p.click('#kapat'); assert.match(await p.textContent('#ince'), /2-3\. ayetler, her ayet 2 kere, ayet kadar ara, yavaş, besmelesiz/); assert.deepEqual(await p.$$eval('.disarda', x => x.map(y => +y.dataset.i)), [0, 1, 4, 5])
    for (let i = 0; i < 5; i++) await p.click('[data-adim=tekrar][data-y="-1"]'); assert.match(await p.textContent('.adimla b'), /1 kere/); await p.reload(); assert.match(await p.textContent('#ince'), /2-3\. ayetler, her ayet 2 kere/)
    await p.click('#basla'); await p.clock.runFor(1500); assert.equal(await p.$eval('.ayet.cal', x => x.dataset.i), '2'); await p.clock.runFor(120000)
    assert.deepEqual(await cal(p), ['105002', '105002', '105003', '105003'].map(x => `sure/${x}.mp3`)); assert.match(await p.textContent('#panel'), /1 tekrar bitti/); await p.click('#yine')
    await p.click('#ince'); await p.click('#sifirla'); assert.match(await p.textContent('#ince'), /Bütün sure, yaklaşık/); assert.deepEqual((await oku(p)).ezber.aralik, {})
  }))
  isler.push(dene('ayet kadar ara: okunan ayet kadar bekler', async (p, git) => {
    await p.clock.install(); await git('#/ezber/108'); const sn = window.SURE_SN; await p.click('#basla'); await p.clock.runFor(300); const n = (await cal(p)).length; assert(n >= 1 && n <= 3) ; await p.clock.runFor(sn['001001'] * 1000 + 500); assert.equal((await cal(p))[1], 'sure/108001.mp3')
  }, 390, { ...D, ezber: { tur: 'tekrar', tekrar: 3, dakika: 30, her: 1, bosluk: -1, hiz: 1, besmele: true, aralik: {} } }))
  isler.push(dene('Türkçe okunuş her surede görünür, kapatılabilir; meal açılır; yazı boyu değişir', async (p, git) => {
    for (const s of VERI.sureler) { await git('#/sure/' + s.id); const o = await p.$$eval('.oku', x => x.filter(y => y.checkVisibility()).map(y => y.textContent)); assert.equal(o.length, s.ay.length + (s.id === '1' || s.id === 'kursi' ? 0 : 1), s.ad); assert(o.every(x => x.length > 3)) }
    await git('#/ezber/112'); assert.match(await p.textContent('#ayetler'), /Kul hüvallâhü ehad/); await p.click('#gor'); await p.click('[data-tik=okunus]'); await p.click('[data-tik=meal]'); await p.click('[data-adim=boy][data-y="1"]'); await p.click('#kapat')
    assert.equal(await p.isVisible('.oku'), false); assert.equal(await p.isVisible('.meal'), true); assert.equal(await p.evaluate(() => document.body.dataset.boy), '2'); const d = await oku(p); assert.equal(d.sure.okunus, false); assert.equal(d.kisiler[0].boy, 2)
    await git('#/sure/112'); assert.equal(await p.isVisible('.oku'), false); await p.click('.ayet[data-i="1"] .k'); assert.match(await p.textContent('#dev'), /kul/)
  }))
  for (const [w, h] of [[360, 640], [390, 800]]) for (const boy of [1, 3]) isler.push(dene(`asıl düğme kaydırmadan görünür, ${w}x${h}, boy ${boy}`, async (p, git) => {
    await p.setViewportSize({ width: w, height: h })
    for (const [y, d] of [['#/ezber/98', '#basla'], ['#/ezber/98', '#ince'], ['#/sure/98', '#cd'], ['#/calis/98', '#dene'], ['#/ezberle', '.devam .dgm'], ['#/ezber/d-tahiyyat', '.sessiz .dgm:last-child'], ['#/ders/h3', '#son'], ['#/ders/kisa', '#son'], ['#/ders/karisik', '.sec:last-child'], ['#/kil/ogle/0', '#cd'], ['#/tekrar', '#kontrol'], ['#/', '.ikili .dgm:last-child']]) { await git(y); await p.waitForSelector(d); const [a, b, u] = await p.$eval(d, x => { const r = x.getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return [r.top, r.bottom, x === e || x.contains(e)] }); assert(a >= 0 && b <= h && u, `${y} ${d} ${a}-${b} ${u}`) }
  }, w, kisi({ boy, hafiza: { 'k:112:1:4': [1, 0] } })))
  await Promise.all(isler); await b.close(); sunucu.close(); console.log(hata ? hata + ' hata' : 'hepsi geçti'); process.exit(hata ? 1 : 0)
})()
