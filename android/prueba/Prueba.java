import com.sun.net.httpserver.*;
import io.github.allancrazyprogrammer.punosdemedianoche.Juego;
import java.io.*;
import java.net.InetSocketAddress;
import java.nio.file.*;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.*;

/** Prueba la actualización contra un servidor de mentira: normal, sin red, archivo dañado, corte a la mitad y versión que no arranca. */
public class Prueba {
  static Map<String, byte[]> srv = new ConcurrentHashMap<>(); static List<String> pedidos = Collections.synchronizedList(new ArrayList<>()); static int mal = 0;
  static void va(String q, boolean x) { if (!x) mal++; System.out.println((x ? "bien " : "MAL  ") + q); }
  static String sha(byte[] b) throws Exception { StringBuilder s = new StringBuilder(); for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) s.append(String.format("%02x", x)); return s.toString(); }
  static String lista(long n, Map<String, String> a, boolean sube) throws Exception { StringBuilder s = new StringBuilder("version " + n + " v" + n + "\n"); for (Map.Entry<String, String> e : a.entrySet()) { byte[] b = e.getValue().getBytes("UTF-8"); s.append(sha(b)).append(' ').append(b.length).append(' ').append(e.getKey()).append('\n'); if (sube) srv.put(sha(b), b); } if (sube) srv.put("lista.txt", s.toString().getBytes("UTF-8")); return s.toString(); }
  static String lee(Juego j, String r) throws Exception { InputStream e = j.abre(r); return e == null ? null : new String(e.readAllBytes(), "UTF-8"); }
  static Map<String, String> m(String... x) { Map<String, String> r = new LinkedHashMap<>(); for (int i = 0; i < x.length; i += 2) r.put(x[i], x[i + 1]); return r; }

  public static void main(String[] a) throws Exception {
    HttpServer s = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0); s.setExecutor(Executors.newCachedThreadPool()); s.createContext("/", x -> { String n = x.getRequestURI().getPath().substring(1); pedidos.add(n); byte[] b = srv.get(n); if (b == null) { x.sendResponseHeaders(404, -1); x.close(); return; } x.sendResponseHeaders(200, b.length); try (OutputStream o = x.getResponseBody()) { o.write(b); } }); s.start();
    String base = "http://127.0.0.1:" + s.getAddress().getPort() + "/"; File dir = Files.createTempDirectory("juego").toFile(); Map<String, String> F = m("index.html", "uno", "js/a.js", "a1", "igual.webp", "foto", "música ñ.mp3", "son"); String lf = lista(100, F, false);
    Juego.Fabrica fab = r -> { if (r.equals("lista.txt")) return new ByteArrayInputStream(lf.getBytes("UTF-8")); if (!F.containsKey(r)) throw new FileNotFoundException(r); return new ByteArrayInputStream(F.get(r).getBytes("UTF-8")); };
    Juego j = new Juego(dir, base, fab); va("sin red abre lo del APK", lee(j, "index.html").equals("uno") && lee(j, "nada") == null && lee(j, "../x") == null); try { j.busca(1000); va("sin lista en el servidor avisa", false); } catch (IOException e) { va("sin lista en el servidor avisa", true); }
    lista(100, F, true); va("misma versión: nada que bajar", j.busca(1000) == null);
    lista(200, m("index.html", "uno", "js/a.js", "a2", "js/nuevo.js", "n", "foto2.webp", "foto", "música ñ.mp3", "son"), true); pedidos.clear(); Juego.Lista l = j.busca(1000); va("ve la nueva y pesa solo lo que cambió", l != null && j.pesa(l) == 3); long[] av = {0}; j.baja(l, (k, t) -> av[0] = Math.max(av[0], k)); va("baja solo dos archivos", pedidos.size() == 3 && av[0] == 3); va("sirve lo nuevo y lo que solo cambió de nombre", lee(j, "js/a.js").equals("a2") && lee(j, "js/nuevo.js").equals("n") && lee(j, "foto2.webp").equals("foto") && lee(j, "igual.webp") == null);
    j.arranca(); j.sirve(); j = new Juego(dir, base, fab); va("al volver a abrir sigue la nueva", j.actual().numero == 200 && lee(j, "js/a.js").equals("a2")); va("y ya no baja nada", j.busca(1000) == null);
    lista(300, m("index.html", "tres", "js/a.js", "a3"), true); srv.put(sha("a3".getBytes()), "aX".getBytes()); l = j.busca(1000); try { j.baja(l, null); va("rechaza un archivo dañado", false); } catch (IOException e) { va("rechaza un archivo dañado", j.actual().numero == 200 && lee(j, "js/a.js").equals("a2")); } j = new Juego(dir, base, fab); va("y al reabrir sigue la anterior", j.actual().numero == 200);
    pedidos.clear(); srv.put(sha("a3".getBytes()), "a3".getBytes()); j.baja(j.busca(1000), null); va("al reintentar aprovecha lo que ya tenía", j.actual().numero == 300 && !pedidos.contains(sha("tres".getBytes())));
    for (int i = 0; i < 3; i++) { j = new Juego(dir, base, fab); j.arranca(); } va("tres arranques fallidos todavía la intenta", j.actual().numero == 300); j = new Juego(dir, base, fab); j.arranca(); va("al cuarto regresa a la del APK", j.actual().numero == 100 && lee(j, "js/a.js").equals("a1")); j = new Juego(dir, base, fab); va("y no vuelve a bajar la mala", j.actual().numero == 100 && j.busca(1000) == null);
    lista(400, m("index.html", "cuatro"), true); j.baja(j.busca(1000), null); j.arranca(); j.sirve(); va("la siguiente sí entra y se limpia lo viejo", j.actual().numero == 400 && Arrays.stream(dir.listFiles()).filter(f -> f.getName().length() == 64).count() == 1);
    String lf5 = lista(500, F, false); j = new Juego(dir, base, r -> r.equals("lista.txt") ? new ByteArrayInputStream(lf5.getBytes("UTF-8")) : fab.abre(r)); va("un APK más nuevo le gana a lo bajado", j.actual().numero == 500 && lee(j, "index.html").equals("uno"));
    s.stop(0); System.out.println("fallas " + mal); System.exit(mal > 0 ? 1 : 0);
  }
}
