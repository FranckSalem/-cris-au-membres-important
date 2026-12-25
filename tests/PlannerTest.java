package cd.salem.proches;

import java.util.Calendar;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

public class PlannerTest {
  static int n;
  static void ok(boolean b, String m) { n++; if (!b) throw new AssertionError(m); }
  static long t(int j, int h, int m) { Calendar c = Calendar.getInstance(); c.clear(); c.set(2027, 0, j, h, m); return c.getTimeInMillis(); } // le 4 janvier 2027 est un lundi

  static JSONObject st() throws Exception {
    return new JSONObject("{people:[{id:a,rel:amour,name:'Mon amour',rules:[{id:r1,kind:choix,days:[1,2,3,4,5,6,7],mode:auto,from:'06:15',to:'07:15',on:true,insist:true},"
      + "{id:r2,kind:appeler,days:[1,2,3,4,5,6,7],mode:fixe,time:'20:00',on:true,insist:false}]},"
      + "{id:b,rel:maman,name:Maman,rules:[{id:r3,kind:appeler,days:[7],mode:fixe,time:'23:45',on:true,insist:true,alarm:true}]}],"
      + "msgs:{amour:[{t:'Un {nom}',m:matin},{t:Deux,m:matin},{t:Nuit,m:soir}],parents:[]}}");
  }

  public static void main(String[] x) throws Exception {
    JSONObject s = st();
    Set<Long> h = new HashSet<Long>();
    for (int j = 4; j < 34; j++) {
      List<Planner.Event> l = Planner.day(s, Planner.iso(t(j, 12, 0)));
      long m = (l.get(0).at - t(j, 0, 0)) / Planner.MIN;
      ok(m >= 375 && m <= 435 && m % 5 == 0, "plage " + m); h.add(m);
    }
    ok(h.size() >= 8, "l'heure varie : " + h.size());
    ok(Planner.between(s, t(4, 5, 0), t(4, 12, 0)).size() == 3, "rappel et deux relances");
    ok(Planner.between(s, t(4, 12, 0), t(4, 23, 0)).size() == 1, "sans insister, un seul");

    long at = Planner.day(s, "2027-01-04").get(0).at;
    Planner.done(s, "a", "r1", "ecrire", "2027-01-04", at + 1);
    ok(Planner.between(s, at, t(4, 12, 0)).isEmpty(), "fait : plus de relance");
    ok(Planner.between(s, t(4, 12, 0), t(4, 23, 0)).size() == 1, "l'appel du soir reste");
    ok(Planner.next(s, t(4, 21, 0), 1).get(0).day.equals("2027-01-05"), "le lendemain revient");

    s = st();
    Planner.done(s, "a", "", "appeler", "", t(4, 19, 0));
    ok(Planner.between(s, t(4, 5, 0), t(4, 23, 0)).isEmpty(), "un appel spontané à 19 h règle le matin et 20 h");

    s = st();
    at = Planner.day(s, "2027-01-04").get(0).at;
    Planner.later(s, "a", "r1", "choix", "2027-01-04", at + 30 * Planner.MIN);
    ok(Planner.between(s, at, t(4, 12, 0)).size() == 1, "le report remplace les relances");
    Planner.done(s, "a", "r1", "ecrire", "2027-01-04", at + 1);
    ok(Planner.between(s, at, t(4, 12, 0)).isEmpty(), "fait : le report disparaît");
    Planner.later(s, "b", "", "appeler", "", t(4, 15, 0));
    ok(Planner.between(s, t(4, 14, 0), t(4, 16, 0)).get(0).title.equals("Appeler Maman"), "report sans règle");

    List<Planner.Event> l = Planner.between(st(), t(11, 0, 0), t(11, 1, 0));
    ok(l.size() == 2 && l.get(0).id.equals("r3") && l.get(0).day.equals("2027-01-10"), "relances après minuit");
    ok(Planner.latest(l).size() == 1, "une notification par rappel");

    s = st();
    String m1 = Planner.message(s, "a", t(4, 7, 0), 0), m2 = Planner.message(s, "a", t(5, 7, 0), 0);
    ok(!m1.equals(m2) && (m1 + m2).contains("Un Mon amour") && !(m1 + m2).contains("Nuit"), "messages du matin en alternance");
    ok(Planner.message(s, "a", t(4, 21, 0), 0).equals("Nuit"), "message du soir");
    ok(Planner.message(s, "b", t(4, 7, 0), 0).equals(""), "liste vide");
    ok(Planner.next(new JSONObject(), t(4, 7, 0), 3).isEmpty(), "état vide");

    ok(Planner.wa("0810000000", "243").equals("243810000000"), "0…"); ok(Planner.wa("+33 6 00 00 00 00", "243").equals("33600000000"), "+33");
    ok(Planner.wa("00243 810000000", "243").equals("243810000000"), "00"); ok(Planner.wa("810000000", "243").equals("243810000000"), "neuf chiffres");
    System.out.println(n + " vérifications réussies");
  }
}
