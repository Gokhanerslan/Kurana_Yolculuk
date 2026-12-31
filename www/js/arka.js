// Ezber için arkada çalma: her tekrar besmeleyle başlar. Telefonda Android'in müzik hizmeti (DinleServisi.java) çalar;
// ekran kapalıyken de sürer. Tarayıcıda aynı işi buradaki sade çalar yapar.
window.Arka = (() => {
  const p3 = n => String(n).padStart(3, '0'), A = window.Android && Android.arkaBasla ? Android : null
  // Fâtiha'nın ilk ayeti zaten besmeledir
  const dosya = a => a.f || 'sure/' + a.k.split(':').map(p3).join('')
  /** Ayar: {tur, tekrar, dakika, ilk, son, her, bosluk, hiz, besmele}. Bir tekrarda çalınacak dosyalar, sırasıyla */
  function dosyalar(s, a = {}) {
    const l = s.ay.slice((a.ilk || 1) - 1, a.son || s.ay.length).flatMap(x => Array(a.her || 1).fill(dosya(x)))
    return a.besmele === false || s.dua || l[0] === 'sure/001001' ? l : ['sure/001001', ...l]
  }
  const ara = (basi, b, sn, hiz) => b < 0 ? Math.max(basi ? 900 : 150, sn / hiz * 1000 + 800) : (basi ? 900 : 150) + b * 1000
  const sn = d => SURE_SN[d.split('/')[1]] || 5
  /** Bir tekrarın süresi, saniye */
  const tekrarSn = (s, a) => dosyalar(s, a).reduce((t, d, i) => t + sn(d) / (a.hiz || 1) + ara(!i, a.bosluk || 0, sn(d), a.hiz || 1) / 1000, 0)
  let w = null // tarayıcı çaları: {id, ad, dosyalar, tekrar, dakika, sira, biten, duruyor, gecen, t0, el}
  const gecen = () => w.gecen + (w.duruyor ? 0 : Date.now() - w.t0)
  function cal() {
    const b = w, calan = b.dosyalar[b.sira]; clearTimeout(b.zil); b.el.onended = () => {
      if (b !== w) return
      if (++b.sira === b.dosyalar.length) { b.sira = 0; b.biten++; if (b.tekrar ? b.biten >= b.tekrar : gecen() >= b.dakika * 6e4) { w = { id: b.id, bitti: b.biten }; return oturum() } }
      b.zil = setTimeout(cal, ara(!b.sira, b.bosluk || 0, b.el.duration || sn(calan), b.hiz || 1))
    }
    b.el.onerror = () => { const u = Ses.uzak(b.dosyalar[b.sira]); if (b === w && u && !b.el.src.startsWith(u)) { b.el.src = u; b.el.play().catch(() => { }) } }
    if (b.duruyor) return
    b.el.src = 'audio/' + calan + '.mp3'; b.el.playbackRate = b.el.defaultPlaybackRate = b.hiz || 1; b.el.play().catch(() => { }); oturum()
  }
  function oturum() {
    const m = navigator.mediaSession; if (!m || !window.MediaMetadata) return
    if (!w || w.bitti) { m.metadata = null; m.playbackState = 'none'; return }
    m.metadata = new MediaMetadata({ title: w.ad, artist: ozet(durum()) }); m.playbackState = w.duruyor ? 'paused' : 'playing'
    for (const [a, k] of [['play', 'devam'], ['pause', 'duraklat'], ['stop', 'dur']]) try { m.setActionHandler(a, () => komut(k)) } catch (_) { }
  }
  /** {id, ad, biten, hedef, sureMs, gecenMs, duruyor} çalarken; {id, bitti} tamamlanınca; null: bir şey yok */
  function durum() {
    if (A) try { return JSON.parse(A.arkaDurum()) } catch (_) { return null }
    return !w || w.bitti ? w : { id: w.id, ad: w.ad, biten: w.biten, hedef: w.tekrar || 0, sureMs: (w.dakika || 0) * 6e4, gecenMs: gecen(), duruyor: w.duruyor, dosya: w.dosyalar[w.sira] }
  }
  function basla(s, a) {
    Ses.dur(); const is = { id: s.id, ad: s.ad, dosyalar: dosyalar(s, a), [a.tur === 'sure' ? 'dakika' : 'tekrar']: a.tur === 'sure' ? a.dakika : a.tekrar, bosluk: a.bosluk || 0, hiz: a.hiz || 1 }
    if (A) return A.arkaBasla(JSON.stringify(is))
    if (w && w.el) { clearTimeout(w.zil); w.el.pause() }
    w = { ...is, sira: 0, biten: 0, duruyor: false, gecen: 0, t0: Date.now(), el: new Audio() }; cal()
  }
  function komut(k) {
    if (A) return A.arkaKomut(k)
    if (!w) return
    if (k === 'dur') { if (w.el) { clearTimeout(w.zil); w.el.pause() } w = null }
    else if (w.bitti) return
    else if (k === 'duraklat' && !w.duruyor) { w.gecen = gecen(); w.duruyor = true; clearTimeout(w.zil); w.el.pause() }
    else if (k === 'devam' && w.duruyor) { w.duruyor = false; w.t0 = Date.now(); if (w.el.ended || !w.el.src) cal(); else w.el.play().catch(() => { }) }
    oturum()
  }
  const caliyor = d => !!d && !d.bitti && !d.duruyor
  const ozet = d => `${d.biten + 1}. tekrar${d.hedef ? ' / ' + d.hedef : `, ${Math.min(Math.floor(d.gecenMs / 6e4), d.sureMs / 6e4)} / ${d.sureMs / 6e4} dakika`}${d.duruyor ? ', duraklatıldı' : ''}`
  return { basla, komut, durum, ozet, caliyor, dosyalar, dosya, tekrarSn, /** Uygulamada başka bir ses çalınca arkadaki susar */ sustur() { if (caliyor(durum())) komut('duraklat') } }
})()
