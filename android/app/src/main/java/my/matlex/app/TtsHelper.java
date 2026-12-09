package my.matlex.app;

import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import java.util.Locale;

/** Suara MatLex (mod biasa): enjin dalam app (offline, BM + English British) atau enjin TTS Android (Google) sebagai sandaran. */
class TtsHelper {
    private final MainActivity act;
    private TextToSpeech tts;
    private final VoiceEngine voice;
    private volatile String engine = "matlex", enVoice = "en_male";
    private volatile boolean ready = false, failed = false;
    private int pendingId = -1; private String pendingText, pendingLang; private float pendingRate = 1f, pendingPitch = 1f;

    TtsHelper(MainActivity act) {
        this.act = act;
        this.voice = new VoiceEngine(act);
        tts = new TextToSpeech(act, status -> {
            ready = status == TextToSpeech.SUCCESS;
            if (!ready) { failed = true; if (pendingText != null) { act.callJs("onTts", "error", pendingId); pendingText = null; } return; }   // tiada enjin TTS: jangan biar ucapan tergantung
            if (ready) {
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { act.callJs("onTts", "start", parse(id)); }
                    @Override public void onDone(String id) { act.callJs("onTts", "end", parse(id)); }
                    @Override public void onError(String id) { act.callJs("onTts", "error", parse(id)); }
                    @Override public void onStop(String id, boolean interrupted) { act.callJs("onTts", "end", parse(id)); }
                });
                if (pendingText != null) { google(pendingId, pendingText, pendingLang, pendingRate, pendingPitch); pendingText = null; }
            }
        });
    }

    private static int parse(String id) { try { return Integer.parseInt(id); } catch (Exception e) { return -1; } }

    /** engine: matlex | google; en: en_male | en_female */
    void setVoice(String engine, String en) {
        this.engine = engine == null ? "matlex" : engine; this.enVoice = en == null ? "en_male" : en;
        voice.setEnVoice(this.enVoice);
        voice.setWanted("matlex".equals(this.engine));
        if ("matlex".equals(this.engine)) voice.preload("ms");   // English dimuat bila perlu (jimat ~60 MB memori)
    }


    boolean offlineAvailable() { return voice.available(); }
    String voiceStatus() { return voice.status(); }
    void voiceDownload(String packs) { voice.download(packs); }
    void voiceCancel() { voice.cancelDownload(); }
    void voiceDelete(String pack) { voice.delete(pack); }

    void speak(int id, String text, String lang, float rate, float pitch) {
        if ("matlex".equals(engine) && voice.available()) {
            if (tts != null) tts.stop();
            voice.speak(id, text, lang, rate, enVoice, () -> google(id, text, lang, rate, pitch));
            return;
        }
        google(id, text, lang, rate, pitch);
    }

    private String lastLang = null;
    private void google(int id, String text, String lang, float rate, float pitch) {
        if (failed) { act.callJs("onTts", "error", id); return; }
        if (!ready) { if (pendingText != null) act.callJs("onTts", "error", pendingId); pendingId = id; pendingText = text; pendingLang = lang; pendingRate = rate; pendingPitch = pitch; return; }
        String lk = lang == null ? "ms-MY" : lang;
        /* setLanguage = panggilan segerak ke enjin TTS (boleh lambat di benang utama): hanya bila bahasa bertukar */
        if (!lk.equals(lastLang)) {
            Locale loc = Locale.forLanguageTag(lk);
            int r = tts.setLanguage(loc);
            if (r < TextToSpeech.LANG_AVAILABLE && "ms".equals(loc.getLanguage())) r = tts.setLanguage(new Locale("id", "ID"));
            if (r < TextToSpeech.LANG_AVAILABLE) tts.setLanguage(Locale.US);
            lastLang = lk;
        }
        tts.setSpeechRate(rate);
        tts.setPitch(pitch);
        Bundle params = new Bundle();
        /* earbud aktif: suara ikut saluran panggilan Bluetooth; jika tidak, saluran pembantu biasa */
        tts.setAudioAttributes(new android.media.AudioAttributes.Builder()
            .setUsage(AudioRoute.voiceToEarbud ? android.media.AudioAttributes.USAGE_VOICE_COMMUNICATION : android.media.AudioAttributes.USAGE_ASSISTANT)
            .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SPEECH).build());
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, params, String.valueOf(id));
    }

    void stop() { voice.stop(); if (tts != null) tts.stop(); }

    void trimMemory() { voice.trimMemory(); }

    void shutdown() { voice.shutdown(); if (tts != null) { tts.stop(); tts.shutdown(); } }
}
