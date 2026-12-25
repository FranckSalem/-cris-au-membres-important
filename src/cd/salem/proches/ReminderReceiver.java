package cd.salem.proches;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import org.json.JSONObject;

public class ReminderReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    String a = String.valueOf(i.getAction());
    if ("ESSAI".equals(a)) {
      Planner.Event e = new Planner.Event();
      e.at = System.currentTimeMillis(); e.id = "essai"; e.kind = "essai"; e.alarm = i.getBooleanExtra("alarm", false);
      e.title = "Les rappels fonctionnent";
      Notifs.show(c, new JSONObject(), e, e.at);
      return;
    }
    if ("FAIT".equals(a) || "PLUS_TARD".equals(a)) {
      long now = System.currentTimeMillis();
      String id = i.getStringExtra("id"), pid = i.getStringExtra("pid"), kind = i.getStringExtra("kind"), day = i.getStringExtra("day");
      try {
        JSONObject st = Store.load(c);
        if ("FAIT".equals(a)) Planner.done(st, pid, id, kind, day, now);
        else Planner.later(st, pid, id, kind, day, now + 30 * Planner.MIN);
        Store.save(c, st.toString());
      } catch (Exception e) { android.util.Log.e("EcrisLeur", "action", e); }
      Notifs.nm(c).cancel(Notifs.nid(id));
      MainActivity.changed();
    }
    Scheduler.tick(c);
  }
}
