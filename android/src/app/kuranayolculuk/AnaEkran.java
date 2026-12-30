package app.kuranayolculuk;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.util.Locale;

/** Uygulama paketinin içindeki www klasörünü gösterir. Dışarıya hiçbir sayfa açmaz. */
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
                return !url.startsWith("file:///android_asset/");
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
        if (bekleyen == null) return;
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
        /** Yalnızca Türkçe anlatım için; Arapça metin buraya gönderilmez. */
        @JavascriptInterface public void konus(final String m) {
            if (ttsHazir) tts.speak(m, TextToSpeech.QUEUE_FLUSH, null, "anlat");
        }
        @JavascriptInterface public void sus() { if (tts != null) tts.stop(); }
    }
}
