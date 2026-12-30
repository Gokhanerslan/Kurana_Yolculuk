// Türkçe ders içeriği. Arapça örnekler data.js'ten gelir.
window.HARFLER = [
  // harf, ad, çıkış yeri, kısa tarif, kalın mı
  ['ا', 'Elif', 'Boğaz', 'Tek başına sesi yoktur. Hareke alınca boğazın en altından çıkar: e, i, ü. Üstünden sonra gelince sesi uzatır.'],
  ['ب', 'Be', 'Dudaklar', 'İki dudak birbirine değer. Türkçedeki b gibidir.'],
  ['ت', 'Te', 'Dil ucu', 'Dil ucu üst ön dişlerin dibine değer. İnce bir t sesidir.'],
  ['ث', 'Se', 'Dil ucu', 'Peltek s. Dil ucu üst ön dişlerin ucuna değer, hava yumuşakça sızar. Türkçede yoktur.'],
  ['ج', 'Cim', 'Dil ortası', 'Dilin ortası üst damağa değer. Türkçedeki c gibidir.'],
  ['ح', 'Ha', 'Boğaz', 'Boğazın ortasından, hırıltısız çıkar. Cama hohlar gibi, nefesli bir h.'],
  ['خ', 'Hı', 'Boğaz', 'Boğazın üst kısmından, hırıltılı ve kalın çıkar.', 1],
  ['د', 'Dal', 'Dil ucu', 'Dil ucu üst ön dişlerin dibine değer. Türkçedeki d gibidir.'],
  ['ذ', 'Zel', 'Dil ucu', 'Peltek z. Dil ucu üst ön dişlerin ucuna değer. İncedir.'],
  ['ر', 'Ra', 'Dil ucu', 'Dil ucu üst damağın ön kısmına dokunur. Fazla titretilmez. Yerine göre kalın ya da ince okunur.'],
  ['ز', 'Ze', 'Dil ucu', 'Dil ucu ön dişlere yaklaşır, ses ıslıklı çıkar. Türkçedeki z gibidir.'],
  ['س', 'Sin', 'Dil ucu', 'Dil ucu ön dişlere yaklaşır, ses ıslıklı ve ince çıkar. Türkçedeki s gibidir.'],
  ['ش', 'Şın', 'Dil ortası', 'Dilin ortası üst damağa yaklaşır. Türkçedeki ş gibidir.'],
  ['ص', 'Sad', 'Dil ucu', 'Sin harfinin yerinden çıkar ama kalındır. Dilin arkası yukarı kalkar, ağız içi dolar.', 1],
  ['ض', 'Dad', 'Dil yanı', 'Dilin yan kenarı üst azı dişlere dayanır. Kalındır. Türkçede yoktur; en çok çalışma isteyen harftir.', 1],
  ['ط', 'Tı', 'Dil ucu', 'Te harfinin yerinden çıkar ama kalın ve güçlüdür.', 1],
  ['ظ', 'Zı', 'Dil ucu', 'Zel gibi peltektir ama kalındır.', 1],
  ['ع', 'Ayn', 'Boğaz', 'Boğazın ortası hafifçe sıkılarak çıkar. Türkçede yoktur; dinleyerek öğrenilir.'],
  ['غ', 'Gayn', 'Boğaz', 'Boğazın üst kısmından çıkar. Gargara yapar gibi, kalın bir g ile ğ arası.', 1],
  ['ف', 'Fe', 'Dudaklar', 'Üst ön dişlerin ucu alt dudağın içine değer. Türkçedeki f gibidir.'],
  ['ق', 'Kaf', 'Dil kökü', 'Dilin en arkası, küçük dilin yanındaki yumuşak damağa değer. Kalın bir k sesidir.', 1],
  ['ك', 'Kef', 'Dil kökü', 'Kaf harfinin biraz önünden çıkar. İnce bir k sesidir.'],
  ['ل', 'Lam', 'Dil ucu', 'Dilin ön kenarı üst ön dişlerin damağına değer. Türkçedeki ince l gibidir.'],
  ['م', 'Mim', 'Dudaklar', 'İki dudak kapanır, ses burundan gelir.'],
  ['ن', 'Nun', 'Dil ucu', 'Dil ucu üst ön dişlerin damağına değer, ses burundan gelir.'],
  ['و', 'Vav', 'Dudaklar', 'Dudaklar yuvarlanır. Dişler dudağa değmez; İngilizcedeki w gibidir.'],
  ['ه', 'He', 'Boğaz', 'Boğazın en altından çıkan hafif bir h sesidir.'],
  ['لا', 'Lamelif', 'Dil ucu', 'Lam ile elifin birleşik yazılışıdır. Ayrı bir harf sesi yoktur; ikisi birlikte, uzatılarak lâ diye okunur.'],
  ['ي', 'Ye', 'Dil ortası', 'Dilin ortasından çıkar. Türkçedeki y gibidir.'],
].map(([h, ad, yer, tarif, kalin]) => ({ h, ad, yer, tarif, kalin: !!kalin, ses: 'harf/' + (h.length > 1 ? 'lamelif' : h.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')) }))

window.AYRIK = 'ادذرزو' // kendinden sonraki harfe bağlanmaz

window.UNITELER = [
  { ad: 'Harfler', alt: '29 harfi dinleyerek tanı', dersler: [0, 1, 2, 3, 4, 5, 6].map(i => ({ id: 'h' + i, tur: 'harf', bas: i * 4, son: i < 6 ? i * 4 + 4 : 29 }))
    .concat({ id: 'benzer', tur: 'benzer', ad: 'Benzeyen sesler', gruplar: ['سصث', 'تط', 'ذزظض', 'حخه', 'قك', 'اع'] }) },
  { ad: 'Harfler birleşiyor', alt: 'Kelimede harflerin şekli değişir', dersler: [{ id: 'sekil', tur: 'sekil', ad: 'Başta, ortada, sonda' }] },
  { ad: 'Harekeler', alt: 'Harfe ses veren işaretler', dersler: [
    { id: 'ustun', tur: 'hareke', ad: 'Üstün', isaret: 'ـَ', tarif: 'Harfin üstündeki eğik çizgidir. İnce harfleri e, kalın harfleri a sesiyle okutur.' },
    { id: 'esre', tur: 'hareke', ad: 'Esre', isaret: 'ـِ', tarif: 'Harfin altındaki eğik çizgidir. Harfi i sesiyle okutur. Kalın harflerde ı sesine yaklaşır.' },
    { id: 'otre', tur: 'hareke', ad: 'Ötre', isaret: 'ـُ', tarif: 'Harfin üstündeki küçük vav işaretidir. Harfi ü sesiyle, kalın harfleri u sesiyle okutur.' },
    { id: 'karisik', tur: 'hsinav', ad: 'Üçü bir arada' }] },
  { ad: 'Diğer işaretler', alt: 'Cezm, şedde, tenvin, uzatma', dersler: [
    { id: 'cezm', tur: 'kelime', ad: 'Cezm', liste: 'cezm', isaret: 'ـۡ', tarif: 'Harfin üstündeki küçük işarettir. Harfin harekesi yoktur; kendinden önceki harfe bağlanarak okunur.' },
    { id: 'sedde', tur: 'kelime', ad: 'Şedde', liste: 'sedde', isaret: 'ـّ', tarif: 'Harfi iki kere okutur. Önce önceki harfe bağlanır, sonra kendi harekesiyle okunur.' },
    { id: 'tenvin', tur: 'kelime', ad: 'Tenvin', liste: 'tenvin', isaret: 'ـًـٍـٌ', tarif: 'Çift harekedir. İki üstün en, iki esre in, iki ötre ün diye okunur; kalın harflerde an, ın, un olur. Sonunda yazılmayan bir nun sesi vardır.' },
    { id: 'uzatma', tur: 'kelime', ad: 'Uzatma', liste: 'uzatma', isaret: 'ا و ي', tarif: 'Üstünden sonra elif, ötreden sonra vav, esreden sonra ye gelirse ses bir elif miktarı uzar. Bir elif, bir parmağı kaldırıp indirecek kadar süredir.' }] },
  { ad: 'Okumaya başla', alt: 'Önce sen oku, sonra dinle', dersler: [
    { id: 'kisa', tur: 'kelime', ad: 'Kısa kelimeler', liste: 'kisa', once: 1, tarif: 'Önce kendin oku, sonra kelimeye dokunup doğrusunu dinle.' },
    { id: 'oku', tur: 'kelime', ad: 'Surelerden kelimeler', liste: 'oku', once: 1, tarif: 'Bunlar namaz surelerinde geçen kelimeler. Önce kendin oku, sonra dinle.' }] },
]

window.RENKLER = { med4: 'Uzun uzatma', med: 'Uzatma', gun: 'Burundan ses', kal: 'Kalkale', sus: 'Okunmaz ya da karışır' }

window.TECVID = {
  tabii: { ad: 'Medd-i tabiî', renk: 'med', tarif: 'Uzatma harfinden sonra sebep yoksa ses bir elif miktarı uzatılır.' },
  muttasil: { ad: 'Medd-i muttasıl', renk: 'med4', tarif: 'Uzatma harfi ile hemze aynı kelimede yan yana gelir. Dört elif miktarı uzatılır.' },
  munfasil: { ad: 'Medd-i munfasıl', renk: 'med4', tarif: 'Uzatma harfi kelimenin sonunda, hemze sonraki kelimenin başındadır. Bir elifle dört elif arasında uzatılabilir. Dinlediğin okuyuşa uy.' },
  lazim: { ad: 'Medd-i lâzım', renk: 'med4', tarif: 'Uzatma harfinden sonra şeddeli ya da cezimli harf gelir. Dört elif miktarı uzatılır.' },
  ariz: { ad: 'Medd-i ârız', renk: 'med', tarif: 'Kelimenin sonunda durunca oluşur. Bir elifle dört elif arasında uzatılabilir.' },
  gunne: { ad: 'Gunne', renk: 'gun', tarif: 'Şeddeli nun ve şeddeli mim okunurken ses burunda biraz tutulur.' },
  ihfa: { ad: 'İhfâ', renk: 'gun', tarif: 'Cezimli nun ya da tenvinden sonra on beş ihfâ harfinden biri gelirse nun gizlenir; ses burundan verilir.' },
  iklab: { ad: 'İklâb', renk: 'gun', tarif: 'Cezimli nun ya da tenvinden sonra be gelirse nun sesi mim sesine döner ve burunda tutulur.' },
  idgamg: { ad: 'İdgam-ı mea’l-gunne', renk: 'gun', tarif: 'Cezimli nun ya da tenvinden sonraki kelime ye, mim, nun ya da vav ile başlarsa nun o harfe katılır; ses burundan verilir.' },
  idgamsiz: { ad: 'İdgam-ı bilâ gunne', renk: 'sus', tarif: 'Cezimli nun ya da tenvinden sonra lam ya da ra gelirse nun okunmaz, doğrudan o harfe geçilir. Burundan ses verilmez.' },
  izhar: { ad: 'İzhâr', renk: '', tarif: 'Cezimli nun ya da tenvinden sonra boğaz harfi gelirse nun açıkça okunur. Boğaz harfleri: hemze, ha, hı, ayn, gayn, he.' },
  dudakidgam: { ad: 'Mim idgamı', renk: 'gun', tarif: 'Cezimli mimden sonra yine mim gelirse ikisi birleşir, ses burunda tutulur.' },
  dudakihfa: { ad: 'Dudak ihfâsı', renk: 'gun', tarif: 'Cezimli mimden sonra be gelirse mim hafifletilir, ses burunda tutulur.' },
  kalkale: { ad: 'Kalkale', renk: 'kal', tarif: 'Kaf, tı, be, cim ve dal harfleri cezimli olunca ya da üzerinde durulunca hafifçe sektirilir.' },
  semsi: { ad: 'Şemsî lam', renk: 'sus', tarif: 'Baştaki el takısının lamı okunmaz; sonraki harf şeddeli okunur.' },
  okunmaz: { ad: 'Okunmayan harf', renk: 'sus', tarif: 'Yazılır ama okunmaz. Önceki kelimeden geçerken baştaki elif düşer.' },
  lafzakalin: { ad: 'Allah lafzı, kalın', renk: '', tarif: 'Kendinden önceki harf üstün ya da ötreliyse, veya okumaya onunla başlanırsa Allah kelimesinin lamı kalın okunur.' },
  lafzaince: { ad: 'Allah lafzı, ince', renk: '', tarif: 'Kendinden önceki harf esreliyse Allah kelimesinin lamı ince okunur.' },
  rakalin: { ad: 'Kalın ra', renk: '', tarif: 'Ra harfi üstün ya da ötreli olunca kalın okunur. Cezimliyse önceki harfin harekesine bakılır.' },
  raince: { ad: 'İnce ra', renk: '', tarif: 'Ra harfi esreli olunca ince okunur. Cezimli ra da çoğunlukla esreden sonra ince okunur.' },
}
window.TECVID_GRUP = [
  ['Uzatmalar', ['tabii', 'muttasil', 'munfasil', 'lazim', 'ariz']],
  ['Cezimli nun ve tenvin', ['ihfa', 'izhar', 'iklab', 'idgamg', 'idgamsiz']],
  ['Burundan gelen ses', ['gunne', 'dudakidgam', 'dudakihfa']],
  ['Sektirme ve okunmayanlar', ['kalkale', 'semsi', 'okunmaz']],
  ['Kalın ve ince okuma', ['lafzakalin', 'lafzaince', 'rakalin', 'raince']],
]
