// Ses: Arapça sesler yalnızca gerçek insan kaydıdır. Telefonun sentetik sesi sadece Türkçe anlatım içindir.
window.Ses = (() => {
  const UZAK = {
    sure: k => 'https://everyayah.com/data/Husary_Muallim_128kbps/' + k + '.mp3',
    kelime: k => 'https://audio.qurancdn.com/wbw/' + k + '.mp3',
  }
  const p3 = n => String(n).padStart(3, '0')
  const el = new Audio(); el.preload = 'auto'
  const DUZEY = { sure: 1, harf: .8, kelime: .6 } // kayıtların ses yüksekliği farklı; dengeler
  let sira = 0, bitir = null
  function dur() { sira++; el.pause(); if (bitir) { const b = bitir; bitir = null; b(false) } sus() }
  function tek(url, hiz) {
    return new Promise((ok, hata) => {
      bitir = ok
      el.onended = () => { bitir = null; ok(true) }
      el.onerror = () => { bitir = null; hata(new Error('ses yok')) }
      el.src = url; el.playbackRate = el.defaultPlaybackRate = hiz || 1
      el.play().catch(e => { if (e.name === 'NotAllowedError') { bitir = null; hata(e) } })
    })
  }
  // Önce telefondaki dosya, yoksa internet. Tamamlanırsa true, yarıda kesilirse false.
  async function cal(anahtar, hiz) {
    dur(); arkaSus(); const benim = sira
    const [tur, k] = [anahtar.slice(0, anahtar.indexOf('/')), anahtar.slice(anahtar.indexOf('/') + 1)]
    el.volume = DUZEY[tur] || 1
    try { return await tek('audio/' + anahtar + '.mp3', hiz) } catch (e) {
      if (benim !== sira) return false
      if (e.name !== 'NotAllowedError' && UZAK[tur]) try { return await tek(UZAK[tur](k), hiz) } catch (_) { }
      if (benim === sira) window.dispatchEvent(new CustomEvent('ses-yok', { detail: e.name }))
      return false
    }
  }
  const arkaSus = () => { if (window.Arka) Arka.sustur() }
  function sus() { if (window.Android) Android.sus(); else if (window.speechSynthesis) speechSynthesis.cancel() }
  const arapca = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]+/g
  function anlat(metin) {
    dur(); arkaSus(); const t = metin.replace(arapca, ' ')
    if (window.Android) return Android.konus(t)
    if (!window.speechSynthesis) return
    const u = new SpeechSynthesisUtterance(t), v = speechSynthesis.getVoices().find(v => /^tr/i.test(v.lang))
    u.lang = 'tr-TR'; if (v) u.voice = v; u.rate = .95; speechSynthesis.speak(u)
  }
  // Kısa, sade doğru/tekrar dene sesi
  let ctx
  function tin(iyi) {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume()
      ;(iyi ? [660, 880] : [300]).forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * .12
        o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.14, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .25)
        o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .3)
      })
    } catch (_) { }
  }
  // Kayıt yalnızca bellekte tutulur; dosyaya ya da internete yazılmaz.
  let kayitci, akis
  const kayit = {
    var: () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder),
    async basla() {
      dur(); arkaSus(); akis = await navigator.mediaDevices.getUserMedia({ audio: true })
      const parca = [], a = akis, k = kayitci = new MediaRecorder(a)
      k.ondataavailable = e => parca.push(e.data)
      k.sonuc = new Promise(r => { k.onstop = () => { a.getTracks().forEach(t => t.stop()); r(URL.createObjectURL(new Blob(parca, { type: k.mimeType }))) } })
      k.start()
    },
    async bitir() { if (!kayitci) return null; const k = kayitci; kayitci = null; if (k.state !== 'inactive') k.stop(); return k.sonuc },
    suruyor: () => !!kayitci,
  }
  return {
    cal, dur, anlat, tin, kayit, el,
    uzak: a => { const [t, k] = a.split('/'); return UZAK[t] ? UZAK[t](k) : '' },
    async calUrl(u) { dur(); arkaSus(); el.volume = 1; try { return await tek(u) } catch (_) { return false } },
    ayet: k => { const [s, a] = k.split(':'); return 'sure/' + p3(s) + p3(a) },
    kelime: k => 'kelime/' + k.split(':').map(p3).join('_'),
    bekle: ms => { const b = sira; return new Promise(r => setTimeout(() => r(b === sira), ms)) },
  }
})()
