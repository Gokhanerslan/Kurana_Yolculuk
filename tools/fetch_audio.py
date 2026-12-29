#!/usr/bin/env python3
"""Sure ve kelime seslerini www/audio altına indirir (depoya konmaz, telefon paketine girer).
--kontrol: yalnızca eksik var mı diye bakar.  --dogrula: kelime sıralarını Quran.com metniyle karşılaştırır.

Not: Quran.com API'sindeki audio_url, durak işaretinden sonraki kelimelerde bir fazla numara gösterir ve bazıları 404 verir.
Gerçek dosyalar kelime sırasıyla numaralıdır (31 ayette dosya sayısı ve ses süreleri ölçülerek doğrulandı); audio_url kullanmayın."""
import json, re, subprocess, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

KOK = Path(__file__).resolve().parent.parent
L = json.loads((KOK / 'tools/ses-listesi.json').read_text())
AU = KOK / 'www/audio'
p3 = lambda k: [f'{int(x):03d}' for x in k.split(':')]
IS = [(f"https://everyayah.com/data/Husary_Muallim_128kbps/{''.join(p3(k))}.mp3", AU / 'sure' / (''.join(p3(k)) + '.mp3'), '56k') for k in L['ayet']]
IS += [(f"https://audio.qurancdn.com/wbw/{'_'.join(p3(k))}.mp3", AU / 'kelime' / ('_'.join(p3(k)) + '.mp3'), '40k') for k in L['kelime']]


def getir(url):
    r = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    for i in range(3):
        try:
            return urllib.request.urlopen(r, timeout=30).read()
        except Exception as e:
            hata = e
    raise hata


def indir(x):
    url, hedef, hiz = x
    if hedef.exists():
        return
    try:
        hedef.parent.mkdir(parents=True, exist_ok=True)
        gec = hedef.with_suffix('.tmp.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '-', '-ac', '1', '-b:a', hiz, '-map_metadata', '-1', str(gec)], input=getir(url), check=True)
        gec.rename(hedef)
    except Exception as e:
        return f'{url}: {e}'


def iskelet(s):  # yalnız harf iskeleti: hareke ve yazım farkları atılır
    s = re.sub(r'[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff\u0640\u200c-\u200f\s]', '', s)
    return re.sub('[\u0671أإآا]', '', s).replace('ى', 'ي').replace('ۥ', '').replace('ۦ', '')


def dogrula():
    ayet = sorted({k.rsplit(':', 1)[0] for k in L['kelime']})
    def bak(a):
        v = json.loads(getir(f'https://api.quran.com/api/v4/verses/by_key/{a}?words=true&word_fields=text_uthmani'))['verse']
        w = {f"{a}:{x['position']}": x for x in v['words'] if x['char_type_name'] == 'word'}
        kotu = []
        for k, metin in L['kelime'].items():
            if k.rsplit(':', 1)[0] == a:
                x = w.get(k)
                if not x or iskelet(x['text_uthmani']) != iskelet(metin):
                    kotu.append((k, metin, x and x['text_uthmani']))
        return kotu
    with ThreadPoolExecutor(12) as h:
        kotu = [y for x in h.map(bak, ayet) for y in x]
    print(len(L['kelime']), 'kelime karşılaştırıldı,', len(kotu), 'uyuşmazlık', *kotu, sep='\n')
    return bool(kotu)


if '--kontrol' in sys.argv:
    eksik = sum(not h.exists() for _, h, _ in IS)
    print('eksik ses:', eksik, '/', len(IS))
    sys.exit(eksik > 0)
if '--dogrula' in sys.argv:
    sys.exit(dogrula())
with ThreadPoolExecutor(16) as h:
    hatalar = [x for x in h.map(indir, IS) if x]
print(len(IS) - len(hatalar), 'ses hazır,', len(hatalar), 'hata', *hatalar[:10], sep='\n')
sys.exit(bool(hatalar))
