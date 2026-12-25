package cd.salem.proches;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.ContactsContract.CommonDataKinds.Phone;
import android.provider.Settings;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import org.json.JSONObject;

public class MainActivity extends Activity {
  private static MainActivity live;
  private WebView web;
  private boolean ready;
  private String go;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    Notifs.channels(this);
    web = new WebView(this);
    web.setBackgroundColor(0xFF141B3A);
    web.getSettings().setJavaScriptEnabled(true);
    web.getSettings().setTextZoom(100);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.addJavascriptInterface(new Pont(), "Native");
    web.setWebViewClient(new WebViewClient() {
      @Override public void onPageFinished(WebView v, String u) { ready = true; flush(); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String u) { return true; }
    });
    setContentView(web);
    web.loadUrl("file:///android_asset/index.html");
    take(getIntent());
    live = this;
  }

  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); take(i); flush(); }

  private void take(Intent i) {
    if (i == null || i.getStringExtra("page") == null) return;
    Notifs.nm(this).cancel(i.getIntExtra("nid", 0));
    try {
      go = "App.go(" + JSONObject.quote(i.getStringExtra("page")) + "," + new JSONObject().put("pid", i.getStringExtra("pid")).put("id", i.getStringExtra("id"))
          .put("day", i.getStringExtra("day")).put("kind", i.getStringExtra("kind")) + ")";
    } catch (Exception e) { go = null; }
    i.removeExtra("page");
  }

  private void flush() {
    if (!ready || go == null) return;
    web.evaluateJavascript(go, null);
    go = null;
  }

  @Override protected void onResume() {
    super.onResume();
    live = this;
    Scheduler.tick(this);
    if (ready) web.evaluateJavascript("App.resume()", null);
  }

  /** Contact choisi dans le répertoire : Android ne donne accès qu'à celui-là, sans autorisation générale. */
  @Override protected void onActivityResult(int r, int code, Intent data) {
    if (r != 7 || code != RESULT_OK || data == null || data.getData() == null) return;
    try {
      android.database.Cursor k = getContentResolver().query(data.getData(), new String[] {Phone.DISPLAY_NAME, Phone.NUMBER}, null, null, null);
      if (k == null) return;
      try {
        if (k.moveToFirst()) web.evaluateJavascript("App.contact(" + new JSONObject().put("name", k.getString(0)).put("tel", k.getString(1)) + ")", null);
      } finally { k.close(); }
    } catch (Exception e) { android.util.Log.e("EcrisLeur", "contact", e); }
  }
  @Override public void onConfigurationChanged(android.content.res.Configuration n) {
    super.onConfigurationChanged(n);
    if (ready) web.evaluateJavascript("App.theme()", null);
  }
  @Override protected void onDestroy() { if (live == this) live = null; super.onDestroy(); }
  @Override public void onRequestPermissionsResult(int r, String[] p, int[] g) { changed(); }

  @Override public void onBackPressed() {
    web.evaluateJavascript("App.back()", new android.webkit.ValueCallback<String>() {
      public void onReceiveValue(String v) { if (!"true".equals(v)) moveTaskToBack(true); }
    });
  }

  /** L'état a changé hors de l'écran (bouton d'une notification) : la page se recharge depuis le fichier. */
  static void changed() {
    final MainActivity m = live;
    if (m == null) return;
    m.runOnUiThread(new Runnable() { public void run() {
      if (m.ready) m.web.evaluateJavascript("App.reload()", null);
    }});
  }

  final class Pont {
    @JavascriptInterface public String load() { return Store.raw(MainActivity.this); }

    @JavascriptInterface public boolean save(String json) {
      Scheduler.tick(MainActivity.this);
      boolean ok = Store.save(MainActivity.this, json);
      Scheduler.tick(MainActivity.this);
      return ok;
    }

    @JavascriptInterface public String next(int max) { return Planner.json(Planner.next(st(), System.currentTimeMillis(), max)); }
    @JavascriptInterface public String day(String iso) { return Planner.json(Planner.day(st(), iso)); }
    @JavascriptInterface public String message(String pid, String at, int skip) { return Planner.message(st(), pid, Long.parseLong(at), skip); }

    @JavascriptInterface public void done(String pid, String rid, String kind, String day) {
      try { JSONObject s = st(); Planner.done(s, pid, rid, kind, day, System.currentTimeMillis()); save(s.toString()); } catch (Exception e) { }
      cancel(rid); cancel("p:" + pid);
    }

    @JavascriptInterface public void skip(String rid, String day) {
      try { JSONObject s = st(); Planner.skip(s, rid, day); save(s.toString()); } catch (Exception e) { }
      cancel(rid);
    }

    @JavascriptInterface public void later(String pid, String rid, String kind, String day, int min) {
      try { JSONObject s = st(); Planner.later(s, pid, rid, kind, day, System.currentTimeMillis() + min * Planner.MIN); save(s.toString()); } catch (Exception e) { }
      cancel(rid);
    }

    private JSONObject st() { return Store.load(MainActivity.this); }

    @JavascriptInterface public boolean dark() { return (getResources().getConfiguration().uiMode & 0x30) == 0x20; }

    @JavascriptInterface public void cancel(String id) { Notifs.nm(MainActivity.this).cancel(Notifs.nid(id)); }

    @JavascriptInterface public String status() {
      boolean bat = ((PowerManager) getSystemService(POWER_SERVICE)).isIgnoringBatteryOptimizations(getPackageName());
      return "{\"notifs\":" + Notifs.allowed(MainActivity.this) + ",\"batterie\":" + bat + "}";
    }

    @JavascriptInterface public void askNotifs() {
      runOnUiThread(new Runnable() { public void run() {
        android.content.SharedPreferences p = getSharedPreferences("horloge", 0);
        // Android n'affiche la question que deux fois ; ensuite il faut passer par les réglages.
        int n = p.getInt("demandes", 0);
        if (Build.VERSION.SDK_INT >= 33 && n < 2) {
          p.edit().putInt("demandes", n + 1).apply();
          requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, 1);
        } else open(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", getPackageName()));
      }});
    }

    @JavascriptInterface public void askBattery() {
      open(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName())));
    }

    @JavascriptInterface public void sounds() {
      open(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", getPackageName()));
    }

    @JavascriptInterface public void test(boolean loud) { Scheduler.test(MainActivity.this, loud, 5000); }

    @JavascriptInterface public void pick() {
      try { startActivityForResult(new Intent(Intent.ACTION_PICK, Phone.CONTENT_URI), 7); }
      catch (Exception e) { android.util.Log.e("EcrisLeur", "contacts", e); }
    }

    /** Ouvre le clavier d'appel avec le numéro prêt : c'est l'utilisateur qui lance l'appel. */
    @JavascriptInterface public void dial(String tel) { open(new Intent(Intent.ACTION_DIAL, Uri.fromParts("tel", tel, null))); }

    @JavascriptInterface public void sms(String tel, String text) {
      open(new Intent(Intent.ACTION_SENDTO, Uri.fromParts("smsto", tel, null)).putExtra("sms_body", text));
    }

    @JavascriptInterface public void whatsapp(String tel, String text) {
      Intent v = new Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/" + Planner.wa(tel, st().optString("pays", "243"))
          + (text.length() > 0 ? "?text=" + Uri.encode(text) : "")));
      for (String p : new String[] {"com.whatsapp", "com.whatsapp.w4b"})
        try { startActivity(new Intent(v).setPackage(p)); return; } catch (ActivityNotFoundException e) { }
      share(text);
    }

    @JavascriptInterface public void share(String text) {
      open(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), "Envoyer avec"));
    }

    @JavascriptInterface public void bars(final String color, final boolean lightNav, final String nav) {
      runOnUiThread(new Runnable() { public void run() {
        getWindow().setStatusBarColor(android.graphics.Color.parseColor(color));
        getWindow().setNavigationBarColor(android.graphics.Color.parseColor(nav));
        getWindow().getDecorView().setSystemUiVisibility(lightNav ? 0x10 : 0);
      }});
    }
  }

  private void open(Intent i) {
    try { startActivity(i); } catch (Exception e) { android.util.Log.e("EcrisLeur", "ouvrir", e); }
  }
}
