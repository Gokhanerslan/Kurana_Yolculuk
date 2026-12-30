package app.kuranayolculuk;

/** Çalıştırma: tools/test_java.sh */
public class TekrarciTest {
    static void esit(Object a, Object b, String ne) { if (!a.equals(b)) throw new AssertionError(ne + ": beklenen " + a + ", gelen " + b); }
    /** Dosya başına ms verilir; çalınan sırayı ve kaç tekrar olduğunu döndürür. */
    static String oynat(int adet, int hedef, long sure, long dosyaMs) {
        Tekrarci t = new Tekrarci(adet, hedef, sure); StringBuilder s = new StringBuilder(); long g = 0;
        do { s.append(t.sira); g += dosyaMs; } while (t.ilerle(g));
        esit(0, t.sira, "sure ortasında bitti"); return t.biten + ":" + (s.length() > 12 ? s.length() + " dosya" : s);
    }
    public static void main(String[] a) {
        esit("2:012012", oynat(3, 2, 0, 1000), "iki tekrar, her biri baştan (besmele) başlar");
        esit("10:50 dosya", oynat(5, 10, 0, 1000), "10 tekrar");
        esit("15:75 dosya", oynat(5, 15, 0, 1000), "15 tekrar");
        esit("60:300 dosya", oynat(5, 0, 30 * 60000, 6000), "yarım saat: tam 60 tekrar");
        esit("43:301 dosya", oynat(7, 0, 30 * 60000, 6000), "yarım saat dolunca sure tamamlanır");
        esit("1:0", oynat(1, 1, 0, 1), "tek dosya");
        try { new Tekrarci(3, 0, 0); throw new AssertionError("boş ayar kabul edildi"); } catch (IllegalArgumentException beklenen) { }
        System.out.println("Tekrarci: hepsi geçti");
    }
}
