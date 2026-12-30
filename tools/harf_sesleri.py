#!/usr/bin/env python3
"""www/audio/harf içindeki harf adlarını hazırlar: python3 tools/harf_sesleri.py <arabic-alphabet-audio klasörü>
Kaynak: github.com/razunatmohammed88-cyber/arabic-alphabet-audio (MIT). Harfler tek başına söylenir ("bâ"), sonunda "-un" yoktur.
Aynı adlı dosyalar kayıt grubu (alfabe sırası) ve ses izinden ayrıldı: taa=ت taa'=ط, thaa=ث thaa'=ظ, haa=ح haa'=ه."""
import array, math, subprocess, sys
from pathlib import Path

KAYNAK, HEDEF = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / 'www/audio/harf'
ADLAR = dict(zip('ابتثجحخدذرزسشصضطظعغفقكلمنوهي', "alif baa taa thaa jiim haa khaa daal thaal raa zaay siin shiin saad daad taa' thaa' àyn ghayn faa qaaf kaaf laam miim nuun waaw haa' yaa".split()))
ADLAR['lamelif'] = 'laam_alif'
assert len(ADLAR) == 29
HZ, P = 44100, 441  # 10 ms pencere
for h, ad in ADLAR.items():
    ham = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(KAYNAK / f'{ad}.mp3'), '-ac', '1', '-ar', str(HZ), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    x = array.array('h', ham)
    e = [math.sqrt(sum(v * v for v in x[i:i + P]) / P) for i in range(0, len(x) - P, P)]
    tepe = max(e)
    ac = [i for i, v in enumerate(e) if v > tepe * 10 ** (-48 / 20)]       # sessiz harflerin zayıf başı ve sonu da kalsın
    bas, son = max(0, ac[0] - 7), min(len(e), ac[-1] + 16)
    kon = [v for v in e if v > tepe * 10 ** (-25 / 20)]
    rms = math.sqrt(sum(v * v for v in kon) / len(kon)) / 32768
    kazanc = min(10 ** (-15 / 20) / rms, 10 ** (-1 / 20) * 32768 / max(map(abs, x)))
    sure = (son - bas) / 100
    ad2 = f'{ord(h):04X}.mp3' if len(h) == 1 else h + '.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(HZ), '-ac', '1', '-i', '-', '-af',
                    f'volume={kazanc:.4f},afade=t=in:d=0.02,afade=t=out:st={sure - .1:.2f}:d=0.1,adelay=60', '-b:a', '96k', '-map_metadata', '-1', str(HEDEF / ad2)], input=x[bas * P:son * P].tobytes(), check=True)
    print(h, ad, ad2, f'{sure:.2f} sn', f'kazanç {20 * math.log10(kazanc):+.1f} dB')
