package cd.salem.proches;

import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Calcule les rappels à partir de l'état enregistré. Aucun appel Android : tout se teste sur ordinateur. */
final class Planner {
  /** Un rappel. id = règle (ou « p:personne » pour un report sans règle), n = numéro de relance (0 = l'heure prévue). */
  static final class Event {
    long at;
    String id = "", pid = "", kind = "", day = "", title = "";
    int n;
    boolean alarm, settled;
  }

  static final long MIN = 60000L;
  static final int[] RELANCES = {30, 60};

  static String iso(Calendar c) {
    return String.format(Locale.US, "%04d-%02d-%02d", c.get(Calendar.YEAR), c.get(Calendar.MONTH) + 1, c.get(Calendar.DAY_OF_MONTH));
  }

  static String iso(long at) { Calendar c = Calendar.getInstance(); c.setTimeInMillis(at); return iso(c); }

  /** 1 = lundi … 7 = dimanche. */
  static int dow(Calendar c) { return (c.get(Calendar.DAY_OF_WEEK) + 5) % 7 + 1; }

  static int minutes(String hm) {
    try { return Integer.parseInt(hm.substring(0, 2)) * 60 + Integer.parseInt(hm.substring(3, 5)); } catch (RuntimeException e) { return -1; }
  }

  static int hash(String s) {
    int h = s.hashCode();
    h = (h ^ (h >>> 16)) * 0x45d9f3b;
    h = (h ^ (h >>> 16)) * 0x45d9f3b;
    return (h ^ (h >>> 16)) & 0x7fffffff;
  }

  /** Heure du jour en minutes. Au choix de l'application : change chaque jour, de 5 en 5 minutes, dans la plage donnée. */
  static int timeOf(JSONObject r, String day) {
    if (!"auto".equals(r.optString("mode"))) return minutes(r.optString("time"));
    int a = minutes(r.optString("from")), b = minutes(r.optString("to"));
    if (a < 0 || b < a) return a;
    return a + 5 * (hash(r.optString("id") + day) % ((b - a) / 5 + 1));
  }

  static JSONObject find(JSONArray a, String id) {
    for (int i = 0; a != null && i < a.length(); i++) {
      JSONObject o = a.optJSONObject(i);
      if (o != null && id.equals(o.optString("id"))) return o;
    }
    return null;
  }

  static JSONObject person(JSONObject st, String id) { return find(st.optJSONArray("people"), id); }

  private static boolean is(JSONObject st, String map, String id, String day) {
    JSONObject m = st.optJSONObject(map);
    return m != null && day.equals(m.optString(id));
  }

  private static boolean has(JSONArray a, int v) {
    for (int i = 0; a != null && i < a.length(); i++) if (a.optInt(i) == v) return true;
    return false;
  }

  /** « Mon amour » devient « mon amour » au milieu d'une phrase. */
  static String milieu(String n) { return n.startsWith("Mon ") || n.startsWith("Ma ") ? "m" + n.substring(1) : n; }

  static String title(String kind, String name) {
    name = milieu(name);
    if ("ecrire".equals(kind)) return "Écrire à " + name;
    if ("appeler".equals(kind)) return "Appeler " + name;
    return "Un mot ou un appel : " + name;
  }

  /** Rappels dans ]from, to], triés. all = garder aussi ceux déjà réglés (pour l'écran), sans les relances. */
  static List<Event> events(JSONObject st, long from, long to, boolean all) {
    List<Event> out = new ArrayList<Event>();
    JSONArray people = st.optJSONArray("people");
    Calendar d = Calendar.getInstance();
    // On part de la veille : la relance d'un rappel de 23 h 45 tombe le lendemain.
    d.setTimeInMillis(from);
    d.set(Calendar.HOUR_OF_DAY, 0); d.set(Calendar.MINUTE, 0); d.set(Calendar.SECOND, 0); d.set(Calendar.MILLISECOND, 0);
    d.add(Calendar.DAY_OF_MONTH, -1);
    for (; people != null && d.getTimeInMillis() <= to; d.add(Calendar.DAY_OF_MONTH, 1)) {
      String day = iso(d);
      for (int i = 0; i < people.length(); i++) {
        JSONObject p = people.optJSONObject(i);
        JSONArray rules = p.optJSONArray("rules");
        for (int k = 0; rules != null && k < rules.length(); k++) {
          JSONObject r = rules.optJSONObject(k);
          if (!r.optBoolean("on", true) || !has(r.optJSONArray("days"), dow(d))) continue;
          int m = timeOf(r, day);
          if (m < 0) continue;
          String id = r.optString("id");
          boolean settled = is(st, "done", id, day);
          if (settled && !all) continue;
          Calendar h = (Calendar) d.clone();
          h.set(Calendar.HOUR_OF_DAY, m / 60); h.set(Calendar.MINUTE, m % 60);
          boolean insist = !all && r.optBoolean("insist", true) && !is(st, "later", id, day);
          for (int n = 0; n <= (insist ? RELANCES.length : 0); n++) {
            long at = h.getTimeInMillis() + (n == 0 ? 0 : RELANCES[n - 1] * MIN);
            if (at <= from || at > to) continue;
            Event e = new Event();
            e.at = at; e.id = id; e.pid = p.optString("id"); e.kind = r.optString("kind"); e.day = day; e.n = n;
            e.alarm = r.optBoolean("alarm"); e.settled = settled; e.title = title(e.kind, p.optString("name"));
            out.add(e);
          }
        }
      }
    }
    JSONArray sn = st.optJSONArray("snoozes");
    for (int i = 0; !all && sn != null && i < sn.length(); i++) {
      JSONObject s = sn.optJSONObject(i), p = person(st, s.optString("p"));
      Event e = new Event();
      e.at = s.optLong("at");
      if (p == null || e.at <= from || e.at > to) continue;
      e.id = s.optString("r"); e.pid = s.optString("p"); e.kind = s.optString("k"); e.day = s.optString("day"); e.n = 1;
      e.title = title(e.kind, p.optString("name"));
      JSONObject r = find(p.optJSONArray("rules"), e.id);
      e.alarm = r != null && r.optBoolean("alarm");
      if (!is(st, "done", e.id, e.day)) out.add(e);
    }
    Collections.sort(out, new Comparator<Event>() {
      public int compare(Event a, Event b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; }
    });
    return out;
  }

  static List<Event> between(JSONObject st, long from, long to) { return events(st, from, to, false); }

  static List<Event> next(JSONObject st, long now, int max) {
    List<Event> l = between(st, now, now + 8 * 24 * 60 * MIN);
    return l.size() > max ? l.subList(0, max) : l;
  }

  /** Un seul rappel par règle : le plus récent. */
  static List<Event> latest(List<Event> l) {
    Map<String, Event> m = new LinkedHashMap<String, Event>();
    for (Event e : l) { m.remove(e.id); m.put(e.id, e); }
    return new ArrayList<Event>(m.values());
  }

  static List<Event> day(JSONObject st, String day) {
    Calendar c = Calendar.getInstance();
    c.clear();
    c.set(Integer.parseInt(day.substring(0, 4)), Integer.parseInt(day.substring(5, 7)) - 1, Integer.parseInt(day.substring(8, 10)));
    long from = c.getTimeInMillis() - 1;
    c.add(Calendar.DAY_OF_MONTH, 1);
    return events(st, from, c.getTimeInMillis() - 1, true);
  }

  static String json(List<Event> l) {
    JSONArray a = new JSONArray();
    try {
      for (Event e : l)
        a.put(new JSONObject().put("at", e.at).put("id", e.id).put("pid", e.pid).put("kind", e.kind).put("day", e.day)
            .put("n", e.n).put("alarm", e.alarm).put("done", e.settled).put("title", e.title));
    } catch (JSONException x) { }
    return a.toString();
  }

  private static JSONObject map(JSONObject st, String k) throws JSONException {
    if (st.optJSONObject(k) == null) st.put(k, new JSONObject());
    return st.optJSONObject(k);
  }

  private static boolean match(String asked, String did) { return "choix".equals(asked) || "choix".equals(did) || asked.equals(did); }

  /** Contact pris : on le note, et on règle les rappels du jour de cette personne qu'il couvre (passés, ou à moins de 3 h). */
  static void done(JSONObject st, String pid, String rid, String kind, String day, long now) throws JSONException {
    JSONArray log = st.optJSONArray("log"), keep = new JSONArray();
    for (int i = Math.max(0, log == null ? 0 : log.length() - 499); log != null && i < log.length(); i++) keep.put(log.opt(i));
    st.put("log", keep.put(new JSONObject().put("p", pid).put("k", kind).put("at", now)));
    if (rid.length() > 0) map(st, "done").put(rid, day);
    for (Event e : day(st, iso(now)))
      if (e.pid.equals(pid) && match(e.kind, kind) && e.at <= now + 180 * MIN) map(st, "done").put(e.id, e.day);
    JSONArray sn = st.optJSONArray("snoozes"), left = new JSONArray();
    for (int i = 0; sn != null && i < sn.length(); i++) {
      JSONObject s = sn.optJSONObject(i);
      if (!(pid.equals(s.optString("p")) && match(s.optString("k"), kind))) left.put(s);
    }
    st.put("snoozes", left);
  }

  static void skip(JSONObject st, String rid, String day) throws JSONException { map(st, "done").put(rid, day); }

  /** Report : remplace les relances prévues ce jour-là. */
  static void later(JSONObject st, String pid, String rid, String kind, String day, long at) throws JSONException {
    if (rid.length() == 0) rid = "p:" + pid;
    if (day.length() == 0) day = iso(at);
    JSONArray sn = st.optJSONArray("snoozes"), left = new JSONArray();
    for (int i = 0; sn != null && i < sn.length(); i++) if (!rid.equals(sn.optJSONObject(i).optString("r"))) left.put(sn.opt(i));
    st.put("snoozes", left.put(new JSONObject().put("at", at).put("p", pid).put("r", rid).put("k", kind).put("day", day)));
    map(st, "later").put(rid, day);
    // Un report sans règle ne doit pas rester bloqué par un « fait » plus ancien du même jour.
    if (rid.startsWith("p:")) map(st, "done").remove(rid);
  }

  static String group(String rel) {
    if ("amour".equals(rel)) return "amour";
    if ("maman".equals(rel) || "papa".equals(rel)) return "parents";
    if ("frere".equals(rel) || "soeur".equals(rel)) return "fratrie";
    return "proches";
  }

  /** Message proposé : le même toute la journée pour une personne et un moment ; skip passe aux suivants. */
  static String message(JSONObject st, String pid, long at, int skip) {
    JSONObject p = person(st, pid), all = st.optJSONObject("msgs");
    JSONArray a = p == null || all == null ? null : all.optJSONArray(group(p.optString("rel")));
    if (a == null) return "";
    Calendar c = Calendar.getInstance();
    c.setTimeInMillis(at);
    int h = c.get(Calendar.HOUR_OF_DAY);
    String m = h < 11 ? "matin" : h >= 18 ? "soir" : "";
    List<String> l = new ArrayList<String>();
    for (int i = 0; i < a.length(); i++) {
      String w = a.optJSONObject(i).optString("m");
      if (w.length() == 0 || w.equals(m)) l.add(a.optJSONObject(i).optString("t"));
    }
    if (l.isEmpty()) return "";
    // Un pas par jour dans la liste : aucun message ne revient avant que tous soient passés.
    long days = (at + c.get(Calendar.ZONE_OFFSET) + c.get(Calendar.DST_OFFSET)) / (24 * 60 * MIN);
    return l.get((int) ((hash(pid) % 1000 + days + skip) % l.size())).replace("{nom}", p.optString("name"));
  }

  static long last(JSONObject st, String pid) {
    JSONArray log = st.optJSONArray("log");
    for (int i = log == null ? -1 : log.length() - 1; i >= 0; i--)
      if (pid.equals(log.optJSONObject(i).optString("p"))) return log.optJSONObject(i).optLong("at");
    return 0;
  }

  static String body(JSONObject st, Event e, long now) {
    if (e.n > 0) return "Pas encore fait ? Il est toujours temps.";
    if (!"appeler".equals(e.kind)) {
      String m = message(st, e.pid, e.at, 0);
      if (m.length() > 0) return "« " + m + " »";
    }
    long l = last(st, e.pid);
    if (l == 0) return "Quelques minutes suffisent.";
    long j = Math.round((day0(now) - day0(l)) / (24.0 * 60 * MIN));
    return j <= 0 ? "Déjà un contact aujourd'hui." : j == 1 ? "Dernier contact : hier." : "Dernier contact : il y a " + j + " jours.";
  }

  private static long day0(long at) {
    Calendar c = Calendar.getInstance();
    c.setTimeInMillis(at);
    c.set(Calendar.HOUR_OF_DAY, 0); c.set(Calendar.MINUTE, 0); c.set(Calendar.SECOND, 0); c.set(Calendar.MILLISECOND, 0);
    return c.getTimeInMillis();
  }

  /** Numéro international sans « + », comme WhatsApp le demande. */
  static String wa(String tel, String pays) {
    String t = tel.trim(), n = t.replaceAll("[^0-9]", "");
    if (t.startsWith("+")) return n;
    if (n.startsWith("00")) return n.substring(2);
    if (n.startsWith("0")) return pays + n.substring(1);
    return n.length() <= 9 ? pays + n : n;
  }
}
