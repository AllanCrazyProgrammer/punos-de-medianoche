package io.github.allancrazyprogrammer.punosdemedianoche;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.SystemClock;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** La única pantalla: busca cambios, los baja y abre el juego en un WebView a pantalla completa. */
public class Principal extends Activity {
  static final String T = "Punos", RELEASE = "https://github.com/AllanCrazyProgrammer/punos-de-medianoche/releases/download/contenido/";
  static final String CASA = "appassets.androidplatform.net", INICIO = "https://" + CASA + "/index.html"; // el avance se guarda con esta dirección: no cambiarla
  static final long OTRA_VEZ = 30 * 60 * 1000L;
  final Handler h = new Handler(); FrameLayout raiz; WebView web; LinearLayout tapa; TextView que; ProgressBar barra; Button sigue; Juego juego; boolean abierto, buscando; long ultima; int caidas;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); setVolumeControlStream(AudioManager.STREAM_MUSIC);
    if (Build.VERSION.SDK_INT >= 28) try { WindowManager.LayoutParams p = getWindow().getAttributes(); WindowManager.LayoutParams.class.getField("layoutInDisplayCutoutMode").setInt(p, Build.VERSION.SDK_INT >= 30 ? 3 : 1); getWindow().setAttributes(p); } catch (Exception e) { Log.w(T, e); }
    raiz = new FrameLayout(this); raiz.setBackgroundColor(0xff0a080d); setContentView(raiz); portada(); entera();
    try { juego = new Juego(new File(getNoBackupFilesDir(), "juego"), RELEASE, new Juego.Fabrica() { public InputStream abre(String r) throws IOException { return getAssets().open("juego/" + r); } }); } catch (IOException e) { que.setText("La aplicación está dañada. Vuelve a instalarla."); return; }
    Log.i(T, "version " + juego.actual().nombre); actualiza();
  }

  // ---- pantalla mientras busca y baja
  int dp(float x) { return Math.round(x * getResources().getDisplayMetrics().density); }
  void portada() {
    tapa = new LinearLayout(this); tapa.setOrientation(LinearLayout.VERTICAL); tapa.setGravity(Gravity.CENTER); tapa.setBackgroundColor(0xff0a080d); tapa.setPadding(dp(32), dp(24), dp(32), dp(24));
    TextView t = new TextView(this); t.setText("Puños de Medianoche"); t.setTextColor(0xfff1e6d2); t.setTextSize(30); t.setTypeface(Typeface.SERIF, Typeface.BOLD); t.setGravity(Gravity.CENTER); tapa.addView(t);
    que = new TextView(this); que.setText("Buscando novedades"); que.setTextColor(0xffb9ab98); que.setTextSize(16); que.setGravity(Gravity.CENTER); que.setPadding(0, dp(12), 0, dp(12)); tapa.addView(que);
    barra = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal); barra.setIndeterminate(true); barra.setMax(1000); barra.setProgressTintList(ColorStateList.valueOf(0xffe0a84a)); tapa.addView(barra, new LinearLayout.LayoutParams(dp(260), dp(12)));
    sigue = new Button(this); sigue.setText("Jugar sin actualizar"); sigue.setAllCaps(false); sigue.setVisibility(View.INVISIBLE); sigue.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { abre(); } }); LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT); p.topMargin = dp(16); tapa.addView(sigue, p);
    raiz.addView(tapa, new FrameLayout.LayoutParams(-1, -1));
  }

  // ---- actualización: al abrir se espera; si el juego ya está abierto, baja callada y se aplica en la portada o la próxima vez
  void actualiza() {
    if (buscando) return; buscando = true; ultima = SystemClock.elapsedRealtime();
    new Thread("novedades") { @Override public void run() {
      boolean nueva = false;
      try {
        final Juego.Lista l = juego.busca(5000); Log.i(T, l == null ? "al dia" : "hay version " + l.nombre);
        if (l != null) {
          h.postDelayed(ofrece, 6000);
          juego.baja(l, new Juego.Avance() { long u; public void va(final long k, final long t) { long a = SystemClock.elapsedRealtime(); if (a - u < 80 && k < t) return; u = a; h.post(new Runnable() { public void run() { que.setText(String.format(Locale.US, "Bajando lo nuevo: %.1f de %.1f MB", k / 1048576f, t / 1048576f)); barra.setIndeterminate(false); barra.setProgress((int) (1000 * k / Math.max(1, t))); } }); } });
          nueva = true; Log.i(T, "bajada " + l.nombre);
        }
      } catch (Exception e) { Log.i(T, "sin novedades: " + e.getMessage()); }
      final boolean n = nueva; h.post(new Runnable() { public void run() { h.removeCallbacks(ofrece); buscando = false; if (isFinishing()) return; if (!abierto) abre(); else if (n) recarga(); } });
    } }.start();
  }
  final Runnable ofrece = new Runnable() { public void run() { if (!abierto) sigue.setVisibility(View.VISIBLE); } };
  void recarga() { if (web != null) web.evaluateJavascript("!!(window.juego&&juego.listo&&!juego.f&&juego.pan==='titulo')", new ValueCallback<String>() { public void onReceiveValue(String v) { if ("true".equals(v)) { juego.arranca(); web.reload(); vigila(); } } }); }

  // ---- el juego
  void abre() {
    if (abierto || isDestroyed()) return; abierto = true; // si Android rehízo la pantalla mientras buscaba cambios, la vieja no debe abrir otro juego detrás
    juego.arranca(); creaWeb(); Matcher m = Pattern.compile("Chrome/(\\d+)").matcher(web.getSettings().getUserAgentString());
    if (m.find() && Integer.parseInt(m.group(1)) < 89) { que.setText("Este teléfono tiene un navegador interno viejo. Actualiza «Android System WebView» en Play Store y vuelve a abrir el juego."); barra.setVisibility(View.GONE); sigue.setVisibility(View.GONE); return; }
    web.loadUrl(INICIO); vigila();
  }
  @SuppressLint("SetJavaScriptEnabled") void creaWeb() {
    if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true); // solo en el APK de prueba
    web = new WebView(this); web.setBackgroundColor(0xff0a080d); web.setOverScrollMode(View.OVER_SCROLL_NEVER); web.setVerticalScrollBarEnabled(false); web.setHorizontalScrollBarEnabled(false); web.setHapticFeedbackEnabled(false); web.setOnLongClickListener(new View.OnLongClickListener() { public boolean onLongClick(View v) { return true; } });
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100); s.setSupportZoom(false); s.setCacheMode(WebSettings.LOAD_NO_CACHE);
    web.setWebChromeClient(new WebChromeClient() { @Override public boolean onConsoleMessage(ConsoleMessage m) { Log.i(T, "consola " + m.messageLevel() + " " + m.message() + " " + m.sourceId() + ":" + m.lineNumber()); return true; } });
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return CASA.equals(r.getUrl().getHost()) ? sirve(r.getUrl()) : null; }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String u) { if (u.startsWith("https://" + CASA + "/")) return false; try { if (u.startsWith("https://")) startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); } catch (Exception e) { Log.w(T, e); } return true; }
      @Override public void onPageFinished(WebView v, String u) { if (tapa.getParent() != null) h.postDelayed(new Runnable() { public void run() { raiz.removeView(tapa); enfoca(); } }, 120); else enfoca(); }
      /* sustituye al de Android 8 en adelante */ public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { Log.w(T, "el WebView se cerro"); raiz.removeView(v); v.destroy(); web = null; abierto = false; if (++caidas > 4) finish(); else abre(); return true; } // se acabó la memoria: vuelve a empezar en vez de cerrarse
    });
    raiz.addView(web, 0, new FrameLayout.LayoutParams(-1, -1));
  }
  WebResourceResponse sirve(Uri u) {
    String r = u.getPath(); r = r == null || r.length() < 2 ? "index.html" : r.substring(1); InputStream e = null; try { e = juego.abre(r); } catch (IOException x) { Log.w(T, x); }
    Map<String, String> c = Collections.singletonMap("Cache-Control", "no-cache"); if (e == null) return new WebResourceResponse("text/plain", "utf-8", 404, "No existe", c, new java.io.ByteArrayInputStream(new byte[0]));
    String t = r.endsWith(".html") ? "text/html" : r.endsWith(".js") ? "text/javascript" : r.endsWith(".css") ? "text/css" : r.endsWith(".json") ? "application/json" : r.endsWith(".webp") ? "image/webp" : r.endsWith(".mp3") ? "audio/mpeg" : r.endsWith(".woff2") ? "font/woff2" : r.endsWith(".txt") ? "text/plain" : "application/octet-stream";
    return new WebResourceResponse(t, t.startsWith("text/") || t.endsWith("json") ? "utf-8" : null, 200, "OK", c, e);
  }
  // pregunta hasta que el juego llegue a la portada; con eso la versión queda aprobada
  void vigila() { final WebView w = web; h.postDelayed(new Runnable() { int n; public void run() { if (w != web || web == null) return; final Runnable yo = this; web.evaluateJavascript("!!(window.juego&&juego.listo)", new ValueCallback<String>() { public void onReceiveValue(String v) { if ("true".equals(v)) { juego.sirve(); Log.i(T, "listo " + juego.actual().nombre); } else if (++n < 300) h.postDelayed(yo, 1000); } }); } }, 1000); }

  // ---- teléfono
  void entera() { getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY); }
  void enfoca() { if (web != null && tapa.getParent() == null) web.requestFocus(); } // sin esto, un control no llega al juego hasta tocar la pantalla
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) { entera(); enfoca(); } }
  @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); }
  @Override protected void onResume() { super.onResume(); entera(); if (web != null) web.onResume(); if (abierto && juego != null && SystemClock.elapsedRealtime() - ultima > OTRA_VEZ) actualiza(); }
  @Override protected void onDestroy() { h.removeCallbacksAndMessages(null); if (web != null) { raiz.removeView(web); web.destroy(); web = null; } super.onDestroy(); }
  // atrás: en la pelea pone la pausa, en los menús vuelve y en la portada sale
  @Override public void onBackPressed() {
    if (web == null || !abierto) { moveTaskToBack(true); return; }
    web.evaluateJavascript("(function(){var j=window.juego;if(!j||!j.listo)return 0;if(j.f){dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape',cancelable:true}));return 1}if(j.pan==='titulo')return 0;var b=[].slice.call(document.querySelectorAll('#pant button')).filter(function(b){return /^(Volver|Salir|Inicio|Menú)/.test(b.textContent.trim())})[0];if(!b)return 0;b.click();return 1})()", new ValueCallback<String>() { public void onReceiveValue(String v) { if (!"1".equals(v)) moveTaskToBack(true); } });
  }
}
