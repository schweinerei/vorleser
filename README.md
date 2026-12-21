# Vorleser

**Deutsch** · [English](#english)

Der Vorleser liest Texte, PDFs, EPUBs, Markdown und Webseiten laut vor. Er besteht aus einer einzigen Datei, `Vorleser.html`, und läuft vollständig im Browser. Für die bessere Stimme (offline) lädt er zusätzlich `lokalstimme.js` (ebenfalls hier im Repository). Diese Datei ist hier offen einsehbar, Byte für Byte identisch mit der Fassung, die unter
<https://media.schweinerei.xyz/vorleser/Vorleser.html> läuft.

## Wohin gehen deine Texte?

- **Gerätestimme (ohne Schlüssel, kostenlos):** Der Text bleibt in deinem Browser. Die Stimme deines Geräts liest vor; nichts wird verschickt.
- **Premiumstimmen (ElevenLabs oder OpenAI, mit deinem eigenen API-Schlüssel):** Der Text geht direkt von deinem Browser an den gewählten Anbieter (`api.elevenlabs.io` bzw. `api.openai.com`), nie an uns. Dort gelten die Datenschutzbedingungen dieses Anbieters. Deinen Schlüssel speichert der Vorleser nur, wenn du „Key merken“ anhakst, und dann nur im Speicher deines Browsers auf deinem Gerät.
- **Bessere Stimme (offline, kostenpflichtig):** Die Stimme rechnet in deinem Browser; der Text verlässt dein Gerät nicht. Beim ersten Benutzen lädt der Vorleser die Stimmdateien einmal von `media.schweinerei.xyz/stimme/v1/` und legt sie im Browser ab. Beim Freischalten prüft unser Server einmal den eingegebenen Code (`enzyklopedie-api.onrender.com/v1/vorleser/freischalten`); der Freischaltcode selbst wird danach ohne Netz geprüft (Signatur, öffentlicher Schlüssel in der Datei). Lizenzen und Quelltext der Stimme: <https://media.schweinerei.xyz/stimme/v1/LIZENZEN.txt>.
- **Webadresse eingeben:** Webadressen laufen über unseren Server, der die Seite für dich abholt (`enzyklopedie-api.onrender.com/v1/vorleser/seite`) und nur an dein Gerät weitergibt; gespeichert wird nichts, weder Adresse noch Inhalt. Das Lesezeichen „Seite vorlesen“ nimmt dagegen den Text direkt aus deinem Browser, ohne unseren Server.
- **Keine Tracker, keine Analyse.** Außer den beiden Punkten bei der besseren Stimme und abgeholten Webadressen gehen keine Daten an uns. Die eingebetteten Bibliotheken (PDF.js, JSZip) stecken in der Datei selbst und werden nicht nachgeladen.
- **Offline nutzbar:** Lade `Vorleser.html` herunter und öffne sie lokal. Mit Gerätestimme funktioniert sie dann ganz ohne Internet.

Für vertrauliche Texte (Kanzlei, Praxis, Verträge) heißt das: Mit der Gerätestimme verlässt kein Wort deinen Rechner.

## Selbst prüfen

1. Live-Datei laden und Prüfsumme bilden:
   ```
   curl -s https://media.schweinerei.xyz/vorleser/Vorleser.html | sha256sum
   ```
   (macOS: `shasum -a 256` statt `sha256sum`)
2. Mit `SHA256SUMS` in diesem Repository vergleichen. Gleiche Zahl = gleiche Datei.
3. Netzwerkaufrufe im Code suchen: `grep -n "fetch(" Vorleser.html` zeigt die Adressen von ElevenLabs und OpenAI, unsere Freischalt-Adresse und unsere Abholstelle für Webadressen (außerhalb der eingebetteten Bibliotheken). `lokalstimme.js`: `curl -s "https://media.schweinerei.xyz/stimme/v1/lokalstimme.js?v=4" | sha256sum`, Vergleich mit `SHA256SUMS`.
4. Eingebettete Bibliotheken prüfen: Die Konstanten `LIB_PDF`, `LIB_PDF_WORKER` und `LIB_JSZIP` sind base64-kodierte, unveränderte Dateien aus den npm-Paketen. Dekodiert haben sie diese Prüfsummen:

   | Konstante | Datei im npm-Paket | SHA-256 |
   |---|---|---|
   | `LIB_PDF` | pdfjs-dist@4.10.38 `legacy/build/pdf.min.mjs` | `44ec6f011027ee77791386b66c14876a5fc29e20bf0433c07c6726fff7212b72` |
   | `LIB_PDF_WORKER` | pdfjs-dist@4.10.38 `legacy/build/pdf.worker.min.mjs` | `bd88805178a26c729db8c0107a5b630cb900ec070f4d8c7529a3e45530afd41d` |
   | `LIB_JSZIP` | jszip@3.10.1 `dist/jszip.min.js` | `acc7e41455a80765b5fd9c7ee1b8078a6d160bbbca455aeae854de65c947d59e` |

   Vergleich mit dem Original: `npm pack pdfjs-dist@4.10.38 jszip@3.10.1`, entpacken, `sha256sum` auf die genannten Dateien.

## Lizenz

Eigener Code (auch `lokalstimme.js`): GNU GPL Version 3 (siehe `LICENSE` und `COPYING`; ältere Stände bis b7f7525 erschienen unter MIT). PDF.js: Apache 2.0. JSZip: MIT. Einzelheiten in `LICENSE`. Die Bausteine der besseren Stimme (onnxruntime-web MIT, piper-phonemize MIT mit espeak-ng GPL-3.0-or-later, Stimmen CC0/CC BY 4.0/gemeinfrei) samt vollständigem Quelltext: <https://media.schweinerei.xyz/stimme/v1/LIZENZEN.txt>.

---

<a id="english"></a>
# Vorleser (English)

Vorleser ("reader") reads texts, PDFs, EPUBs, Markdown and web pages aloud. It is a single file, `Vorleser.html`, and runs entirely in your browser. For the better voice (offline) it additionally loads `lokalstimme.js` (also in this repository). The file published here is byte-for-byte identical to the version running at
<https://media.schweinerei.xyz/vorleser/Vorleser.html?lang=en>.

## Where does your text go?

- **Device voice (no key, free):** the text stays in your browser. Your device's own voice reads it; nothing is sent anywhere.
- **Premium voices (ElevenLabs or OpenAI, with your own API key):** the text goes directly from your browser to the provider you chose (`api.elevenlabs.io` or `api.openai.com`), never to us. That provider's privacy terms apply. Your key is stored only if you tick "Remember the key", and then only in your browser's storage on your device.
- **Better voice (offline, paid):** the voice computes in your browser; the text never leaves your device. On first use the Reader downloads the voice files once from `media.schweinerei.xyz/stimme/v1/` and stores them in the browser. When unlocking, our server checks the entered code once (`enzyklopedie-api.onrender.com/v1/vorleser/freischalten`); after that the unlock code is checked offline (signature, public key inside the file). Licences and source code of the voice: <https://media.schweinerei.xyz/stimme/v1/LIZENZEN.txt>.
- **Entering a web address:** web addresses go through our server, which fetches the page for you (`enzyklopedie-api.onrender.com/v1/vorleser/seite`) and passes it only to your device; nothing is stored, neither the address nor the content. The "Read page aloud" bookmark instead takes the text straight from your browser, without our server.
- **No trackers, no analytics.** Apart from the two points for the better voice and fetched web addresses, no data is sent to us. The embedded libraries (PDF.js, JSZip) are inside the file itself and are never fetched from elsewhere.
- **Works offline:** download `Vorleser.html` and open it locally. With the device voice it then works without any internet connection.

For confidential documents (law firms, medical practices, contracts) this means: with the device voice, not a single word leaves your computer.

## Verify it yourself

1. Download the live file and compute its checksum:
   ```
   curl -s https://media.schweinerei.xyz/vorleser/Vorleser.html | sha256sum
   ```
   (macOS: use `shasum -a 256` instead of `sha256sum`)
2. Compare with `SHA256SUMS` in this repository. Same number = same file.
3. Look for network calls: `grep -n "fetch(" Vorleser.html` shows the ElevenLabs and OpenAI addresses, our unlock address and our web-address fetcher (outside the embedded libraries). `lokalstimme.js`: `curl -s "https://media.schweinerei.xyz/stimme/v1/lokalstimme.js?v=4" | sha256sum`, compare with `SHA256SUMS`.
4. Check the embedded libraries: the constants `LIB_PDF`, `LIB_PDF_WORKER` and `LIB_JSZIP` are base64-encoded, unmodified files from the npm packages; their decoded SHA-256 values are listed in the table above. Compare with the originals via `npm pack pdfjs-dist@4.10.38 jszip@3.10.1`.

## License

Our own code (including `lokalstimme.js`): GNU GPL version 3 (see `LICENSE` and `COPYING`; older versions up to b7f7525 were published under MIT). PDF.js: Apache 2.0. JSZip: MIT. Details in `LICENSE`. The components of the better voice (onnxruntime-web MIT, piper-phonemize MIT with espeak-ng GPL-3.0-or-later, voices CC0/CC BY 4.0/public domain) with complete source code: <https://media.schweinerei.xyz/stimme/v1/LIZENZEN.txt>.
