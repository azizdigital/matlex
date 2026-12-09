# Komponen pihak ketiga

| Komponen | Lesen | Digunakan untuk |
|---|---|---|
| [jsQR](https://github.com/cozmo/jsQR) | Apache-2.0 (`app/vendor/jsQR-LICENSE.txt`) | Imbas QR pairing |
| [MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe) | Apache-2.0 (dimuat turun semasa build) | Kesan muka dan isyarat tangan |
| [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) v1.13.8 | Apache-2.0 | Wake word offline "MatLex" (KWS gigaspeech, dalam APK) dan enjin suara offline |
| Meta MMS-TTS `zlm` | CC-BY-NC-4.0 (bukan komersial) | Suara BM offline (dimuat turun dalam app, release `voices-v1`) |
| Piper `en_GB-alan-medium`, `en_GB-jenny_dioco-medium` | Lihat kad model di huggingface.co/rhasspy/piper-voices | Suara English British offline (dimuat turun dalam app) |
| [espeak-ng](https://github.com/espeak-ng/espeak-ng) data | GPL-3.0 | Data sebutan untuk suara Piper (dimuat turun dalam app) |
| [ONNX Runtime](https://github.com/microsoft/onnxruntime) (`libonnxruntime.so`, dari pakej sherpa-onnx) | MIT | Enjin model untuk wake word dan suara offline (APK) |
| Model KWS `sherpa-onnx-kws-zipformer-gigaspeech-3.3M-2024-01-01` | Apache-2.0 (k2-fsa/sherpa-onnx) | Wake word "MatLex" (dalam APK) |
| [OkHttp](https://square.github.io/okhttp/) + Okio, Kotlin stdlib (kebergantungan) | Apache-2.0 | Soket ke hub, muat turun suara (APK) |
| AndroidX WebKit / Core | Apache-2.0 | APK |
| [Electron](https://www.electronjs.org) | MIT | MatLex Hub |
| [ws](https://github.com/websockets/ws) | MIT | Pelayan WebSocket hub |
| [selfsigned](https://github.com/jfromaniello/selfsigned) | MIT | Sijil TLS hub |
| [qrcode](https://github.com/soldair/node-qrcode) | MIT | QR pairing |
| [systeminformation](https://systeminformation.io) | MIT | CPU/RAM/bateri PC |
| [Nodemailer](https://nodemailer.com) | MIT-0 | Emel Gmail |
| [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) | MIT | Pelayan MCP untuk Claude Code |
| [Zod](https://zod.dev) | MIT | Skema alat MCP |
| [whisper.cpp](https://github.com/ggml-org/whisper.cpp) | MIT (dimuat turun di PC pengguna) | Transkrip mesyuarat di Hub PC |
| [Codex CLI](https://github.com/openai/codex) | Apache-2.0 (dipasang oleh pengguna di PC) | ChatGPT untuk MatLex melalui akaun ChatGPT pengguna |
| Model Whisper (OpenAI) | MIT | Transkrip mesyuarat offline |

Perkhidmatan luar: ChatGPT (melalui Codex CLI, akaun pengguna), Claude (melalui Claude Code, pelan Pro pengguna), Google SpeechRecognizer & TTS (dalam phone), [waktusolat.app](https://waktusolat.app) (waktu solat JAKIM), [Open-Meteo](https://open-meteo.com) (cuaca, CC BY 4.0), DuckDuckGo (carian).

Idea reka bentuk diilhamkan oleh beberapa projek sumber terbuka yang dikongsi pemilik (antaranya deskbuddy, REA dan PhoneBox, berlesen MIT). Tiada kod projek berlesen AGPL disalin; semua kod MatLex ditulis sendiri.

## Fon (app/fonts)
Inter, Space Grotesk, Rajdhani, Silkscreen dan VT323 (fail woff2 dari pakej npm @fontsource), lesen SIL Open Font License 1.1 (`app/fonts/LICENSE-OFL.txt`). Dibungkus dalam app supaya MatLex tidak bergantung pada Google Fonts semasa dibuka.
