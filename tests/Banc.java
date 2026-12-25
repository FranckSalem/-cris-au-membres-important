package cd.salem.proches;

import com.sun.net.httpserver.*;
import java.net.InetSocketAddress;
import java.nio.file.*;
import org.json.*;

/** Sert l'interface et le vrai Planner à un navigateur, pour tester sans téléphone. */
public class Banc {
  static String etat = "";
  public static void main(String[] a) throws Exception {
    HttpServer s = HttpServer.create(new InetSocketAddress("127.0.0.1", 8123), 0);
    s.createContext("/", new HttpHandler() { public void handle(HttpExchange x) throws java.io.IOException {
      byte[] r;
      String p = x.getRequestURI().getPath();
      try {
        if (p.startsWith("/n/")) r = appel(p.substring(3), new JSONArray(new String(x.getRequestBody().readAllBytes(), "UTF-8"))).getBytes("UTF-8");
        else { r = Files.readAllBytes(Paths.get(a[0], p.equals("/") ? "index.html" : p.substring(1))); x.getResponseHeaders().set("Content-Type", p.endsWith("css") ? "text/css" : p.endsWith("js") ? "text/javascript" : p.endsWith("2") ? "font/woff2" : "text/html"); }
        x.sendResponseHeaders(200, r.length == 0 ? -1 : r.length); x.getResponseBody().write(r);
      } catch (Exception e) { if (p.startsWith("/n/")) e.printStackTrace(); x.sendResponseHeaders(500, -1); }
      x.close();
    }});
    s.start();
  }
  /** Le premier argument est toujours l'heure du navigateur. */
  static String appel(String f, JSONArray g) throws Exception {
    long now = g.getLong(0);
    if (f.equals("load")) return etat;
    if (f.equals("save")) { etat = g.getString(1); return "1"; }
    JSONObject s = etat.isEmpty() ? new JSONObject() : new JSONObject(etat);
    if (f.equals("day")) return Planner.json(Planner.day(s, g.getString(1)));
    if (f.equals("next")) return Planner.json(Planner.next(s, now, g.getInt(1)));
    if (f.equals("message")) return Planner.message(s, g.getString(1), Long.parseLong(g.getString(2)), g.getInt(3));
    if (f.equals("done")) Planner.done(s, g.getString(1), g.getString(2), g.getString(3), g.getString(4), now);
    if (f.equals("skip")) Planner.skip(s, g.getString(1), g.getString(2));
    if (f.equals("later")) Planner.later(s, g.getString(1), g.getString(2), g.getString(3), g.getString(4), now + g.getInt(5) * Planner.MIN);
    etat = s.toString();
    return "";
  }
}
