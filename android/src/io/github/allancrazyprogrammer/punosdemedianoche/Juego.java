package io.github.allancrazyprogrammer.punosdemedianoche;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Los archivos del juego. El APK trae una copia completa y, encima, aquí se guardan los que cambiaron después.
 * Cada archivo se llama como su huella SHA-256: solo se baja lo que no se tiene, y nada que no coincida se usa.
 * No depende de Android, para poder probarlo en una computadora (android/prueba).
 */
public final class Juego {
  /** Una versión: qué archivos la forman. Texto: «version N nombre» y luego «huella peso ruta» por renglón. */
  public static final class Lista {
    public long numero; public String nombre = ""; public String texto = "";
    public final Map<String, String> huella = new LinkedHashMap<String, String>();
    public final Map<String, Long> peso = new LinkedHashMap<String, Long>(); // por huella

    public static Lista lee(InputStream e) throws IOException {
      String s = new String(todo(e), "UTF-8"); Lista l = new Lista(); l.texto = s; BufferedReader r = new BufferedReader(new InputStreamReader(new ByteArrayInputStream(s.getBytes("UTF-8")), "UTF-8")); String x = r.readLine();
      try {
        String[] c = x == null ? new String[0] : x.split(" ", 3); if (c.length < 3 || !c[0].equals("version")) throw new IOException("lista sin versión"); l.numero = Long.parseLong(c[1]); l.nombre = c[2];
        while ((x = r.readLine()) != null) { if (x.isEmpty()) continue; c = x.split(" ", 3); if (c.length < 3 || !c[0].matches("[0-9a-f]{64}")) throw new IOException("renglón raro: " + x); l.huella.put(c[2], c[0]); l.peso.put(c[0], Long.parseLong(c[1])); }
      } catch (NumberFormatException m) { throw new IOException("lista dañada"); }
      if (!l.huella.containsKey("index.html")) throw new IOException("lista incompleta"); return l;
    }
  }
  /** Los archivos que vienen dentro del APK. */
  public interface Fabrica { InputStream abre(String ruta) throws IOException; }
  public interface Avance { void va(long hechos, long total); }

  private static final int FALLOS = 3; // arranques seguidos sin llegar a la portada para descartar una versión
  private final File dir; private final String base; private final Fabrica fab; private final Lista defab; private final Set<String> enFab;
  private volatile Lista actual; private volatile boolean para;

  /** base: dirección del release donde están lista.txt y los archivos por huella, terminada en / */
  public Juego(File dir, String base, Fabrica fab) throws IOException {
    this.dir = dir; this.base = base; this.fab = fab; dir.mkdirs(); defab = Lista.lee(fab.abre("lista.txt")); enFab = new HashSet<String>(defab.huella.values()); actual = defab;
    try { Lista l = Lista.lee(new FileInputStream(new File(dir, "lista.txt"))); if (l.numero > defab.numero && l.numero != malo() && faltan(l).isEmpty()) actual = l; } catch (IOException e) { /* nunca se ha actualizado */ }
  }

  public Lista actual() { return actual; }

  /** Abre un archivo de la versión actual, o null si no existe. */
  public InputStream abre(String ruta) throws IOException {
    String h = actual.huella.get(ruta); if (h == null) return null; File f = new File(dir, h);
    if (f.isFile()) return new FileInputStream(f); if (h.equals(defab.huella.get(ruta))) return fab.abre(ruta);
    for (Map.Entry<String, String> e : defab.huella.entrySet()) if (e.getValue().equals(h)) return fab.abre(e.getKey()); return null;
  }

  /** Pregunta si hay una versión más nueva. Devuelve null si ya se tiene la última. */
  public Lista busca(int espera) throws IOException {
    HttpURLConnection c = pide("lista.txt", espera); try { Lista l = Lista.lee(c.getInputStream()); return l.numero > actual.numero && l.numero != malo() ? l : null; } finally { c.disconnect(); }
  }

  public long pesa(Lista l) { long s = 0; for (String h : faltan(l)) s += l.peso.get(h); return s; }

  /** Baja lo que falta y deja lista la versión nueva. Si algo falla, la actual queda intacta y lo ya bajado se aprovecha después. */
  public void baja(final Lista l, final Avance av) throws IOException {
    para = false; final List<String> F = faltan(l); final long total = pesa(l); final AtomicLong hechos = new AtomicLong(); ExecutorService ex = Executors.newFixedThreadPool(4); List<Future<Void>> t = new ArrayList<Future<Void>>();
    for (final String h : F) t.add(ex.submit(new Callable<Void>() { public Void call() throws IOException { IOException u = null; for (int i = 0; i < 3 && !para; i++) try { uno(h, l.peso.get(h), hechos, total, av); return null; } catch (IOException e) { u = e; } throw u != null ? u : new IOException("se detuvo"); } }));
    ex.shutdown();
    try { for (Future<Void> f : t) f.get(); } catch (ExecutionException e) { para = true; ex.shutdownNow(); throw e.getCause() instanceof IOException ? (IOException) e.getCause() : new IOException(e.getCause()); } catch (InterruptedException e) { para = true; ex.shutdownNow(); throw new IOException("se detuvo"); }
    escribe("lista.txt", l.texto); escribe("intentos.txt", "0"); actual = l;
  }

  private void uno(String h, long peso, AtomicLong hechos, long total, Avance av) throws IOException {
    File tmp = new File(dir, h + ".parte"); long n = 0; HttpURLConnection c = pide(h, 15000);
    try {
      MessageDigest d = sha(); InputStream e = c.getInputStream(); OutputStream s = new FileOutputStream(tmp);
      try { byte[] b = new byte[32768]; int k; while ((k = e.read(b)) > 0) { if (para) throw new IOException("se detuvo"); d.update(b, 0, k); s.write(b, 0, k); n += k; if (n > peso) throw new IOException("pesa de más"); if (av != null) av.va(hechos.addAndGet(k), total); else hechos.addAndGet(k); } } finally { s.close(); e.close(); }
      if (n != peso || !hex(d.digest()).equals(h)) throw new IOException("llegó dañado " + h); if (!tmp.renameTo(new File(dir, h))) throw new IOException("no se pudo guardar");
    } catch (IOException e) { hechos.addAndGet(-n); throw e; } finally { c.disconnect(); tmp.delete(); }
  }

  /** Se llama antes de abrir el juego. Si la versión bajada ya falló varias veces seguidas, regresa a la del APK. */
  public void arranca() {
    if (actual == defab) return; int n = (int) numero("intentos.txt") + 1; if (n <= FALLOS) { escribe("intentos.txt", "" + n); return; }
    escribe("mala.txt", "" + actual.numero); new File(dir, "lista.txt").delete(); actual = defab; escribe("intentos.txt", "0");
  }

  /** El juego llegó a la portada: la versión sirve y se borra lo que ya no usa. */
  public void sirve() {
    escribe("intentos.txt", "0"); Set<String> u = new HashSet<String>(actual.huella.values()); File[] F = dir.listFiles(); if (F != null) for (File f : F) if (f.getName().matches("[0-9a-f]{64}") && !u.contains(f.getName())) f.delete();
  }

  private List<String> faltan(Lista l) { List<String> r = new ArrayList<String>(); for (Map.Entry<String, Long> e : l.peso.entrySet()) if (!enFab.contains(e.getKey()) && new File(dir, e.getKey()).length() != e.getValue()) r.add(e.getKey()); return r; }
  private long malo() { return numero("mala.txt"); }
  private long numero(String n) { try { return Long.parseLong(new String(todo(new FileInputStream(new File(dir, n))), "UTF-8").trim()); } catch (Exception e) { return 0; } }
  private void escribe(String n, String s) { try { File t = new File(dir, n + ".parte"); FileOutputStream f = new FileOutputStream(t); try { f.write(s.getBytes("UTF-8")); f.getFD().sync(); } finally { f.close(); } t.renameTo(new File(dir, n)); } catch (IOException e) { /* sin espacio: se queda como estaba */ } }
  private HttpURLConnection pide(String n, int espera) throws IOException { HttpURLConnection c = (HttpURLConnection) new URL(base + n).openConnection(); c.setConnectTimeout(espera); c.setReadTimeout(espera); c.setUseCaches(false); if (c.getResponseCode() != 200) { int k = c.getResponseCode(); c.disconnect(); throw new IOException("respuesta " + k); } return c; }
  static byte[] todo(InputStream e) throws IOException { try { ByteArrayOutputStream s = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int k; while ((k = e.read(b)) > 0) s.write(b, 0, k); return s.toByteArray(); } finally { e.close(); } }
  private static MessageDigest sha() throws IOException { try { return MessageDigest.getInstance("SHA-256"); } catch (java.security.NoSuchAlgorithmException e) { throw new IOException(e); } }
  private static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) { s.append(Character.forDigit((x >> 4) & 15, 16)).append(Character.forDigit(x & 15, 16)); } return s.toString(); }
}
