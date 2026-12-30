// Aralıklı tekrar: her öğe (harf, kelime, sure) unutulmaya yakın yeniden sorulur.
// Kayıt biçimi: {öğe: [adım, sorulacağı gün]}. Bilinirse aralık uzar, bilinmezse ertesi gün yeniden gelir.
window.Hafiza = (() => {
  const ARA = [1, 3, 7, 14, 30, 60, 120], KALICI = 4, OTURUM = 15
  const gun = () => { const t = new Date(); return Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5) }
  function isle(H, oge, bildi, g = gun()) {
    const m = H[oge]
    if (!m) H[oge] = [0, g + 1]
    else if (!bildi) H[oge] = [Math.max(0, m[0] - 2), g + 1]
    else if (m[1] <= g) { const a = Math.min(m[0] + 1, ARA.length - 1); H[oge] = [a, g + ARA[a]] } // günü gelmeden bilmek aralığı uzatmaz
  }
  const bekleyen = (H, g = gun()) => Object.keys(H).filter(k => H[k][1] <= g).sort((a, b) => H[a][1] - H[b][1] || H[a][0] - H[b][0])
  function ozet(H, g = gun()) {
    const v = Object.values(H)
    return { toplam: v.length, yeni: v.filter(m => m[0] === 0).length, pekisen: v.filter(m => m[0] > 0 && m[0] < KALICI).length, kalici: v.filter(m => m[0] >= KALICI).length,
      bugun: v.filter(m => m[1] <= g).length, sonraki: v.length ? Math.max(0, Math.min(...v.map(m => m[1])) - g) : null }
  }
  return { isle, bekleyen, ozet, gun, ARA, OTURUM }
})()
