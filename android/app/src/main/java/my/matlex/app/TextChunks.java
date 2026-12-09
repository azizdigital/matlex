package my.matlex.app;

import java.util.ArrayList;
import java.util.List;

final class TextChunks {
    private TextChunks() {}
    /** potong ikut ayat supaya suara mula cepat dan boleh dihentikan di tengah. */
    static List<String> split(String text) { return split(text, true); }

    /** merge=false: satu ayat/frasa setiap bahagian (untuk model tanpa tanda baca, supaya ada jeda). */
    static List<String> split(String text, boolean merge) {
        List<String> out = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        for (String s : text.split("(?<=[.!?;:\\n])\\s+|(?<=,)\\s+(?=\\S{2,}\\s+\\S+\\s+\\S+)")) {
            if (cur.length() > 0 && cur.length() + s.length() > 180) { out.add(cur.toString()); cur.setLength(0); }
            if (cur.length() > 0) cur.append(' ');
            cur.append(s);
            if (!merge || cur.length() > 60) { out.add(cur.toString()); cur.setLength(0); }
        }
        if (cur.length() > 0) out.add(cur.toString());
        /* had keras: kepingan panjang tanpa tanda baca = audio 30-60 s dalam satu generate() = ratusan MB memori
           (boleh bunuh app). Pecah pada ruang terakhir sebelum 160 aksara. */
        List<String> capped = new ArrayList<>();
        for (String c : out) {
            while (c.length() > 160) {
                int cut = c.lastIndexOf(' ', 160);
                if (cut < 60) cut = 160;
                capped.add(c.substring(0, cut).trim()); c = c.substring(cut).trim();
            }
            if (!c.isEmpty()) capped.add(c);
        }
        return capped;
    }

}
