# Kur'an'a Yolculuk

Sıfırdan, dinleyerek Kur'an öğrenme uygulaması. Reklam, üyelik ve takip yoktur.

- **Dersler:** 29 harf (lamelif dahil), benzeyen sesler, harflerin kelimedeki şekilleri, harekeler, cezm, şedde, tenvin, uzatma, okuma
- **Sureler:** Fâtiha, Duhâ–Nâs arası ve Âyetel Kürsî. Tekrar, yavaşlatma, "Ben de okuyayım" arası, tecvid renkleri, meal
- **Namaz:** beş vakit ve vitir, adım adım çizimli anlatım (erkek ve kadın); namaz duaları okunuşu ve anlamıyla
- **Ezber sayfası:** sureler ve namaz duaları sırayla; her biri üç adım: dinle, parça parça ezberle (kelimeler gizlenir, ipucu açılır), kendini dene. Ezberlenen, aralıklı tekrara girer
- **Namaz sureleri:** mushaf sırasıyla; ezber için ekran kapalıyken de arkada çalar; tekrar sayısı ya da süre, ayet aralığı, her ayetin tekrarı, ayet arası boşluk, hız ve besmele ayarlanır
- **Tecvid:** 20 konu, her biri ayet içinde sesli örnekle
- **Günün tekrarı:** öğrenilen her harf, kelime ve sure 1, 3, 7, 14, 30, 60, 120 gün aralıklarla yeniden sorulur; bilinemeyen, bilinene kadar sorulur
- Aynı telefonda birden çok kişi; büyük yazı ve sesli anlatım seçenekleri

Uygulama hoca yerine geçmez. Özellikle ض ع ح ق gibi harfleri bir hocaya dinletmek gerekir.

## Çalıştırma

`www` klasörü herhangi bir web sunucusuyla açılır (ör. `python3 -m http.server -d www`). Dosyayı doğrudan açmayın: tarayıcı ilerlemeyi kaybedebilir.

```sh
npm install --ignore-scripts
npm run data    # metin, tecvid ve örnek kelimeler (www/js/data.js)
npm run audio   # sure ve kelime sesleri (ffmpeg gerekir; depoya konmaz)
npm test        # Playwright gerekir
node tools/test_okunus.cjs  # Türkçe okunuş, Quran.com kelime okunuşlarıyla karşılaştırılır
bash tools/test_java.sh  # arkada çalmanın tekrar sayımı
bash tools/test_android.sh  # arkada çalma hizmeti, Android 6, 9 ve 14 benzetiminde (önce npm run apk)
npm run apk     # build/KuranaYolculuk.apk
```

Sesler inmemişse uygulama onları internetten çalar. Hepsi paketteyse APK internet izni istemez.

## Kaynaklar

| Ne | Kaynak |
|---|---|
| Kur'an metni ve yazı tipi | KFGQPC Hafs, `@quran.ws/text` (CC BY 4.0) |
| Tecvid işaretleri | `@quran.ws/tajweed` (MIT), `@quran.ws/tajweed-rules` (CC BY 4.0) |
| Meal | `quran-cloud` (CC BY 4.0) |
| Sure sesleri | Mahmud Halil el-Husarî, muallim okuyuşu, everyayah.com |
| Kelime sesleri | Quran.com kelime kelime okuma |
| Harf adları | `razunatmohammed88-cyber/arabic-alphabet-audio` (MIT), `tools/harf_sesleri.py` ile hazırlandı |
| Namaz adımları | Diyanet Namaz Portalı (namaz.diyanet.gov.tr) ve islamveihsan.com ile karşılaştırıldı; anlatım ve çizimler bu uygulamanın |
| Namaz duaları | Metin: Diyanet Namaz Portalı. Diyanet’in ses kayıtları pakete kopyalanmaz, bağlantıyla açılır |
| Eûzü ve Rabbenâ duaları | Husarî, everyayah.com |
| Arayüz yazı tipleri | Baloo 2, Nunito (OFL) |
