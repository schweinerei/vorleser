// Lokale Stimme: gemeinsamer Baustein fuer Chat und Vorleser (GNU GPL v3, Porcine Hosting Solutions LLC).
// Neuronale Piper-Stimme laeuft komplett im Browser: einmal laden (Laufzeit + Stimme), im Browser-Speicher
// (Cache Storage) ablegen, danach ohne Netz. Keine fremden Server, keine Zaehlung (R35): alle Dateien kommen von
// media.schweinerei.xyz/stimme/v1/, die Skripte von dieser Seite selbst.
// Stimmen mit freier Lizenz, je Sprache Mann und Frau (R116): DE Thorsten/Kerstin, EN Joe/Kristin/Cori, RU Denis/Natascha
// (int8-Fassung, 18,7-38 MB je Stimme). Namensnennung je Stimme in .quelle (sichtbar in der App) und LIZENZEN.txt.
// Stimme waehlen: Sprache 'de' = gewaehlte Stimme der Sprache (waehle/gewaehlt, im Browser gemerkt), oder direkt 'de:kerstin'.
// Aussprache: espeak-ng (GPL-3.0) in piper_phonemize; Rechenkern onnxruntime-web 1.18 (MIT). Quellen und Lizenzen siehe LIZENZEN.txt.
// Freischaltung: Steckplatz freischaltung(fn). Ohne eingesteckte Pruefung nur auf Seiten mit <meta name="lokalstimme-test">.
(function (g) {
  'use strict';
  var BASIS = 'https://media.schweinerei.xyz/stimme/v1/';
  var CACHE = 'schweinerei-stimme-v1';
  var SKRIPTE = ['ort.wasm.min.js', 'piper_phonemize.js'];
  var LAUFZEIT = [
    { n: 'piper_phonemize.wasm', b: 635212, t: 'application/wasm' },
    { n: 'piper_phonemize.data', b: 18077249, t: 'application/octet-stream' },
    { n: 'ort-wasm-simd.wasm', b: 10595041, t: 'application/wasm' }
  ];
  var NV = 'base model: NVIDIA Hi-Fi TTS (reader Cori Samuel), CC BY 4.0';
  var AUSWAHL = {
    de: [
      { k: 'thorsten', id: 'de_DE-thorsten-medium', name: 'Thorsten', gs: 'm', b: 18652631, quelle: 'Thorsten-Voice (Thorsten Müller), CC0' },
      { k: 'kerstin', id: 'de_DE-kerstin-medium', name: 'Kerstin', gs: 'w', b: 18652633, quelle: 'dataset Kerstin (OHF voice-datasets), CC0; ' + NV }
    ],
    en: [
      { k: 'joe', id: 'en_US-joe-medium', name: 'Joe', gs: 'm', b: 18652631, quelle: 'Piper Joe, CC0' },
      { k: 'kristin', id: 'en_US-kristin-medium', name: 'Kristin', gs: 'w', b: 19349658, quelle: 'Bryce Beattie, LibriVox recordings, public domain' },
      { k: 'cori', id: 'en_GB-cori-high', name: 'Cori', gs: 'w', b: 38136320, quelle: 'Bryce Beattie, LibriVox recordings, public domain' }
    ],
    ru: [
      { k: 'denis', id: 'ru_RU-denis-medium', name: 'Denis', gs: 'm', b: 18652631, quelle: 'Piper Denis, CC0' },
      { k: 'natascha', id: 'ru_RU-natasha-medium', name: 'Natascha', gs: 'w', b: 18652631, quelle: 'dataset SOVA TTS natasha (sova.ai), CC BY 4.0; ' + NV }
    ]
  };
  var doc = g.document;
  var WAHL_KEY = 'lokalstimme:wahl:';
  var STIMMEN = {};   // sp -> gewaehlte Stimme (Kurzweg fuer Chat: STIMMEN[sp].name)
  function merkWahl(sp) { try { return g.localStorage && g.localStorage.getItem(WAHL_KEY + sp); } catch (e) { return null; } }
  function inListe(sp, k) { return (AUSWAHL[sp] || []).filter(function (v) { return v.k === k; })[0] || null; }
  Object.keys(AUSWAHL).forEach(function (sp) { AUSWAHL[sp].forEach(function (v) { v.sp = sp; }); STIMMEN[sp] = inListe(sp, merkWahl(sp)) || AUSWAHL[sp][0]; });
  // 'de' -> gewaehlte Stimme, 'de:kerstin' -> diese Stimme, sonst null
  function ref(x) {
    x = String(x || ''); var i = x.indexOf(':');
    if (i < 0) return STIMMEN[x] || null;
    return inListe(x.slice(0, i), x.slice(i + 1));
  }
  function waehle(sp, k) {
    var v = inListe(sp, k); if (!v) return false;
    STIMMEN[sp] = v; try { g.localStorage.setItem(WAHL_KEY + sp, k); } catch (e) {}
    return true;
  }
  function gewaehlt(sp) { return STIMMEN[sp] || null; }
  function stimmenVon(sp) { return (AUSWAHL[sp] || []).slice(); }

  // Pfad der Begleitskripte = Ordner dieses Skripts (Seite: /vendor/stimme/v1/, Vorleser: media .../stimme/v1/)
  var hier = (doc && doc.currentScript && doc.currentScript.src) || '';
  var SKRIPT_BASIS = hier ? hier.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : BASIS;

  function dateien(sp) {
    var s = ref(sp);
    if (!s) return [];
    return LAUFZEIT.concat([
      { n: s.id + '.int8.onnx', b: s.b, t: 'application/octet-stream' },
      { n: s.id + '.onnx.json', b: 7000, t: 'application/json' }
    ]);
  }
  function groesse(sp) { return dateien(sp).reduce(function (a, d) { return a + d.b; }, 0); }

  // ---------- Freischaltung (Steckplatz) ----------
  var pruefer = function () { return !!(doc && doc.querySelector('meta[name="lokalstimme-test"]')); };
  function freischaltung(fn) { if (typeof fn === 'function') pruefer = fn; }
  function freigeschaltet() { try { return !!pruefer(); } catch (e) { return false; } }

  // ---------- Browser-Speicher ----------
  function hatCache() { return !!(g.caches && typeof g.caches.open === 'function'); }
  var geladen = {};          // Stimmen-id -> true, wenn alle Dateien im Speicher liegen
  function pruefeSpeicher(sp) {
    var v = ref(sp);
    if (!hatCache() || !v) return Promise.resolve(false);
    return g.caches.open(CACHE).then(function (c) {
      return Promise.all(dateien(sp).map(function (d) { return c.match(BASIS + d.n); }));
    }).then(function (rs) {
      var ok = rs.every(function (r) { return !!r; });
      geladen[v.id] = ok;
      return ok;
    }).catch(function () { return false; });
  }
  function bereit(sp) { var v = ref(sp); return !!v && !!geladen[v.id] && freigeschaltet(); }

  function ladeEine(c, d, fortschritt) {
    var url = BASIS + d.n;
    return c.match(url).then(function (r) {
      if (r) { fortschritt(d.n, d.b, d.b); return; }
      return g.fetch(url, { mode: 'cors', credentials: 'omit', cache: 'no-store' }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + d.n);
        var gesamt = +(res.headers.get('Content-Length') || d.b), da = 0, teile = [];
        var leser = res.body && res.body.getReader ? res.body.getReader() : null;
        function weiter() {
          if (!leser) return res.arrayBuffer().then(function (ab) { teile.push(new Uint8Array(ab)); da = ab.byteLength; fortschritt(d.n, da, gesamt); });
          return leser.read().then(function (x) {
            if (x.done) return;
            teile.push(x.value); da += x.value.length; fortschritt(d.n, da, gesamt);
            return weiter();
          });
        }
        return weiter().then(function () {
          var blob = new Blob(teile, { type: d.t });
          return c.put(url, new Response(blob, { headers: { 'Content-Type': d.t, 'Content-Length': String(blob.size) } }));
        });
      });
    });
  }

  // Einmal laden: Laufzeit + Stimme der Sprache. onFortschritt({geladen, gesamt, anteil})
  function lade(sp, onFortschritt) {
    var v = ref(sp);
    if (!v) return Promise.reject(new Error('Stimme fehlt: ' + sp));
    if (!hatCache()) return Promise.reject(new Error('Browser-Speicher nicht verfuegbar'));
    if (!freigeschaltet()) return Promise.reject(new Error('nicht freigeschaltet'));
    try { if (g.navigator.storage && g.navigator.storage.persist) g.navigator.storage.persist(); } catch (e) {}
    var liste = dateien(sp), stand = {}, gesamt = groesse(sp);
    function fortschritt(n, da, ges) {
      stand[n] = da;
      if (typeof onFortschritt === 'function') {
        var s = 0; for (var k in stand) s += stand[k];
        try { onFortschritt({ geladen: s, gesamt: gesamt, anteil: Math.min(1, s / gesamt) }); } catch (e) {}
      }
    }
    return g.caches.open(CACHE).then(function (c) {
      // nacheinander: auf dem Handy schont das den Speicher, Fortschritt bleibt ehrlich
      return liste.reduce(function (p, d) { return p.then(function () { return ladeEine(c, d, fortschritt); }); }, Promise.resolve());
    }).then(function () { return pruefeSpeicher(sp); }).then(function (ok) {
      try { g.dispatchEvent(new g.CustomEvent('lokalstimme', { detail: { sprache: v.sp, stimme: v.k, geladen: ok } })); } catch (e) {}
      return ok;
    });
  }

  function vergiss(sp) {
    if (!hatCache()) return Promise.resolve();
    return g.caches.open(CACHE).then(function (c) {
      var namen = sp ? dateien(sp).slice(LAUFZEIT.length) : null;
      if (!namen) return g.caches['delete'](CACHE);
      return Promise.all(namen.map(function (d) { return c['delete'](BASIS + d.n); }));
    }).then(function () { var v = sp && ref(sp); if (v) geladen[v.id] = false; else geladen = {}; stimmen = {}; if (wk) wk.postMessage({ t: 'vergiss' }); });
  }

  function ausSpeicher(name) {
    return g.caches.open(CACHE).then(function (c) { return c.match(BASIS + name); }).then(function (r) {
      if (!r) throw new Error('nicht im Speicher: ' + name);
      return r;
    });
  }

  // ---------- Laufzeit (einmal je Seite) ----------
  var laufzeit = null;
  function skript(src) {
    return new Promise(function (ok, nein) {
      var s = doc.createElement('script'); s.src = src; s.async = true;
      s.onload = function () { ok(); }; s.onerror = function () { nein(new Error('Skript fehlt: ' + src)); };
      doc.head.appendChild(s);
    });
  }
  // ORT holt seinen Rechenkern per fetch: Abrufe auf BASIS beantwortet der Browser-Speicher (offline)
  var fetchUmgeleitet = false;
  function leiteFetchUm() {
    if (fetchUmgeleitet) return; fetchUmgeleitet = true;
    var orig = g.fetch;
    g.fetch = function (eingabe, opt) {
      var url = typeof eingabe === 'string' ? eingabe : (eingabe && eingabe.url) || '';
      if (url.indexOf(BASIS) === 0 && hatCache()) {
        return g.caches.open(CACHE).then(function (c) { return c.match(url.replace(/[?#].*$/, '')); })
          .then(function (r) { return r || orig.call(g, eingabe, opt); });
      }
      return orig.call(g, eingabe, opt);
    };
  }
  function starteLaufzeit() {
    if (laufzeit) return laufzeit;
    laufzeit = Promise.all(SKRIPTE.map(function (n) { return g[n === 'ort.wasm.min.js' ? 'ort' : 'createPiperPhonemize'] ? null : skript(SKRIPT_BASIS + n + '?v=1'); }))
      .then(function () { return Promise.all([ausSpeicher('piper_phonemize.wasm'), ausSpeicher('piper_phonemize.data')]); })
      .then(function (rs) { return Promise.all([rs[0].arrayBuffer(), rs[1].arrayBuffer()]); })
      .then(function (bufs) {
        leiteFetchUm();
        var ort = g.ort;
        ort.env.wasm.numThreads = 1;          // ohne cross-origin isolation nur ein Faden
        ort.env.wasm.simd = true;
        ort.env.wasm.proxy = false;
        ort.env.wasm.wasmPaths = BASIS;
        return WebAssembly.compile(bufs[0]).then(function (modul) { return { ort: ort, phonModul: modul, phonDaten: bufs[1] }; });
      });
    laufzeit['catch'](function () { laufzeit = null; });
    return laufzeit;
  }

  // Text -> Phonem-IDs (piper_phonemize/espeak-ng). Je Aufruf eine frische Instanz (callMain laeuft einmal je Instanz),
  // Wasm und Sprachdaten kommen aus dem Speicher, nicht aus dem Netz.
  function phoneme(lz, text, espeakStimme) {
    var ids = [];
    return g.createPiperPhonemize({
      print: function (zeile) { try { var j = JSON.parse(zeile); if (j && j.phoneme_ids) ids.push(j.phoneme_ids); } catch (e) {} },
      printErr: function () {},
      noInitialRun: true,
      instantiateWasm: function (imports, empfang) {
        WebAssembly.instantiate(lz.phonModul, imports).then(function (inst) { empfang(inst, lz.phonModul); });
        return {};
      },
      getPreloadedPackage: function () { return lz.phonDaten.slice(0); },
      locateFile: function (p) { return BASIS + p; }
    }).then(function (m) {
      try {
        m.callMain(['-l', espeakStimme, '--input', JSON.stringify([{ text: text }]), '--espeak_data', '/espeak-ng-data']);
      } catch (e) { if (!(e && (e.name === 'ExitStatus' || e.status === 0))) throw e; }
      return ids;
    });
  }

  var stimmen = {};   // Stimmen-id -> Promise({sitzung, cfg})
  function stimme(sp) {
    var s = ref(sp);
    if (!s) return Promise.reject(new Error('Stimme fehlt: ' + sp));
    var id = s.id;
    if (stimmen[id]) return stimmen[id];
    stimmen[id] = starteLaufzeit().then(function (lz) {
      return Promise.all([ausSpeicher(s.id + '.onnx.json').then(function (r) { return r.json(); }),
        ausSpeicher(s.id + '.int8.onnx').then(function (r) { return r.arrayBuffer(); })])
        .then(function (x) {
          return lz.ort.InferenceSession.create(new Uint8Array(x[1]), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' })
            .then(function (sitzung) { return { lz: lz, sitzung: sitzung, cfg: x[0] }; });
        });
    });
    stimmen[id]['catch'](function () { delete stimmen[id]; });
    return stimmen[id];
  }

  // Ein Satz -> Float32Array (22050 Hz). tempo > 1 = schneller
  function rechne(st, text, tempo) {
    var cfg = st.cfg, inf = cfg.inference || {}, ort = st.lz.ort;
    return phoneme(st.lz, text, (cfg.espeak && cfg.espeak.voice) || 'de').then(function (saetze) {
      var stuecke = [];
      return saetze.reduce(function (p, ids) {
        return p.then(function () {
          if (!ids || !ids.length) return;
          var n = ids.length, big = new BigInt64Array(n);
          for (var i = 0; i < n; i++) big[i] = BigInt(ids[i]);
          var feeds = {
            input: new ort.Tensor('int64', big, [1, n]),
            input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(n)]), [1]),
            scales: new ort.Tensor('float32', Float32Array.from([inf.noise_scale || 0.667, (inf.length_scale || 1) / (tempo || 1), inf.noise_w || 0.8]), [3])
          };
          if (cfg.num_speakers > 1) feeds.sid = new ort.Tensor('int64', BigInt64Array.from([0n]), [1]);
          return st.sitzung.run(feeds).then(function (out) { stuecke.push(out.output.data); });
        });
      }, Promise.resolve()).then(function () {
        var len = stuecke.reduce(function (a, b) { return a + b.length; }, 0), alles = new Float32Array(len), o = 0;
        stuecke.forEach(function (b) { alles.set(b, o); o += b.length; });
        // Pegel wie Piper selbst: jeder Satz auf Spitze ~0,95 (sonst rund 8 dB leiser als die Probe, gemessen 19.12.)
        var spitze = 0; for (var j = 0; j < len; j++) { var v = alles[j] < 0 ? -alles[j] : alles[j]; if (v > spitze) spitze = v; }
        if (spitze > 0.01) { var f = 0.95 / spitze; for (var k = 0; k < len; k++) alles[k] *= f; }
        return { pcm: alles, rate: (cfg.audio && cfg.audio.sample_rate) || 22050 };
      });
    });
  }

  // ---------- Rechnen im eigenen Faden (Web Worker) ----------
  // Die Stimme rechnet nicht auf der Seite selbst, sonst stockt die Seite bis zur Browsermeldung "Seite reagiert nicht"
  // (Rico 21.12.). Der Worker laedt dieselben Skripte und Dateien aus dem Browser-Speicher. Laesst der Browser keinen
  // Worker zu oder scheitert der erste Auftrag darin, rechnet die Seite wie bisher selbst (gleiche Funktionen phoneme/rechne).
  function wkHaupt() {
    var lz = null, sitzungen = {}, SKRIPTE_W = null;
    function ausSpeicherW(n) {
      return caches.open(CACHE).then(function (c) { return c.match(BASIS + n); }).then(function (r) {
        if (!r) throw new Error('nicht im Speicher: ' + n);
        return r;
      });
    }
    function laufzeitW() {
      if (lz) return lz;
      lz = Promise.resolve().then(function () {
        importScripts(SKRIPTE_W + 'ort.wasm.min.js?v=1', SKRIPTE_W + 'piper_phonemize.js?v=1');
        var orig = self.fetch;
        self.fetch = function (eingabe, opt) {
          var url = typeof eingabe === 'string' ? eingabe : (eingabe && eingabe.url) || '';
          if (url.indexOf(BASIS) === 0) {
            return caches.open(CACHE).then(function (c) { return c.match(url.replace(/[?#].*$/, '')); })
              .then(function (r) { return r || orig.call(self, eingabe, opt); });
          }
          return orig.call(self, eingabe, opt);
        };
        var ort = self.ort;
        ort.env.wasm.numThreads = 1; ort.env.wasm.simd = true; ort.env.wasm.proxy = false; ort.env.wasm.wasmPaths = BASIS;
        return Promise.all([ausSpeicherW('piper_phonemize.wasm'), ausSpeicherW('piper_phonemize.data')]);
      }).then(function (rs) { return Promise.all([rs[0].arrayBuffer(), rs[1].arrayBuffer()]); })
        .then(function (bufs) { return WebAssembly.compile(bufs[0]).then(function (m) { return { ort: self.ort, phonModul: m, phonDaten: bufs[1] }; }); });
      lz['catch'](function () { lz = null; });
      return lz;
    }
    function sitzungW(id) {
      if (sitzungen[id]) return sitzungen[id];
      sitzungen[id] = laufzeitW().then(function (l) {
        return Promise.all([ausSpeicherW(id + '.onnx.json').then(function (r) { return r.json(); }),
          ausSpeicherW(id + '.int8.onnx').then(function (r) { return r.arrayBuffer(); })]).then(function (x) {
          return l.ort.InferenceSession.create(new Uint8Array(x[1]), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' })
            .then(function (s) { return { lz: l, sitzung: s, cfg: x[0] }; });
        });
      });
      sitzungen[id]['catch'](function () { delete sitzungen[id]; });
      return sitzungen[id];
    }
    // Auftraege der Reihe nach (ein Faden; ein neuer Auftrag wartet auf den vorigen)
    var kette = Promise.resolve();
    self.onmessage = function (e) {
      var m = e.data || {};
      if (m.t === 'init') { BASIS = m.basis; CACHE = m.cache; SKRIPTE_W = m.skript; return; }
      if (m.t === 'vergiss') { sitzungen = {}; return; }
      kette = kette.then(function () {
        return sitzungW(m.id).then(function (st) {
          if (m.t === 'vorbereiten') { self.postMessage({ n: m.n, ok: true }); return; }
          return rechne(st, m.text, m.tempo).then(function (r) { self.postMessage({ n: m.n, pcm: r.pcm.buffer, rate: r.rate }, [r.pcm.buffer]); });
        })['catch'](function (x) { self.postMessage({ n: m.n, fehler: String((x && x.message) || x) }); });
      });
    };
  }
  var wk = null, wkAus = false, wkTraegt = false, wkNr = 0, wkOffen = {};
  function wkAbschalten() {
    wkAus = true;
    try { if (wk) wk.terminate(); } catch (e) {}
    wk = null;
    var o = wkOffen; wkOffen = {};
    Object.keys(o).forEach(function (k) { o[k].weg(); });
  }
  function worker() {
    if (wkAus) return null;
    if (wk) return wk;
    try {
      if (!g.Worker || !g.Blob || !g.URL || !g.URL.createObjectURL) { wkAus = true; return null; }
      var src = '"use strict";var g=self,BASIS,CACHE;\n' + phoneme.toString() + '\n' + rechne.toString() + '\n(' + wkHaupt.toString() + ')();\n';
      var url = g.URL.createObjectURL(new g.Blob([src], { type: 'text/javascript' }));
      wk = new g.Worker(url);
      wk.onmessage = function (e) {
        var d = e.data || {}, o = wkOffen[d.n];
        if (!o) return;
        delete wkOffen[d.n];
        if (d.fehler) { if (!wkTraegt && !/nicht im Speicher/.test(d.fehler)) { wkAbschalten(); o.weg(); return; } o.nein(new Error(d.fehler)); return; }
        wkTraegt = true;
        o.ok(d.pcm ? { pcm: new Float32Array(d.pcm), rate: d.rate } : true);
      };
      wk.onerror = function (e) { try { e.preventDefault(); } catch (x) {} wkAbschalten(); };
      wk.postMessage({ t: 'init', basis: BASIS, cache: CACHE, skript: SKRIPT_BASIS });
      return wk;
    } catch (e) { wkAbschalten(); return null; }
  }
  // Auftrag an den Worker; faellt er aus, uebernimmt die Seite (ersatz)
  function imWorker(nachricht, ersatz) {
    var w = worker();
    if (!w) return ersatz();
    return new Promise(function (ok, nein) {
      var n = ++wkNr;
      wkOffen[n] = { ok: ok, nein: nein, weg: function () { ersatz().then(ok, nein); } };
      nachricht.n = n;
      w.postMessage(nachricht);
    });
  }
  function vorbereitet(sp) {
    var s = ref(sp);
    if (!s) return Promise.reject(new Error('Stimme fehlt: ' + sp));
    return imWorker({ t: 'vorbereiten', id: s.id }, function () { return stimme(sp).then(function () { return true; }); });
  }
  function rechneSatz(sp, text, tempo) {
    var s = ref(sp);
    if (!s) return Promise.reject(new Error('Stimme fehlt: ' + sp));
    return imWorker({ t: 'rechne', id: s.id, text: text, tempo: tempo || 1 }, function () { return stimme(sp).then(function (st) { return rechne(st, text, tempo); }); });
  }

  // Satzweise teilen (Handy: kurzer Start, Rechnen laeuft waehrend des Abspielens weiter)
  function saetze(text, max) {
    max = max || 220;
    var abs = String(text || '').split(/\n\s*\n|\n/).map(function (s) { return s.trim(); }).filter(Boolean), out = [];
    abs.forEach(function (p) {
      var ss = p.match(/[^.!?…]+[.!?…]+["“”»«')\]]*\s*|[^.!?…]+$/g) || [p], cur = '';
      ss.forEach(function (s) {
        s = s.trim(); if (!s) return;
        while (s.length > max) { var c = s.lastIndexOf(' ', max); if (c <= 0) c = max; if (cur) { out.push(cur); cur = ''; } out.push(s.slice(0, c)); s = s.slice(c).trim(); }
        if (cur && (cur + ' ' + s).length > max) { out.push(cur); cur = s; } else cur = cur ? cur + ' ' + s : s;
        if (cur.length > 60) { out.push(cur); cur = ''; }
      });
      if (cur) out.push(cur);
    });
    return out;
  }

  // ---------- Abspielen ----------
  var ac = null, lauf = 0, quellen = [];
  function kontext() {
    var AC = g.AudioContext || g.webkitAudioContext;
    if (!ac && AC) ac = new AC();
    if (ac && ac.state === 'suspended' && ac.resume) ac.resume();
    return ac;
  }
  function stopp() {
    lauf++;
    quellen.forEach(function (q) { try { q.onended = null; q.stop(); } catch (e) {} });
    quellen = [];
  }
  // sprich(text, sp, {tempo, onStart, onSatz(i, n), onEnde, onFehler, messung}) -> {stopp}
  // Muss aus einem Klick heraus starten (iOS: AudioContext wird im Klick geweckt).
  function sprich(text, sp, opt) {
    opt = opt || {};
    stopp();
    var meins = lauf, ctx = kontext(), teile = saetze(text), t0 = g.performance ? g.performance.now() : Date.now();
    var mess = { start_ms: t0, erster_ton_ms: null, rechen_ms: 0, audio_s: 0, saetze: teile.length };
    if (!ctx) { if (opt.onFehler) opt.onFehler(new Error('kein Audio')); return { stopp: stopp, messung: mess }; }
    if (!teile.length) { if (opt.onEnde) opt.onEnde(mess); return { stopp: stopp, messung: mess }; }
    var naechsteZeit = 0, offen = 0, fertigGerechnet = false;
    function ende() {
      if (meins !== lauf) return;
      if (fertigGerechnet && offen === 0) { if (opt.onEnde) opt.onEnde(mess); }
    }
    function spiele(pcm, rate) {
      if (meins !== lauf) return;
      var buf = ctx.createBuffer(1, pcm.length, rate); buf.getChannelData(0).set(pcm);
      var q = ctx.createBufferSource(); q.buffer = buf; q.connect(ctx.destination);
      var jetzt = ctx.currentTime, ab = Math.max(jetzt + 0.03, naechsteZeit);
      q.start(ab); naechsteZeit = ab + buf.duration + 0.18;   // kurze Satzpause
      quellen.push(q); offen++;
      q.onended = function () { offen--; quellen = quellen.filter(function (x) { return x !== q; }); ende(); };
      if (mess.erster_ton_ms == null) { mess.erster_ton_ms = Math.round((g.performance ? g.performance.now() : Date.now()) - t0 + (ab - jetzt) * 1000); if (opt.onStart) opt.onStart(mess); }
      mess.audio_s += buf.duration;
    }
    vorbereitet(sp).then(function () {
      var i = 0;
      function weiter() {
        if (meins !== lauf) return;
        if (i >= teile.length) { fertigGerechnet = true; ende(); return; }
        // Puffer: hoechstens ~12 s voraus rechnen, dann warten (Handy-Speicher)
        if (naechsteZeit - ctx.currentTime > 12) { g.setTimeout(weiter, 400); return; }
        var a = g.performance ? g.performance.now() : Date.now(), nr = i++;
        rechneSatz(sp, teile[nr], opt.tempo).then(function (r) {
          mess.rechen_ms += (g.performance ? g.performance.now() : Date.now()) - a;
          if (opt.onSatz) try { opt.onSatz(nr, teile.length); } catch (e) {}
          spiele(r.pcm, r.rate);
          g.setTimeout(weiter, 0);
        })['catch'](function (e) { if (meins === lauf && opt.onFehler) opt.onFehler(e); });
      }
      weiter();
    })['catch'](function (e) { if (meins === lauf && opt.onFehler) opt.onFehler(e); });
    return { stopp: stopp, messung: mess };
  }

  // Ganzen Text zu WAV rechnen (Test, Download) ohne Abspielen
  function alsWav(text, sp, tempo) {
    return vorbereitet(sp).then(function () {
      var teile = saetze(text), pcm = [], rate = 22050;
      return teile.reduce(function (p, t) { return p.then(function () { return rechneSatz(sp, t, tempo).then(function (r) { pcm.push(r.pcm); rate = r.rate; }); }); }, Promise.resolve())
        .then(function () {
          var n = pcm.reduce(function (a, b) { return a + b.length; }, 0), dv = new DataView(new ArrayBuffer(44 + n * 2)), o = 44;
          function s(off, str) { for (var i = 0; i < str.length; i++) dv.setUint8(off + i, str.charCodeAt(i)); }
          s(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); s(8, 'WAVE'); s(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
          dv.setUint32(24, rate, true); dv.setUint32(28, rate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); s(36, 'data'); dv.setUint32(40, n * 2, true);
          pcm.forEach(function (b) { for (var i = 0; i < b.length; i++) { var v = Math.max(-1, Math.min(1, b[i])); dv.setInt16(o, v < 0 ? v * 32768 : v * 32767, true); o += 2; } });
          return new Blob([dv.buffer], { type: 'audio/wav' });
        });
    });
  }

  if (g.addEventListener) g.addEventListener('pagehide', stopp);
  Object.keys(AUSWAHL).forEach(function (sp) { AUSWAHL[sp].forEach(function (v) { pruefeSpeicher(sp + ':' + v.k); }); });

  g.EnzyLokalStimme = {
    sprachen: ['de', 'en', 'ru'], STIMMEN: STIMMEN, AUSWAHL: AUSWAHL, BASIS: BASIS,
    stimmenVon: stimmenVon, waehle: waehle, gewaehlt: gewaehlt, ref: ref,
    freischaltung: freischaltung, freigeschaltet: freigeschaltet,
    groesse: groesse, pruefeSpeicher: pruefeSpeicher, bereit: bereit, lade: lade, vergiss: vergiss,
    vorbereiten: vorbereitet,
    imHintergrund: function () { return !!wk && !wkAus; },
    sprich: sprich, stopp: stopp, alsWav: alsWav, saetze: saetze
  };
})(window);
