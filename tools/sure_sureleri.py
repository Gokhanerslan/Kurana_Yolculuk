"""www/js/sure-sn.js dosyasını üretir: her ayet ve dua kaydının süresi, saniye. Ezber ekranı toplam süreyi bununla hesaplar."""
import json, subprocess, concurrent.futures as cf
from pathlib import Path
KOK = Path(__file__).resolve().parent.parent
def sn(p): return p.stem, round(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(p)], capture_output=True, text=True, check=True).stdout), 1)
with cf.ThreadPoolExecutor(4) as e: d = dict(e.map(sn, sorted((KOK / 'www/audio/sure').glob('*.mp3')) + sorted((KOK / 'www/audio/dua').glob('*.mp3'))))
(KOK / 'www/js/sure-sn.js').write_text('// tools/sure_sureleri.py tarafından üretildi\nwindow.SURE_SN=' + json.dumps(d, separators=(',', ':')) + '\n')
print(len(d), 'ayet', round(sum(d.values()) / 60), 'dakika')
