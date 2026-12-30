package app.kuranayolculuk;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.MediaPlayer;
import android.media.PlaybackParams;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import org.json.JSONException;
import org.json.JSONObject;

/** Ezber için sureyi ekran kapalıyken de tekrar tekrar çalar. */
public class DinleServisi extends Service {
    static final String BASLA = "basla", DURAKLAT = "duraklat", DEVAM = "devam", DUR = "dur";
    private static final String KANAL = "dinle";
    /** Ekranın okuduğu durum; boş metin: çalan bir şey yok. */
    static volatile String durum = "";

    private final Handler el = new Handler(Looper.getMainLooper());
    private MediaPlayer cal;
    private MediaSession oturum;
    private PowerManager.WakeLock kilit;
    private AudioManager ses;
    private Tekrarci t;
    private String[] dosyalar;
    private String id, ad;
    private boolean duruyor, odakBekliyor, hazir, kayitli;
    private long gecen, sonBaslama;   // duraklatılan süre sayılmaz
    private int bosluk;               // her ayetten sonra beklenecek saniye; -1: ayetin kendisi kadar (dinleyen de okusun diye)
    private float hiz = 1f;

    private final AudioManager.OnAudioFocusChangeListener odak = new AudioManager.OnAudioFocusChangeListener() {
        @Override public void onAudioFocusChange(int d) {
            if (d == AudioManager.AUDIOFOCUS_GAIN) { if (odakBekliyor) devam(); }
            else if (!duruyor) { duraklat(); odakBekliyor = d != AudioManager.AUDIOFOCUS_LOSS; } // telefon çalınca susar, bitince sürer
        }
    };
    private final BroadcastReceiver kulaklik = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) { if (!duruyor) duraklat(); }
    };
    private final Runnable sonraki = new Runnable() { @Override public void run() { dosyaCal(); } };

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent i, int f, int no) {
        String is = i == null ? null : i.getAction();
        if (BASLA.equals(is)) basla(i);
        else if (t == null || is == null) stopSelf();
        else if (DURAKLAT.equals(is)) duraklat();
        else if (DEVAM.equals(is)) devam();
        else if (DUR.equals(is)) bitir(false);
        return START_NOT_STICKY;
    }

    private void basla(Intent i) {
        el.removeCallbacks(sonraki);
        id = i.getStringExtra("id"); ad = i.getStringExtra("ad"); dosyalar = i.getStringArrayExtra("dosyalar");
        t = new Tekrarci(dosyalar.length, i.getIntExtra("tekrar", 0), i.getIntExtra("dakika", 0) * 60000L);
        bosluk = i.getIntExtra("bosluk", 0); hiz = i.getFloatExtra("hiz", 1f);
        gecen = 0; duruyor = false; odakBekliyor = false; hazir = false;
        if (oturum == null) kur();
        if (Build.VERSION.SDK_INT >= 29) startForeground(1, bildirim(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        else startForeground(1, bildirim());
        ses.requestAudioFocus(odak, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN);
        sonBaslama = SystemClock.elapsedRealtime();
        dosyaCal();
    }

    private void kur() {
        ses = (AudioManager) getSystemService(AUDIO_SERVICE);
        kilit = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "kuranayolculuk:dinle");
        kilit.setReferenceCounted(false);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel k = new NotificationChannel(KANAL, "Arkada dinleme", NotificationManager.IMPORTANCE_LOW);
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(k);
        }
        oturum = new MediaSession(this, "dinle");
        oturum.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { devam(); }
            @Override public void onPause() { duraklat(); }
            @Override public void onStop() { bitir(false); }
        });
        oturum.setActive(true);
        registerReceiver(kulaklik, new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY)); kayitli = true;
        cal = new MediaPlayer();
        cal.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
        cal.setOnCompletionListener(new MediaPlayer.OnCompletionListener() { @Override public void onCompletion(MediaPlayer m) { dosyaBitti(); } });
        cal.setOnErrorListener(new MediaPlayer.OnErrorListener() { @Override public boolean onError(MediaPlayer m, int a, int b) { bitir(false); return true; } });
    }

    private long gecenSure() { return gecen + (duruyor ? 0 : SystemClock.elapsedRealtime() - sonBaslama); }

    private void dosyaCal() {
        if (duruyor || t == null) return;
        try {
            hazir = false; uyanikKal(); cal.reset();
            AssetFileDescriptor a = getAssets().openFd("audio/" + dosyalar[t.sira] + ".mp3");
            try { cal.setDataSource(a.getFileDescriptor(), a.getStartOffset(), a.getLength()); } finally { a.close(); }
            cal.prepare(); hazir = true; baslat();
            if (t.tekrarBasi()) yenile(); else yazDurum();
        } catch (Exception e) { android.util.Log.w("KuranaYolculuk", "calinamadi", e); bitir(false); }
    }

    /** Her dosyada yenilenir; böylece saatlerce sürse de işlemci uyumaz, bir şey ters giderse de sonsuza dek açık kalmaz. */
    private void uyanikKal() { kilit.acquire(30 * 60000L); }

    private void baslat() {
        cal.start();
        if (hiz != 1f) try { cal.setPlaybackParams(new PlaybackParams().setSpeed(hiz)); }
        catch (RuntimeException e) { android.util.Log.w("KuranaYolculuk", "hiz desteklenmiyor", e); } // normal hızla sürer
    }

    private long bekleme() {
        long ara = t.tekrarBasi() ? 900 : 150;
        return bosluk < 0 ? Math.max(ara, (long) (cal.getDuration() / hiz) + 800) : ara + bosluk * 1000L;
    }

    private void dosyaBitti() {
        hazir = false;
        if (t == null) return;
        if (!t.ilerle(gecenSure())) { bitir(true); return; }
        if (!duruyor) el.postDelayed(sonraki, bekleme());
    }

    private void duraklat() {
        odakBekliyor = false; // elle duraklatılan kendiliğinden başlamaz
        if (duruyor || t == null) return;
        gecen = gecenSure(); duruyor = true; el.removeCallbacks(sonraki);
        if (hazir) cal.pause();
        if (kilit.isHeld()) kilit.release(); // dururken pil harcamasın
        yenile();
    }

    private void devam() {
        if (!duruyor || t == null) return;
        duruyor = false; odakBekliyor = false; sonBaslama = SystemClock.elapsedRealtime();
        ses.requestAudioFocus(odak, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN);
        if (hazir) { uyanikKal(); baslat(); yenile(); } else dosyaCal();
    }

    private void bitir(boolean tamam) {
        el.removeCallbacks(sonraki);
        durum = tamam ? "{\"id\":" + JSONObject.quote(id) + ",\"bitti\":" + t.biten + "}" : "";
        t = null;
        stopForeground(true); stopSelf();
    }

    private void yazDurum() {
        try {
            durum = new JSONObject().put("id", id).put("ad", ad).put("biten", t.biten).put("hedef", t.hedef).put("sureMs", t.sureMs)
                .put("gecenMs", gecenSure()).put("duruyor", duruyor).put("dosya", dosyalar[t.sira]).toString();
        } catch (JSONException e) { durum = ""; }
    }

    private String ozet() {
        return (t.biten + 1) + ". tekrar" + (t.hedef > 0 ? " / " + t.hedef : ", " + t.sureMs / 60000 + " dakika") + (duruyor ? ", duraklatıldı" : "");
    }

    private void yenile() {
        yazDurum();
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(1, bildirim());
    }

    private PendingIntent niyet(String is) {
        return PendingIntent.getService(this, is.hashCode(), new Intent(this, DinleServisi.class).setAction(is), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    @SuppressWarnings("deprecation")
    private Notification bildirim() {
        oturum.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, ad).putString(MediaMetadata.METADATA_KEY_ARTIST, ozet()).build());
        oturum.setPlaybackState(new PlaybackState.Builder().setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_STOP)
            .setState(duruyor ? PlaybackState.STATE_PAUSED : PlaybackState.STATE_PLAYING, PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1f).build());
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, KANAL) : new Notification.Builder(this);
        return b.setSmallIcon(R.drawable.bildirim).setContentTitle(ad).setContentText(ozet()).setOngoing(true).setShowWhen(false)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setContentIntent(PendingIntent.getActivity(this, 0, new Intent(this, AnaEkran.class), PendingIntent.FLAG_IMMUTABLE))
            .addAction(new Notification.Action.Builder(duruyor ? android.R.drawable.ic_media_play : android.R.drawable.ic_media_pause, duruyor ? "Devam" : "Duraklat", niyet(duruyor ? DEVAM : DURAKLAT)).build())
            .addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel, "Durdur", niyet(DUR)).build())
            .setStyle(new Notification.MediaStyle().setMediaSession(oturum.getSessionToken()).setShowActionsInCompactView(0, 1)).build();
    }

    @Override public void onDestroy() {
        el.removeCallbacks(sonraki);
        if (cal != null) cal.release();
        if (oturum != null) oturum.release();
        if (ses != null) ses.abandonAudioFocus(odak);
        if (kayitli) unregisterReceiver(kulaklik);
        if (kilit != null && kilit.isHeld()) kilit.release();
        if (t != null) durum = "";
        super.onDestroy();
    }
}
