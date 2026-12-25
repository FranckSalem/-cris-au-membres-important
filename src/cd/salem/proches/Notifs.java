package cd.salem.proches;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.net.Uri;
import org.json.JSONObject;

/** Affichage des rappels. Les canaux (Android 8+) passent par réflexion : le SDK de compilation est plus ancien. */
final class Notifs {
  static final String DOUX = "rappels1", FORT = "alarme1";

  static NotificationManager nm(Context c) {
    return (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
  }

  static void channels(Context c) {
    channel(c, DOUX, "Rappels", "Petite mélodie", R.raw.carillon, AudioAttributes.USAGE_NOTIFICATION, new long[] {0, 200, 120, 200});
    channel(c, FORT, "Alarmes", "Sonnerie longue, pour les rappels importants", R.raw.alarme, AudioAttributes.USAGE_ALARM,
        new long[] {0, 500, 300, 500, 900, 500, 300, 500, 900, 500, 300, 500});
  }

  private static void channel(Context c, String id, String name, String desc, int son, int usage, long[] vib) {
    try {
      Class<?> k = Class.forName("android.app.NotificationChannel");
      Object ch = k.getConstructor(String.class, CharSequence.class, int.class).newInstance(id, name, 4);
      k.getMethod("setDescription", String.class).invoke(ch, desc);
      k.getMethod("setSound", Uri.class, AudioAttributes.class).invoke(ch,
          Uri.parse("android.resource://" + c.getPackageName() + "/" + son),
          new AudioAttributes.Builder().setUsage(usage).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
      k.getMethod("enableVibration", boolean.class).invoke(ch, true);
      k.getMethod("setVibrationPattern", long[].class).invoke(ch, (Object) vib);
      NotificationManager.class.getMethod("createNotificationChannel", k).invoke(nm(c), ch);
    } catch (Exception e) { android.util.Log.e("EcrisLeur", "canal", e); }
  }

  static boolean allowed(Context c) {
    try { return (Boolean) NotificationManager.class.getMethod("areNotificationsEnabled").invoke(nm(c)); }
    catch (Exception e) { return true; }
  }

  static int nid(String id) { return id.hashCode() & 0x7fffffff; }

  private static final int FL = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;

  static void show(Context c, JSONObject st, Planner.Event e, long now) {
    channels(c);
    boolean essai = "essai".equals(e.kind);
    String body = essai ? (e.alarm ? "Voici la sonnerie d'alarme." : "Voici le son d'un rappel normal.") : Planner.body(st, e, now);
    Notification.Builder b;
    try {
      b = Notification.Builder.class.getConstructor(Context.class, String.class).newInstance(c, e.alarm ? FORT : DOUX);
    } catch (Exception x) { b = new Notification.Builder(c); }
    b.setSmallIcon(R.drawable.ic_lettre).setColor(0xFFD62B45).setContentTitle(e.title).setContentText(body)
        .setStyle(new Notification.BigTextStyle().bigText(body))
        .setCategory(e.alarm ? Notification.CATEGORY_ALARM : Notification.CATEGORY_REMINDER)
        .setVisibility(Notification.VISIBILITY_PRIVATE).setWhen(e.at).setShowWhen(true).setAutoCancel(true)
        .setContentIntent(screen(c, "accueil", e));
    if (!essai) {
      // Android affiche trois boutons au plus.
      if (!"appeler".equals(e.kind)) b.addAction(0, "Écrire", screen(c, "ecrire", e));
      if (!"ecrire".equals(e.kind)) b.addAction(0, "Appeler", screen(c, "appeler", e));
      if (!"choix".equals(e.kind)) b.addAction(0, "C'est fait", act(c, "FAIT", e));
      b.addAction(0, "Dans 30 min", act(c, "PLUS_TARD", e));
    }
    nm(c).notify(nid(e.id), b.build());
  }

  private static Intent fill(Intent i, Planner.Event e) {
    return i.putExtra("id", e.id).putExtra("pid", e.pid).putExtra("kind", e.kind).putExtra("day", e.day).putExtra("nid", nid(e.id));
  }

  private static PendingIntent screen(Context c, String page, Planner.Event e) {
    return PendingIntent.getActivity(c, nid(e.id), fill(new Intent(c, MainActivity.class).setAction(page), e).putExtra("page", page), FL);
  }

  private static PendingIntent act(Context c, String a, Planner.Event e) {
    return PendingIntent.getBroadcast(c, nid(e.id), fill(new Intent(c, ReminderReceiver.class).setAction(a), e), FL);
  }
}
