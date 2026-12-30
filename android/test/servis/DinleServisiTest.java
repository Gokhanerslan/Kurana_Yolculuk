package app.kuranayolculuk;

import static org.junit.Assert.*;
import static org.robolectric.Shadows.shadowOf;

import android.app.Notification;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.media.AudioManager;
import android.media.MediaPlayer;
import org.json.JSONObject;
import org.junit.*;
import org.junit.runner.RunWith;
import org.robolectric.*;
import org.robolectric.android.controller.ServiceController;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.*;

/** Arkada çalmayı Android benzetim ortamında gerçekten çalıştırır. Çalıştırma: tools/test_android.sh */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = {23, 28, 34})
public class DinleServisiTest {
    static final String[] KEVSER = { "sure/001001", "sure/108001", "sure/108002", "sure/108003" };
    static final int MS = 5000;
    ServiceController<DinleServisi> c; DinleServisi s; int hazirlanan;
    Context app = RuntimeEnvironment.getApplication();

    @Before public void kur() {
        DinleServisi.durum = ""; hazirlanan = 0;
        ShadowMediaPlayer.setMediaInfoProvider(d -> { hazirlanan++; return new ShadowMediaPlayer.MediaInfo(MS, 0); });
        c = Robolectric.buildService(DinleServisi.class).create(); s = c.get();
    }
    void gonder(Intent i) { s.onStartCommand(i, 0, 1); }
    void komut(String k) { gonder(new Intent(app, DinleServisi.class).setAction(k)); }
    void basla(int tekrar, int dakika) { gonder(new Intent(app, DinleServisi.class).setAction("basla").putExtra("id", "108").putExtra("ad", "Kevser").putExtra("dosyalar", KEVSER).putExtra("tekrar", tekrar).putExtra("dakika", dakika)); }
    void gec(long ms) { for (long i = 0; i < ms; i += 50) ShadowLooper.idleMainLooper(50, java.util.concurrent.TimeUnit.MILLISECONDS); }
    JSONObject durum() throws Exception { return new JSONObject(DinleServisi.durum); }
    Notification bildirim() { return shadowOf((NotificationManager) app.getSystemService(Context.NOTIFICATION_SERVICE)).getNotification(1); }

    @Test public void onTekrarCalipBiter() throws Exception {
        basla(10, 0);
        assertNotNull("ön plan hizmeti", shadowOf(s).getLastForegroundNotification());
        assertEquals("Kevser", shadowOf(bildirim()).getContentTitle().toString()); assertEquals("1. tekrar / 10", shadowOf(bildirim()).getContentText().toString()); assertEquals(2, bildirim().actions.length);
        gec(23000); assertEquals(1, durum().getInt("biten")); assertEquals("2. tekrar / 10", shadowOf(bildirim()).getContentText().toString());
        gec(10 * 23000); assertEquals(10, durum().getInt("bitti")); assertTrue(shadowOf(s).isStoppedBySelf());
        assertEquals("10 tekrar x 4 dosya", 40, hazirlanan);
        c.destroy(); assertEquals("bitiş bilgisi ekrana kalır", 10, durum().getInt("bitti"));
    }
    @Test public void yarimSaatSureyiYaridaKesmez() throws Exception {
        basla(0, 30); gec(29 * 60000); assertFalse(durum().has("bitti")); assertTrue(durum().getLong("gecenMs") > 28 * 60000);
        gec(2 * 60000); assertTrue(durum().has("bitti")); assertEquals(0, hazirlanan % 4); assertEquals(hazirlanan / 4, durum().getInt("bitti"));
    }
    @Test public void duraklatDevamDurdur() throws Exception {
        basla(15, 0); gec(7000); komut("duraklat"); int n = hazirlanan; assertTrue(durum().getBoolean("duruyor")); gec(60000); assertEquals(n, hazirlanan);
        assertEquals("1. tekrar / 15, duraklatıldı", shadowOf(bildirim()).getContentText().toString()); assertFalse("dururken işlemci uyanık tutulmaz", ShadowPowerManager.getLatestWakeLock().isHeld());
        komut("devam"); gec(6000); assertTrue(hazirlanan > n); assertFalse(durum().getBoolean("duruyor")); assertTrue(ShadowPowerManager.getLatestWakeLock().isHeld());
        komut("dur"); assertEquals("", DinleServisi.durum); assertTrue(shadowOf(s).isStoppedBySelf()); int m = hazirlanan; gec(60000); assertEquals(m, hazirlanan);
        c.destroy(); assertFalse(ShadowPowerManager.getLatestWakeLock().isHeld());
    }
    @Test public void dosyaArasindaDuraklatilincaKaybolmaz() throws Exception {
        basla(10, 0); gec(5050); komut("duraklat"); gec(1000); komut("devam"); gec(23000); assertTrue(durum().getInt("biten") >= 1);
    }
    @Test public void telefonCalincaSusarSonraSurer() throws Exception {
        basla(10, 0); gec(1000); AudioManager.OnAudioFocusChangeListener l = shadowOf((AudioManager) app.getSystemService(Context.AUDIO_SERVICE)).getLastAudioFocusRequest().listener;
        l.onAudioFocusChange(AudioManager.AUDIOFOCUS_LOSS_TRANSIENT); assertTrue(durum().getBoolean("duruyor"));
        l.onAudioFocusChange(AudioManager.AUDIOFOCUS_GAIN); assertFalse(durum().getBoolean("duruyor"));
        l.onAudioFocusChange(AudioManager.AUDIOFOCUS_LOSS_TRANSIENT); komut("duraklat"); l.onAudioFocusChange(AudioManager.AUDIOFOCUS_GAIN); assertTrue("elle duraklatılan kendiliğinden başlamaz", durum().getBoolean("duruyor"));
    }
    @Test public void araVeHizUygulanir() throws Exception {
        gonder(new Intent(app, DinleServisi.class).setAction("basla").putExtra("id", "108").putExtra("ad", "Kevser").putExtra("dosyalar", KEVSER).putExtra("tekrar", 1).putExtra("bosluk", 7));
        assertEquals("sure/001001", durum().getString("dosya")); gec(5000 + 6000); assertEquals("ara dolmadan geçmez", 1, hazirlanan); gec(1500); assertEquals(2, hazirlanan); assertEquals("sure/108001", durum().getString("dosya"));
        gec(60000); assertEquals(1, durum().getInt("bitti"));
        // Ayet kadar ara, yavaş: 5 sn'lik ayetten sonra 5/0,5 + 0,8 saniye beklenir
        gonder(new Intent(app, DinleServisi.class).setAction("basla").putExtra("id", "108").putExtra("ad", "Kevser").putExtra("dosyalar", KEVSER).putExtra("tekrar", 1).putExtra("bosluk", -1).putExtra("hiz", .5f));
        int n = hazirlanan; gec(5000 + 10000); assertEquals(n, hazirlanan); gec(6500); assertEquals(n + 1, hazirlanan);
    }
    @Test public void kulaklikCikincaSusar() throws Exception {
        basla(10, 0); gec(1000); app.sendBroadcast(new Intent(AudioManager.ACTION_AUDIO_BECOMING_NOISY)); gec(100); assertTrue(durum().getBoolean("duruyor"));
    }
    @Test public void yeniSureOncekininYeriniAlir() throws Exception {
        basla(10, 0); gec(30000); basla(15, 0); assertEquals(15, durum().getInt("hedef")); assertEquals(0, durum().getInt("biten"));
    }
    @Test public void ekrandakiDugmeHizmetiBaslatir() throws Exception {
        AnaEkran e = Robolectric.buildActivity(AnaEkran.class).setup().get();
        android.webkit.WebView w = (android.webkit.WebView) ((android.view.ViewGroup) e.findViewById(android.R.id.content)).getChildAt(0);
        Object k = shadowOf(w).getJavascriptInterface("Android"); java.lang.reflect.Method m = k.getClass().getDeclaredMethod("arkaBasla", String.class); m.setAccessible(true);
        m.invoke(k, "{\"id\":\"108\",\"ad\":\"Kevser\",\"dosyalar\":[\"sure/001001\",\"sure/108001\"],\"dakika\":30,\"bosluk\":-1,\"hiz\":0.85}"); gec(100);
        Intent n = shadowOf(e).getNextStartedService(); assertEquals(DinleServisi.class.getName(), n.getComponent().getClassName());
        gonder(n); assertEquals(30 * 60000, durum().getLong("sureMs")); assertEquals(0, durum().getInt("hedef")); assertEquals("Kevser", durum().getString("ad")); assertEquals(-1, n.getIntExtra("bosluk", 0)); assertEquals(.85f, n.getFloatExtra("hiz", 1), .001);
        // Diyanet bağlantısı tarayıcıda açılır, başka adres açılmaz
        android.webkit.WebViewClient c = shadowOf(w).getWebViewClient(); shadowOf(e).clearNextStartedActivities();
        assertTrue(c.shouldOverrideUrlLoading(w, "https://example.com/")); assertNull(shadowOf(e).getNextStartedActivity());
        assertTrue(c.shouldOverrideUrlLoading(w, "https://namaz.diyanet.gov.tr/x.mp3")); assertEquals(Intent.ACTION_VIEW, shadowOf(e).getNextStartedActivity().getAction());
        assertFalse(c.shouldOverrideUrlLoading(w, "file:///android_asset/index.html"));
    }
}
