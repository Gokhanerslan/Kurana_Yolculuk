package app.kuranayolculuk;

/** Sıradaki dosyayı ve ne zaman biteceğini belirler. Android'e bağlı değildir; tek başına sınanır. */
final class Tekrarci {
    final int adet, hedef;      // adet: bir tekrardaki dosya sayısı (besmele dahil); hedef: tekrar sayısı, 0 ise süreye bakılır
    final long sureMs;          // hedef 0 ise çalınacak süre
    int sira = 0, biten = 0;

    Tekrarci(int adet, int hedef, long sureMs) {
        if (adet < 1 || (hedef < 1 && sureMs < 1)) throw new IllegalArgumentException("eksik ayar");
        this.adet = adet; this.hedef = hedef; this.sureMs = sureMs;
    }

    /** Bir dosya bitince çağrılır. Devam edilecekse true. Sure hiçbir zaman ortasında kesilmez: süre dolsa da tekrar tamamlanır. */
    boolean ilerle(long gecenMs) {
        if (++sira < adet) return true;
        sira = 0; biten++;
        return hedef > 0 ? biten < hedef : gecenMs < sureMs;
    }

    boolean tekrarBasi() { return sira == 0; }
}
