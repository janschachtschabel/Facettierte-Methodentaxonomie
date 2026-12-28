# Phasentext-Modell in der App

Stand 28.12.2026. Auftrag Jan (28.12., 11:26): Das kleine Phasenmodell kommt als Option in den letzten Baukastenschritt. LLM-frei ist immer der bevorzugte Weg, das LLM eine Zusatzoption. Wenn ein Modell oder LLM rechnet, sieht man einen Wartebalken oder eine Zeitschätzung.

## Ziele

- Schritt 4 („Fertiges thematisches Szenario“) bietet drei Stufen: Sofort-Fassung (wie heute, ohne Rechnen), Phasentexte mit dem kleinen Modell (ohne LLM, auf dem Server) und KI-Ausarbeitung (LLM).
- Hauptknöpfe und „Weiter“ führen nur über LLM-freie Wege. Ein LLM läuft nur, wenn jemand den KI-Knopf drückt.
- LLM-Anbindung wie bisher: Server-LLM nur mit `LLM_API_KEY` (Standardmodell `gpt-6-luna`). Ohne Server-LLM können Nutzende eine eigene OpenAI-kompatible Anbindung eintragen (vorhanden: `ByokModal`, direkt aus dem Browser oder über den Server mit eigenem Schlüssel). Diese Anfragen laufen nie über Jans Schlüssel.
- Wartebalken: beim Modell mit echtem Fortschritt je Phase und Restzeit, beim LLM mit geschätzter Dauer.
- API und MCP können dasselbe (`mode: "modell"`).

## Nicht-Ziele

- Kein Modell im Browser. Kein Ersetzen der Sofort-Fassung: Sie bleibt der Rückfall, wenn das Modell fehlt.
- Keine automatische Modellrechnung beim Öffnen von Schritt 4 (Serverlast); sie läuft auf Knopfdruck.

## Modell und Laufzeit

- Hugging Face `JanSchachtschabel/fmt-phasentext-mt5-small-de`, Ordner `onnx/`: `encoder_model.onnx` und `decoder_model_merged.onnx` (fp32, 395 MB), dazu `tokenizer.json`, `tokenizer_config.json`, `config.json`, `generation_config.json`.
- Gemessen (Workstation, 4 Threads): 1,71 s je Phase, 476 MB RAM; Texte wortgleich mit PyTorch. int8 schreibt schlechteres Deutsch und wird nicht angeboten.
- Eigene gierige Schleife in Node mit `onnxruntime-node` und `@huggingface/tokenizers`, wie beim Stundenleser. Erster Schritt: `use_cache_branch = false` mit leeren Cache-Tensoren `[1, Köpfe, 0, d_kv]`; danach `true` mit dem Cache des Vorschritts. Der Encoder-Cache stammt aus dem ersten Schritt. Höchstens 256 neue Tokens, Ende bei `eos_token_id`.
- Einstellungen wie beim Stundenleser: `FMT_PHASENTEXT_DIR` (`none` schaltet ab), `FMT_PHASENTEXT_REPO`, `FMT_PHASENTEXT_REVISION`, `FMT_PHASENTEXT_TOKEN` (sonst `HF_TOKEN`), `FMT_PHASENTEXT_THREADS`. Der Server lädt beim Start fehlende Dateien herunter und läuft ohne Modell weiter.
- Warteschlange: eine Phase nach der anderen über alle Anfragen hinweg, damit ein kleiner Server nicht überläuft. Die Schätzung nutzt den gleitenden Mittelwert der letzten Phasen (Anfang: 2 s).

## Eingabe

`eingabeText` aus `scripts/phasentexte/bausteine.mts` wandert nach `@fmt/core` (`phasentext.ts`), damit Training und App dasselbe Format bauen. Der Server baut je Phase aus der Sofort-Fassung (`buildElaborateBriefing`): Thema, Fach, Stufe (Name des Bildungsbereichs), Ziele (aus `lernziele`, höchstens drei), Phase `i von n`, Methode mit Kurzbeschreibung und Schritten, Lehrkraft und Lernende der Sofort-Fassung, Material (WLO-Treffer der Phase, höchstens zwei), Nachbarphasen. Davor `phasentext: `, Zeilen mit ` | ` verbunden. Wiederholungen ohne Minuten in dieser Stunde bekommen keinen Modelltext.

## Ausgabe

Der Modelltext ersetzt die Spalte „Ablauf“ (`methodProcedure`) der Phase. Lehrkraft und Lernende bleiben aus der Sofort-Fassung. Die Antwort sagt je Phase `herkunft: "modell"`.

## Schnittstelle

`POST /api/assistant/phasentexte` mit derselben Nutzlast wie `/elaborate`. Antwort als NDJSON wie beim Material-Stream: zuerst `{ "typ": "start", "phasen", "schaetzungMs" }`, dann je Phase `{ "typ": "phase", "key", "nr", "von", "text", "restMs" }`, am Ende `{ "typ": "ende", …Ausarbeitung }` oder `{ "typ": "fehler" }`. Ohne Modell: 503 mit Hinweis, die App bleibt bei der Sofort-Fassung. Mehr als 60 wartende Phasen: ebenfalls 503 (ausgelastet). `/api/meta` meldet `phasentextModell: { bereit, modell, msJePhase }`. Limit wie die LLM-Routen (`LLM_RATE_LIMIT_PER_MIN`), weil eine Anfrage Sekunden CPU kostet; die Warteschlange rechnet über alle Anfragen eine Phase nach der anderen.

MCP `elaborate_plan` und `/elaborate` nehmen `mode: "modell"` und antworten ohne Strom mit der fertigen Tabelle.

## Oberfläche

- Schritt 4: Hauptknopf „Phasentexte ohne KI schreiben (ca. N s)“, wenn das Modell bereit ist. KI-Knopf schlicht daneben, nur sichtbar mit verfügbarem LLM.
- Schritt 1: „Ablauf vorschlagen“ nutzt immer die Regeln und die lokalen Modelle, „Mit KI vorschlagen“ ist der zweite Knopf (vorher war mit verbundener KI der KI-Weg der Hauptknopf).
- Material-Schritt: Hauptknopf „Material-Vorlage ohne KI“, KI-Material als zweiter Knopf.
- Wartebalken (`Wartebalken.tsx`): Balken, „Phase 2 von 6 · noch etwa 7 s“, beim LLM „KI arbeitet · erfahrungsgemäß etwa 20 s“, mit `aria-live`.

## Tests

- Kern: Eingabeformat (dieselben Fälle wie `phasentexte.test.ts`).
- Server: Schleife mit gefälschter ONNX-Sitzung (Eingabenamen, Cache-Weitergabe, Ende bei EOS und bei 256), Warteschlange und Schätzung, Route mit gefälschtem Modell (NDJSON, 503 ohne Modell), MCP-Modus.
- Web: Knopfreihenfolge (LLM-frei primär), Wartebalken-Text.
- Echtes Modell: Gleichheit der Texte mit Python auf der Workstation (5 Phasen).

## Ansätze

1. **Eigene Schleife in Node (gewählt):** passt zu Stundenleser und Textmodell, keine neue Abhängigkeit, gleiche Texte wie Python.
2. transformers.js: bringt die Schleife mit, aber eine große neue Abhängigkeit und eigene Download-Wege.
3. Python-Dienst neben dem Server: zweiter Prozess und mehr Speicher im Docker-Bild.
