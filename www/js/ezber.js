// Ezberlenecekler: sureler ve namaz duaları aynı biçimde, küçük parçalara bölünmüş olarak verilir.
window.Ezber = (() => {
  const NAMAZ = ['1', '105', '106', '107', '108', '109', '110', '111', '112', '113', '114'] // mushaf sırası
  const DUA = ['subhaneke', 'euzu', 'azim', 'semi', 'hamd', 'ala', 'tahiyyat', 'salli', 'barik', 'rabbena', 'rabbenagfirli', 'kunut1', 'kunut2', 'selam', 'ente'] // namazdaki sıra
  // Cümle uzunsa burada adı geçen sözden sonra da bölünür
  const BOL = { kunut1: ['aleykel hayra'], kunut2: ['nescüdü', 'nahfidü', 'nahşâ azâbeke'] }
  const sade = s => s.toLocaleLowerCase('tr').replace(/[^a-zçğışöüâîû]/g, '')
  /** Okunuşun her parçasının bittiği yere en yakın Arapça kelime sınırı. parcalar: okunuş parçaları */
  function hizala(kelimeler, parcalar) {
    const top = kelimeler.map((_, i) => sade(Okunus.oku(kelimeler.slice(0, i + 1), false)).length), tum = sade(parcalar.join('')).length, oran = top.at(-1) / tum; let t = 0
    return parcalar.map((p, i) => { if (i === parcalar.length - 1) return kelimeler.length; t += sade(p).length * oran; let en = 0; top.forEach((x, j) => { if (Math.abs(x - t) < Math.abs(top[en] - t)) en = j }); return en + 1 })
  }
  function duaParca(k) {
    const d = DUALAR[k], w = d.ar.split(' ')
    if (d.ses) return [{ k: 'd:1', w: w.map(x => [x, []]), o: d.oku, f: d.ses[0] }] // kaydı olan dua bölünmez
    let l = d.oku.match(/[^.]+\.?/g).map(x => x.trim())
    for (const b of BOL[k] || []) l = l.flatMap(x => { const i = x.indexOf(b); return i < 0 || i + b.length >= x.length - 1 ? [x] : [x.slice(0, i + b.length), x.slice(i + b.length).trim()] })
    const s = hizala(w, l); return l.map((o, i) => ({ k: 'd:' + (i + 1), w: w.slice(i ? s[i - 1] : 0, s[i]).map(x => [x, []]), o }))
  }
  const on = {}
  /** id: sure numarası ya da "d-" ile dua. {id, ad, ay:[parça], dua?, yer?, anlam?, diyanet?, bit: bitti anahtarı, haf: hafıza öğesi} */
  function bul(id) {
    if (on[id]) return on[id]
    if (id && id.startsWith('d-')) { const k = id.slice(2), d = DUALAR[k]; return d && DUA.includes(k) ? on[id] = { id, ad: d.ad, dua: k, yer: d.yer, anlam: d.anlam, diyanet: d.diyanet, sesli: !!d.ses, ay: duaParca(k), bit: 'd:' + k, haf: 'd:' + k } : null }
    const s = VERI.sureler.find(x => x.id === id); return s ? on[id] = { ...s, sesli: true, bit: 's' + id, haf: 's:' + id } : null
  }
  const BOLUM = { sureler: NAMAZ, dualar: DUA.map(k => 'd-' + k) }
  return { bul, hizala, sade, BOLUM, diger: () => VERI.sureler.map(s => s.id).filter(i => !NAMAZ.includes(i)), bolum: id => id.startsWith('d-') ? 'dualar' : 'sureler' }
})()
