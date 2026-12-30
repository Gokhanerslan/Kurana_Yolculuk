// Uygulamayı gerçek tarayıcıda baştan sona dener. Playwright gerekir.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), assert = require('assert')
const KOK = path.join(__dirname, '..'), U = 'http://localhost:8124/index.html' // file:// localStorage'ı yenilemede kaybolabildiği için küçük bir sunucu
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/json' }
const sunucu = require('http').createServer((q, r) => fs.readFile(path.join(KOK, 'www', path.normalize(decodeURIComponent(q.url.split('?')[0]))), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TUR[path.extname(q.url)] || 'application/octet-stream' }); r.end(d) })).listen(8124, 'localhost')
global.window = {}; require('../www/js/data.js'); require('../www/js/icerik.js'); require('../www/js/hafiza.js'); const { VERI, HARFLER, TECVID, UNITELER } = window
const D = { aktif: 'a', kisiler: [{ id: 'a', ad: 'Deneme', renk: '#0d7c77', bitti: {} }], sure: { tekrar: 1, hiz: 1, ara: false, renk: true, meal: false } }
;(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] })
  let hata = 0
  const dene = async (ad, is, boy = 390, durum = D) => {
    const c = await b.newContext({ viewport: { width: boy, height: 800 }, serviceWorkers: 'block' }), p = await c.newPage(), hs = []
    p.on('pageerror', e => hs.push(e.message))
    // Sesler hızlı bitsin: çalınan adresler kaydedilir
    await p.addInitScript(d => { if (d && !localStorage.length) localStorage.setItem('kurana-yolculuk-1', d); window.CAL = []; Object.defineProperty(HTMLMediaElement.prototype, 'src', { set(v) { this._s = new URL(v, location.href).href }, get() { return this._s } }); HTMLMediaElement.prototype.play = function () { CAL.push(this.src); setTimeout(() => this.onended && this.onended(), 30); return Promise.resolve() } }, durum && JSON.stringify(durum))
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
    if (d.tur === 'harf') for (let i = 0; i < 4; i++) { await p.waitForTimeout(60); assert.equal(await son(p), HARFLER[d.bas + i].ses + '.mp3'); await p.click('#son') }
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
    await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('kurana-yolculuk-1')); d.kisiler[0].buyuk = true; d.kisiler[0].hafiza = { 'k:112:1:4': [1, 0], 'h:ب': [4, 9e6], 'h:ت': [2, 9e6] }; localStorage.setItem('kurana-yolculuk-1', JSON.stringify(d)) }); await p.reload()
    for (const h of ['#/', '#/tekrar', '#/kisiler', '#/ayar', '#/sureler', '#/sure/98', '#/sure/kursi', '#/harfler', '#/tecvid', '#/tecvid/idgamg', '#/ders/h3', '#/ders/sekil', '#/ders/esre', '#/ders/benzer']) { await git(h); await p.waitForTimeout(40); const g = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)); assert(g <= w, h + ' ' + g) }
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
    await yanitla(p, true)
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
    const k = (await oku(p)).kisiler; assert.deepEqual(k[0].bitti, { h0: 3, cezm: 2, s112: 3 }); assert.equal(k[1].anlat, true)
  }, 390, { ...D, kisiler: [eski('a', 'Ben', { bitti: { h0: 3, cezm: 2, s112: 3 } }), eski('b', 'Annem', { buyuk: true }), eski('c', 'Zeynep', { cocuk: true })] }))
  isler.push(dene('ilk açılış: hazır kişi yok, adsız başlanır; ad güvenle gösterilir', async (p, git) => {
    assert.match(await p.textContent('main'), /Hoş geldin/); assert.equal(await p.$('[data-k]'), null); await p.check('#ybuyuk'); await p.click('#yeni button'); await p.waitForSelector('.kisi'); assert.match(await p.textContent('.kisi'), /Öğrenci 1/)
    assert(await p.evaluate(() => document.body.classList.contains('buyuk'))); await git('#/kisiler'); await p.fill('#yad', '<b>x'); await p.click('#yeni button'); await p.waitForFunction(() => /<b>x/.test(document.querySelector('.kisi')?.textContent)); assert.equal((await oku(p)).kisiler.length, 2)
  }, 390, null))
  isler.push(dene('Android deposu: eski kayıt taşınır, sonra asıl kaynak odur', async p => {
    const ac = async depo => { const q = await p.context().newPage(); await q.addInitScript(d => { window.DEPO = d; window.Android = { oku: () => DEPO, yaz: m => { DEPO = m }, konus() { }, sus() { } } }, depo); await q.goto(U); return q }
    let q = await ac(''); assert.deepEqual(JSON.parse(await q.evaluate(() => DEPO)).kisiler[0].bitti, { h0: 3 })
    await q.goto(U + '#/sure/112'); await q.click('#ezber'); const m = await q.evaluate(() => DEPO); assert.match(m, /"s:112"/); await q.evaluate(() => localStorage.clear())
    q = await ac(m); assert.match(await q.textContent('.kisi'), /Deneme/); assert.deepEqual(JSON.parse(await q.evaluate(() => DEPO)).kisiler[0].bitti, { h0: 3, s112: 3 })
  }, 390, kisi({ bitti: { h0: 3 }, hafiza: undefined })))
  await Promise.all(isler); await b.close(); sunucu.close(); console.log(hata ? hata + ' hata' : 'hepsi geçti'); process.exit(hata ? 1 : 0)
})()
