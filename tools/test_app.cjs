// Uygulamayı gerçek tarayıcıda baştan sona dener. Playwright gerekir.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), assert = require('assert')
const KOK = path.join(__dirname, '..'), U = 'file://' + path.join(KOK, 'www/index.html')
global.window = {}; require('../www/js/data.js'); require('../www/js/icerik.js'); const { VERI, HARFLER, TECVID, UNITELER } = window
const D = { aktif: 'a', kisiler: [{ id: 'a', ad: 'Deneme', renk: '#0d7c77', bitti: {} }], sure: { tekrar: 1, hiz: 1, ara: false, renk: true, meal: false } }
;(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] })
  let hata = 0
  const dene = async (ad, is, boy = 390) => {
    const c = await b.newContext({ viewport: { width: boy, height: 800 } }), p = await c.newPage(), hs = []
    p.on('pageerror', e => hs.push(e.message)); p.on('request', r => { if (/^http/.test(r.url())) p.dis = (p.dis || []).concat(r.url()) })
    // Sesler hızlı bitsin: çalınan adresler kaydedilir
    await p.addInitScript(d => { if (!localStorage.length) localStorage.setItem('kurana-yolculuk-1', d); window.CAL = []; Object.defineProperty(HTMLMediaElement.prototype, 'src', { set(v) { this._s = new URL(v, location.href).href }, get() { return this._s } }); HTMLMediaElement.prototype.play = function () { CAL.push(this.src); setTimeout(() => this.onended && this.onended(), 30); return Promise.resolve() } }, JSON.stringify(D))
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
    await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('kurana-yolculuk-1')); d.kisiler[0].buyuk = true; localStorage.setItem('kurana-yolculuk-1', JSON.stringify(d)) }); await p.reload()
    for (const h of ['#/', '#/kisiler', '#/ayar', '#/sureler', '#/sure/98', '#/sure/kursi', '#/harfler', '#/tecvid', '#/tecvid/idgamg', '#/ders/h3', '#/ders/sekil', '#/ders/esre', '#/ders/benzer']) { await git(h); await p.waitForTimeout(40); const g = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)); assert(g <= w, h + ' ' + g) }
  }, w))
  isler.push(dene('kişi ekle, adı güvenle göster', async (p, git) => { await git('#/kisiler'); await p.click('#ekle'); await p.fill('#ad', '<b>x'); await git('#/'); await p.waitForTimeout(50); assert.match(await p.textContent('.kisi'), /<b>x/) }))
  await Promise.all(isler); await b.close(); console.log(hata ? hata + ' hata' : 'hepsi geçti'); process.exit(hata ? 1 : 0)
})()
