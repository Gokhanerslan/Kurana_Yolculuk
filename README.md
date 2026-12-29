# Kur'an'a Yolculuk

Sıfırdan, dinleyerek Kur'an öğrenme uygulaması. Reklam, üyelik ve takip yoktur.

- **Dersler:** 28 harf, benzeyen sesler, harflerin kelimedeki şekilleri, harekeler, cezm, şedde, tenvin, uzatma, okuma
- **Sureler:** Fâtiha, Duhâ–Nâs arası ve Âyetel Kürsî. Tekrar, yavaşlatma, "Ben de okuyayım" arası, tecvid renkleri, meal
- **Tecvid:** 20 konu, her biri ayet içinde sesli örnekle
- Aynı telefonda birden çok kişi; büyük yazı ve çocuk modu

Uygulama hoca yerine geçmez. Özellikle ض ع ح ق gibi harfleri bir hocaya dinletmek gerekir.

## Çalıştırma

`www/index.html` tarayıcıda açılır; kurulum gerekmez.

```sh
npm install --ignore-scripts
npm run data    # metin, tecvid ve örnek kelimeler (www/js/data.js)
npm run audio   # sure ve kelime sesleri (ffmpeg gerekir; depoya konmaz)
npm test        # Playwright gerekir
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
| Arayüz yazı tipleri | Baloo 2, Nunito (OFL) |
