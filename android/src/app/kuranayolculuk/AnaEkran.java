package app.kuranayolculuk;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Uygulama paketinin içindeki www klasörünü gösterir. Tek dış bağlantı Diyanet'in dua kayıtlarıdır; onu tarayıcı açar. */
public class AnaEkran extends Activity {
    private WebView web;
    private TextToSpeech tts;
    private volatile boolean ttsHazir;
    private PermissionRequest bekleyen;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.addJavascriptInterface(new Kopru(), "Android");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                if (url.startsWith("file:///android_asset/")) return false;
                if (url.startsWith("https://namaz.diyanet.gov.tr/"))
                    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (ActivityNotFoundException e) { /* tarayıcı yok */ }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onPermissionRequest(final PermissionRequest r) {
                runOnUiThread(new Runnable() { @Override public void run() { mikrofon(r); } });
            }
        });
        setContentView(web);
        tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
            @Override public void onInit(int d) {
                if (d == TextToSpeech.SUCCESS) {
                    ttsHazir = tts.setLanguage(new Locale("tr", "TR")) >= TextToSpeech.LANG_AVAILABLE;
                    tts.setSpeechRate(0.95f);
                }
            }
        });
        if (b == null || web.restoreState(b) == null) web.loadUrl("file:///android_asset/index.html");
    }

    private void mikrofon(PermissionRequest r) {
        for (String k : r.getResources()) {
            if (!PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(k)) continue;
            if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                r.grant(new String[] { PermissionRequest.RESOURCE_AUDIO_CAPTURE });
            } else {
                bekleyen = r;
                requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, 1);
            }
            return;
        }
        r.deny();
    }

    @Override public void onRequestPermissionsResult(int kod, String[] izin, int[] sonuc) {
        if (kod != 1 || bekleyen == null) return;
        if (sonuc.length > 0 && sonuc[0] == PackageManager.PERMISSION_GRANTED)
            bekleyen.grant(new String[] { PermissionRequest.RESOURCE_AUDIO_CAPTURE });
        else bekleyen.deny();
        bekleyen = null;
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.geriTusu ? geriTusu() : false", new android.webkit.ValueCallback<String>() {
            @Override public void onReceiveValue(String v) {
                if ("true".equals(v)) return;
                if (web.canGoBack()) web.goBack(); else finish();
            }
        });
    }

    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
    @Override protected void onPause() { super.onPause(); if (tts != null) tts.stop(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { if (tts != null) tts.shutdown(); web.destroy(); super.onDestroy(); }

    private class Kopru {
        /** Öğrencinin ilerlemesi: telefonda, uygulamanın kendi deposunda durur. */
        @JavascriptInterface public String oku() { return getSharedPreferences("ilerleme", MODE_PRIVATE).getString("durum", ""); }
        @JavascriptInterface public void yaz(String m) { getSharedPreferences("ilerleme", MODE_PRIVATE).edit().putString("durum", m).commit(); }
        /** Ezber için arkada çalma: {id, ad, dosyalar, tekrar | dakika} */
        @JavascriptInterface public void arkaBasla(String m) {
            try {
                JSONObject o = new JSONObject(m); JSONArray d = o.getJSONArray("dosyalar"); String[] l = new String[d.length()];
                for (int i = 0; i < l.length; i++) l[i] = d.getString(i);
                final Intent n = new Intent(AnaEkran.this, DinleServisi.class).setAction(DinleServisi.BASLA).putExtra("id", o.getString("id")).putExtra("ad", o.getString("ad"))
                    .putExtra("dosyalar", l).putExtra("tekrar", o.optInt("tekrar")).putExtra("dakika", o.optInt("dakika"))
                    .putExtra("bosluk", o.optInt("bosluk")).putExtra("hiz", (float) o.optDouble("hiz", 1));
                DinleServisi.durum = "";
                runOnUiThread(new Runnable() { @Override public void run() {
                    if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
                        requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, 2); // verilmese de çalar
                    if (Build.VERSION.SDK_INT >= 26) startForegroundService(n); else startService(n);
                } });
            } catch (org.json.JSONException e) { throw new IllegalArgumentException(e); }
        }
        @JavascriptInterface public void arkaKomut(String is) { if (!DinleServisi.durum.isEmpty() && !DinleServisi.durum.contains("\"bitti\"")) startService(new Intent(AnaEkran.this, DinleServisi.class).setAction(is)); else DinleServisi.durum = ""; }
        /** Telefonun yazı boyu ayarı; yeni kişinin yazısı buna göre başlar. */
        @JavascriptInterface public float yaziOlcegi() { return getResources().getConfiguration().fontScale; }
        @JavascriptInterface public String arkaDurum() { return DinleServisi.durum; }
        /** Yalnızca Türkçe anlatım için; Arapça metin buraya gönderilmez. */
        @JavascriptInterface public void konus(final String m) {
            if (ttsHazir) tts.speak(m, TextToSpeech.QUEUE_FLUSH, null, "anlat");
        }
        @JavascriptInterface public void sus() { if (tts != null) tts.stop(); }
    }
}
