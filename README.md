# Szenariobaukasten

**Lehr- und Lernszenarien planen, didaktisch begründet.**

Der Szenariobaukasten setzt aus einer kurzen Beschreibung einen Ablauf mit passenden Methoden zusammen, passt ihn an Teilgruppen an und ordnet Material zu. Grundlage ist die **Facettierte Methodentaxonomie (FMT)**: ein offener, maschinenlesbarer **Methodenkatalog** für den deutschsprachigen Bildungsraum, den auch die REST-API und der MCP-Server nutzen. Für Lehrende in Schule, Hochschule und Weiterbildung, Didaktiker:innen und KI-Agents.

> **Zum Namen:** Die App heißt seit Dezember 2026 „Szenariobaukasten“ (vorher „FMT Methodendatenbank“). „Facettierte Methodentaxonomie (FMT)“ bleibt der Name der fachlichen Grundlage. Repository, Paketnamen, Docker-Image, Umgebungsvariablen und Adressen heißen vorerst weiter wie bisher.

> **Entwicklungsstand:** Neue Profile und Methoden aus der Auswertung synthetischer Planungen, siehe [FMT19-ENTWICKLUNG.md](FMT19-ENTWICKLUNG.md).

- **Autor (Inhalte, Taxonomie & Grafiken):** Jan Schachtschabel
- **Inhalts- & Datenlizenz:** [CC BY 4.0](LICENSE-CONTENT.md) (`https://creativecommons.org/licenses/by/4.0/`)
- **Software-Quellcode:** [Apache License 2.0](LICENSE)
- **Ausführlicher Betriebs-, Deployment- & Konfigurations-Guide:** [docs/DEPLOYMENT-UND-KONFIGURATION.md](docs/DEPLOYMENT-UND-KONFIGURATION.md)

---

## Funktionsumfang

- **FMT 4.1 (aktueller Stand):** Jede Methode hat ein Profil aus 65 Methodenfacetten, geordnet nach den neun W-Feldern (Lernziele, Lerninhalte, Lernende, Lernbegleitung, Lernumgebung, Zeit, Lehr- und Lernmethode, Medien, Überprüfung); jede Aussage hat eine Aussageart (Bauweise, Beitrag, Bedarf, Eignung, Einordnung) und eine Rolle (Angebot, Bedingung, Hinweis). 17 Szenariofacetten beschreiben die Anfrage. Die Methodensuche nach dem Eingabevertrag ordnet jede Methode in eine Zusageklasse ein (gestützt, gestützt mit Vorbehalt, zu klären, Idee, Konflikt) und nennt offene Punkte und die nächste Rückfrage; Anpassungen für Teilgruppen werden in fester Reihenfolge geprüft. Alle Katalogaussagen sind ungeprüft, bis die Kuration läuft; die App gibt keine Planzusage. Web-App: Methodenseite, Vergleich, Katalog und Systematik nach W-Feldern und Facetten; REST `GET /api/profiles` (kompaktes Profilbündel), `POST /api/search`, MCP `search_methods`. Änderungen: [docs/fmt4/AENDERUNGEN-2.1-bis-4.1.md](docs/fmt4/AENDERUNGEN-2.1-bis-4.1.md).
- **Methodenkatalog (419 Methoden, 5 Hilfen, 93 SKOS-Vokabulare):** 22 redaktionell kuratierte Kernbausteine + breit gestreute Ersterfassungen über das Ansatzregister (83 Einträge: 44 Ansatzfamilien, 21 Querschnittsprinzipien, 10 Rahmen, 8 Bildungsaufgaben), Granularitätsebenen (`R1`–`R4`) und Facetten – jeweils mit Methodenprofil nach W-Feldern, Kurzprofil und 5-Achsen-Steuerungsprofil des Bausteins, Durchführungsschritten, Kernkomponenten, Qualitätsrisiken, Evidenzgrad (mit Geltung & Gegenposition), Piktogramm, Mini-Ablaufgrafik und geprüften freien Quellen.
- **Zero-LLM-First (`< 5 ms`, 0 € Betriebskosten):**
  - Facettierte Suche, 5-Stufen-Zuordnung (`lesen()` + `zuordnen()`), 13-Regeln-Validator (`R-00`–`R-12`), Binnendifferenzierungsmatrix (116 Variablen × 172 Maßnahmen), 7 druckfertige Material-Strukturvorlagen und hybride Freitext-Klassifikation (`POST /api/classify`, `POST /api/plan`) laufen **komplett ohne Sprachmodell**.
  - Optionales kontextuelles Embedding **`moz-embeddings-de-en`** (ONNX, MIT, 32 MB) für Textsignale im Baukasten und in der API (`npm run download:embedding`, im Docker-Image automatisch nachgeladen). Das ältere statische Model2Vec-Modell (`npm run download:m2v`) wird weiter unterstützt, das Textmodell hat Vorrang.
- **Ablaufplanung (ungeprüfte Ablaufvorlagen, Regel K9): W-Raster, Bedarf, Teilgruppen, Planungsprofile und Begleitziele:** Jede Angabe einer Methode gehört zu einer von neun W-Fragen und einer von fünf Arten von Aussagen (Bauweise, Beitrag, Bedarf, Eignung, Einordnung). Die Wissensart eines Schritts bindet die Kette, Raum- und Schriftbedarf werden mit den Rahmenbedingungen abgeglichen, und 16 Passungsregeln nennen jede Meldung mit Wirkung und Grundlage (`regelmeldungen`). Ein Merkmal einer Teilgruppe tauscht die Methode nur mit Befund, sonst gibt es eine Hilfe in derselben Methode (`data/teilgruppen.json`). Fünf Planungsprofile (Schule, Berufsschule, Betrieb, Hochschule, Erwachsenenbildung) geben dem Entwurf mit sieben Kernfeldern die Begriffe des Bereichs. Begleitziele (Sprache, soziales Lernen, Selbstregulation) ordnen nur unter gleichwertigen Methoden und schlagen einen kurzen `begleitstrang` vor. Hilfen (`eintragsart: hilfe`) sind nie eine Phase. Grenzen und offene Punkte stehen auf der Systematikseite; Datenpflege nach dem [Kodierleitfaden](docs/datenpflege/2026-11-27-kodierleitfaden-fmt2.md), Stand der Qualitätsfälle im [Abschlussbericht](docs/qualitaet/2026-11-27-fmt2-abschluss.md).
- **Szenariobaukasten (5 Schritte) & Exporte:** Live-Zeitband (`TimelineBandSvg`), Didaktische Partitur, IMS-LD-Verlaufsplan, eigener Schritt 3 „Binnendifferenzierung“ (startet mit Standardgruppe + klickbaren Teilgruppen-Chips, UDL-Basis & Zielkonflikten), Live-WLO-OER-Suche (`wwwurl`), druckfertiger PDF-Export (inkl. UDL, Zielkonflikten & isolierten Materialseiten), **1-Seiten-A4-Kurzablauf (Pultvorlage)**, Markdown/LaTeX-Formeln (KaTeX offline), Word/LibreOffice (`.doc`), HTML+JSON-LD, **IMS Common Cartridge (`.imscc`)** und **Moodle-XML**.
- **Flexible KI-Anbindung (optional):**
  1. **Zero-LLM-Standard:** Server läuft ohne API-Key; API & MCP liefern bei komplexen Aufgaben fertige `llmBriefing`-Pakete für das eigene Enduser-LLM.
  2. **Eigene KI in den App-Einstellungen (`⚙ KI-Einstellungen`):** Endnutzer können direkt im Browser jede OpenAI-kompatible Anbindung eintragen (OpenAI, Google Gemini, Mistral AI, OpenRouter, GWDG Academic Cloud, Groq, **lokales Ollama / LM Studio** oder eigene LiteLLM/vLLM-Endpunkte – inkl. Browser-Direktmodus ohne Weitergabe des Keys an den FMT-Server).
  3. **Optionales Server-LLM per ENV:** Strikt opt-in über `LLM_API_KEY`.
- **MCP-Server (9 Werkzeuge) & Linked Data:** Remote-MCP (`/mcp` via Streamable HTTP) + lokaler `stdio`-Start mit `describe_vocabulary`, `resolve_terms`, `search_methods`, `get_methods`, `plan_scenario`, `check_plan`, `differentiate_plan` (auch für Einzelmethoden & freie Chat-Entwürfe), `elaborate_plan` und `search_oer`; REST-API ohne Versionsnummer unter `/api` (frühere Pfade unter `/api/v1` und der Alias `/zuordnung` antworten weiter, die unter `/api/v3` sind beendet und antworten mit `410`), SKOS je Vokabular (`/vocabs/<id>.ttl`), JSON-LD, JSON Schema und `w3id.org/szenariobaukasten/`-Content-Negotiation.

---

## Oberfläche

Links steht eine Seitenleiste mit drei Gruppen: Planen, Methodenkatalog, Verstehen. Sie ist 248 px breit ab 1100 px Fensterbreite;
darunter gibt es eine Kopfzeile mit Menüknopf und eine Schublade. Im Baukasten startet sie unter 1440 px als Schiene von
64 px; ob sie auf- oder zugeklappt ist, merkt sich der Browser unter `fmt_leiste` (`localStorage`). Die Schiene zeigt je
Gruppe ein Symbol (Planen, Katalog, Verstehen) und Knöpfe für KI-Einstellungen und Farbschema. Die Zahlen in der Leiste
kommen aus dem geladenen Bündel. Der Prüfstand zählt die kuratierten Methoden (derzeit 22 von 383).

- **Merkliste:** „Merken“ an Methodenkarten, Tabellenzeilen und auf der Methodenseite; gespeichert in `localStorage` unter
  `fmt_merkliste`. Aus der Leiste am unteren Rand geht es zum Vergleich zweier gemerkter Methoden.
- **Entwurf des Baukastens:** liegt in `sessionStorage` (je Tab, bis der Tab schließt) unter
  `fmt_active_planner_draft_v1`, mit Material und KI-Ergebnissen. Ist er zu groß, fehlen nach der Rückkehr die
  KI-Ergebnisse, und ein Hinweis sagt das.
- **Suche je Art:** Ablaufmuster, Ansätze, Teilgruppen, Facetten, Belege und Regeln haben ein Feld „Suchen“ mit Trefferzahl „n von m“;
  die Methoden behalten ihre Suche mit Filtern.
- **Prüfstand je Eintrag:** Die Methodenseite hat eine Karte „Prüfstand dieses Eintrags“ (Redaktionsstatus, Aussagen mit
  Prüfstand und Herkunft, Evidenz, Quellen, Verwendung). Die Aussagen kommen aus `GET /api/profiles/:kennung?herkunft=1`;
  schlägt der Abruf fehl, bleiben die übrigen Zeilen stehen. Keine Stufe ist eine unabhängige fachliche Prüfung.
- **Systematik mit vier Schaubildern:** Gesamtbild, neun W-Felder, Anatomie einer Aussage, Evidenzgrade; jedes führt in
  die passende Katalog-Art. Die Facetten tragen den Filter `?wfeld=` (etwa `/katalog/facetten?wfeld=…`).
- **Filter:** Ablaufmuster nach Stand, Ansätze nach Art; Quellen & Belege nach Grad, Bezug und Quelltyp.
- **Entwurf:** enthält auch die Entscheidungen aus Schritt 3 (`subgroupMethods`).
- **Stylesheets:** `leiste.css`, `kacheln.css`, `merkliste.css` und `belege.css` sind neu; `baukasten.css`, `global.css`,
  `ablaufmuster.css`, `katalog.css` und `suchkern-anzeige.css` wurden angepasst.

| Adresse | Inhalt |
|---|---|
| `/` | Szenariobaukasten in fünf Schritten mit Schrittleiste und Weiter-Leiste; der Stand bleibt als Entwurf erhalten, „Neu beginnen“ steht im Menü „Mehr“. Früher `/planer` (leitet weiter) |
| `/?<Katalogfilter>` | alte Katalog-Links; leiten nach `/katalog/methoden?…` weiter |
| `/katalog` | Kachelübersicht aller Arten mit Zahl und Beispielen |
| `/katalog/methoden` | alle Methoden mit Filtern nach W-Feldern |
| `/katalog/grossformen` | Großformen (Gerüste), eine Teilmenge der Methoden (`klasse.geruest`) |
| `/katalog/belege` | Quellen & Belege: Evidenzaussagen (Grad A/B/C) und Quellen, mit Suche und Filtern; die Grade sind die heutige Einstufung, die vier vorgeschlagenen Vertrauensstufen stehen nicht in den Daten |
| `/katalog/hilfen` | Hilfen, die eine Methode begleiten |
| `/katalog/ablaufmuster` (`/:id`) | Phasenfolgen, nach denen der Baukasten plant; früher `/ablaufmuster` (leitet weiter) |
| `/katalog/ansaetze` (`/:id`) | didaktische Ansätze, Prinzipien und Rahmen |
| `/katalog/differenzierung` | Differenzierung: Tausch und Hilfe je Teilgruppe; früher `/katalog/teilgruppen`, `/differenzierung` und `/matrix` (leiten weiter) |
| `/katalog/facetten` | Methodenfacetten nach W-Feldern (Filter `?wfeld=`); früher `/katalog/merkmale` (leitet weiter) |
| `/katalog/regeln` | Planungsregeln und Ablaufprüfungen, nach denen der Baukasten Methoden zuordnet und Abläufe prüft |
| `/methoden/:kennung` | Methodenseite |
| `/vergleich?a=&b=` | Vergleich zweier Methoden, aus der Merkliste erreichbar |
| `/systematik`, `/api-mcp` | Systematik der Daten; Schnittstellen |

---

## Installation & Nutzung mit Docker

### 1. Hostinger Docker Manager (VPS · „Compose from URL“)

Die `docker-compose.yml` im Hauptordner ist direkt für Hostingers Docker Manager (hinter Hostingers Traefik) vorbereitet – ohne Pflichtvariablen, ohne `external: true`-Netz und ohne Port-Konflikte auf 80/443:

1. Im Hostinger Docker Manager → **Compose** → **Compose from URL** einfügen:
   ```text
   https://github.com/janschachtschabel/Facettierte-Methodentaxonomie
   ```
2. Anwendungsnamen übernehmen und **bereitstellen**. Der erste Deploy startet sofort ohne Variablen mit dem vorgebauten öffentlichen Multi-Arch-Image `ghcr.io/janschachtschabel/facettierte-methodentaxonomie:latest` (GHCR, `linux/amd64` + `linux/arm64`) und ist direkt über Port **`8120`** (`http://<VPS-IP>:8120`, konfigurierbar über `HOST_PORT`) erreichbar.
3. Für HTTPS mit eigener Domain: Projekt **Bearbeiten** → in `.env` den **reinen Hostnamen ohne `https://`** eintragen und erneut bereitstellen:
   ```env
   DOMAIN=methoden.deine-domain.de
   # Optional: direkten HTTP-Port nach HTTPS-Setup auf localhost beschränken:
   # HOST_BIND=127.0.0.1
   ```
   *(Ohne eigene Domain funktioniert auch der VPS-Hostname `srvNNNNNN.hstgr.cloud`.)* Hostingers Traefik holt das Let's-Encrypt-Zertifikat automatisch.

### 2. Einzelner Container direkt starten (`docker run`, ohne Compose)

```bash
docker run -d \
  --name fmt-methodendatenbank \
  -p 8080:8080 \
  --restart unless-stopped \
  ghcr.io/janschachtschabel/facettierte-methodentaxonomie:latest
```

Danach direkt erreichbar unter `http://localhost:8080/`.

### 3. Lokal aus dem Quellcode mit Docker bauen (`docker-compose.build.yml`)

```bash
# Zero-LLM-Modus (sofort startbereit auf http://localhost:8080):
docker compose -f docker-compose.build.yml up --build

# Optional mit angepasster .env:
cp .env.example .env
# z. B. LLM_API_KEY oder PORT anpassen
docker compose -f docker-compose.build.yml up --build -d
```

### 4. Optional: Älteres Model2Vec-Embedding im Docker-Container aktivieren

Das Textmodell (Abschnitt 5) ist der empfohlene Weg und hat Vorrang. Ist es aus, nutzt der Container den 0-MB-Hybridklassifikator (`hybrid-bm25-trigram`). Um stattdessen das deutsche Bildungs-Embedding `JanSchachtschabel/m2v-qwen3-4b-256-edu` (~255 MB, einmalig ins Volume `fmt-models`) zu aktivieren:

```bash
docker compose exec fmt node scripts/download-m2v.mjs
docker compose restart fmt
```

Nach dem Neustart meldet `GET /api/meta` automatisch `"embeddingsEngine": "hybrid-model2vec"`.

### 5. Optional: Kontextuelles Textmodell (ONNX) aktivieren

[`Mozilla/moz-embeddings-de-en`](https://huggingface.co/Mozilla/moz-embeddings-de-en) (MIT, Deutsch und Englisch) findet passende Methoden und einzelne Anfragefelder aus dem Satzzusammenhang, für REST-Plan und Baukasten (`POST /api/text-signals`). Es läuft über ONNX Runtime im Server und hat Vorrang vor Model2Vec. Variante über `FMT_EMBEDDING_DTYPE`: `q8` (Standard, 32 MB) oder `fp32` (123 MB). Mit `FMT_EMBEDDING_MODEL=arctic-embed-m-v2` läuft stattdessen [`Snowflake/snowflake-arctic-embed-m-v2.0`](https://huggingface.co/Snowflake/snowflake-arctic-embed-m-v2.0) (Apache-2.0, `q8` ca. 0,3 GB, `fp32` ca. 1,2 GB), mit `e5-small` das frühere `multilingual-e5-small`; Vergleich in `docs/qualitaet/2026-12-23-textmodelle.md`; jedes Modell hat eigene, gemessene Schwellen.

Im Docker-Container lädt der Server das Modell beim ersten Start im Hintergrund ins Volume `fmt-models` (`FMT_EMBEDDING_DOWNLOAD=1`, Standard im Image) und antwortet währenddessen mit Regeln und BM25. Ohne Netz oder mit `FMT_EMBEDDING_DOWNLOAD=0` bleibt es aus; `FMT_EMBEDDING_MODEL=none` schaltet es ganz ab. Beim ersten Start berechnet der Server zusätzlich einige Minuten lang die Vektoren aller Methoden und Vokabelwerte und legt sie im Volume ab. Von Hand geht es so:

```bash
docker compose exec fmt node scripts/download-textmodell.mjs
docker compose restart fmt
```

Sobald das Modell bereit ist, meldet `GET /api/meta` `"embeddingsEngine": "textmodell"` und unter `embeddingsModel` den Namen. Lokal berechnet `npm run build:embedding` die Vektoren für Zielarten, Methoden und alle Vokabelwerte vor (`dist-data/textmodell-vektoren.<modell>.<variante>.json`); ohne Datei rechnet der Server sie beim Start selbst.

### 6. Optional: Stundenleser für die Kettenwahl ohne LLM

Ein feinabgestimmtes [`GeistBERT/GeistBERT_base`](https://huggingface.co/GeistBERT/GeistBERT_base) (MIT) liest aus dem Freitext 85 Merkmale. Ab drei der sieben Stundenmerkmale (Ausgangspunkt, Arbeitsgegenstand, Hauptarbeitsform, Stundenprodukt, Stundenfunktion, Sozialform, Vorlauf) wählt die Engine den Ablauf über die Wertetabelle (`data/kettenwerte.json`). Sie gewichtet alle gelesenen Merkmale, dazu das Anfragefeld `merkmale`, mit 538 Werten (gelernt an 27.826 Abläufen, 1.628 WLO-Stunden und 682 Gold-Fällen). Gegenüber der früheren Tabelle mit neun Merkmalen trifft sie an 400 echten Prüfstunden mit Haiku und GeistBERT 5,0 Punkte öfter (92,5 %), ohne Sprachmodell 2,8 Punkte (89,5 %), an 6.863 zurückgehaltenen Abläufen 4,7 Punkte (92,0 %); sind nur die neun Kernmerkmale bekannt, wählt sie nicht schlechter (`evaluation/kettenwahl-alle/LIESMICH.md`, `evaluation/elementwahl/ALLE-MERKMALE.md`). Jeder gelesene Wert zählt dort mit seiner Wahrscheinlichkeit, unsicher Gelesenes also weniger. Welchen Ablauf der Leser direkt aus dem Text schätzt, dient nur der Kontrolle, damit die Wahl erklärbar bleibt. Der Leser füllt nur Felder, die weder Anfrage noch LLM setzen, und nur ab einer Wahrscheinlichkeit von 0,5. Das gilt gleich für Baukasten, `POST /api/plan`, `POST /api/match`, `POST /api/assistant/translate` und das MCP-Werkzeug `plan_scenario`. Ist die Kette vorgegeben, liest er nicht. Alle gelesenen Merkmale mit ihrer Wahrscheinlichkeit nennen `POST /api/classify` und das MCP-Werkzeug `resolve_terms` unter `merkmaleAusModell`.

Dieselben Merkmale ordnen auch die Methoden der Einstiegs-, Schluss- und Hauptschritte (`data/methodenwerte.json`) und bestimmen die drei Großformen, die der Plan unter `grossformen` vorschlägt. Dazu zählt, wie gut die Merkmale einer Methode (`data/elementmerkmale.json`) zur Stunde passen, mit gemeinsamen Gewichten je Merkmal (`data/elementgewichte.json`; Einzelmethoden unter den ersten fünf +6,7 Punkte); passende Merkmale stehen als Grund „passt zum Merkmal …“ beim Vorschlag. `FMT_METHODENWERTE=aus` schaltet beides ab. Messung: `docs/qualitaet/2026-12-25-methodenwahl-aus-merkmalen.md`.

Aus allen Merkmalen leitet eine dritte Tabelle (`data/ansatzwerte.json`, dazu die Merkmale der Ansätze in `data/elementgewichte.json`) bis zu zwei didaktische Ansätze des Katalogs ab, die der Plan mit Gründen unter `ansatzVorschlaege` nennt. Sie kommen, wenn mindestens sieben der neun Merkmale bekannt oder gelesen sind, und ändern weder Ablauf noch Methoden; `FMT_ANSATZWERTE=aus` schaltet sie ab. Einer der beiden Vorschläge passt mit GeistBERT in 86,5 % der Fälle, gemessen an der Lesung durch Opus 5.6, nicht an menschlichen Urteilen. Nennt ein Sprachmodell den Ansatz selbst aus dem Text (Feld `ansatzfamilie`, höchstens zwei), zählt das neben den Merkmalen zur Hälfte, und der Vorschlag trägt `genannt: true`; einer von zweien passt dann in 92,5 % (Haiku) bis 94,5 % (Sonnet). Alle Werte mit Erklärung liefert das Merkmalsblatt (`GET /api/stundenmerkmale`, MCP `describe_vocabulary` mit `feld: "stundenmerkmale"`), die übrigen Merkmale `describe_vocabulary` mit `feld: "elementmerkmale"`. Messung: `evaluation/ansaetze/ERGEBNIS.md`, mit allen Merkmalen `evaluation/elementwahl/ALLE-MERKMALE.md`.

Ein Sprachmodell kann außerdem den Ablauf selbst einschätzen (Feld `kettennennung`, höchstens zwei Ketten). Die Einschätzung entscheidet nicht, damit die Wahl erklärbar bleibt: Weicht sie von der Wahl aus den Merkmalen ab, steht sie in `weitereKetten` vorn und trägt `genannt: true`; der Baukasten bietet sie als zweiten Ablauf an. An 400 echten Unterrichtsstunden traf einer der beiden Abläufe so in 95,5 % (Haiku) bis 98,0 % (Sonnet) der Fälle, gemessen mit einem eigenen Auftrag für die Kette und an der Lesung durch Opus 5.6; die zwei besten Abläufe der Tabelle erreichen 95 %. Messung: `evaluation/kettenfix/parameterlisten/DIREKTE-KETTE.md`.

Gemessen ohne LLM: passende Kette auf echten Unterrichtsplänen 67 → 79 %, auf allen auswertbaren Testfällen (704 von 710) 56 → 76 %, Mittel aus drei Trainingsläufen (`evaluation/kettenfix/setfit/PROTOKOLL.md`).

Seit dem 28.12.2026 nutzt die App Fassung 4 (Revision `b85ef6db`): Sie liest 85 statt 20 Merkmale, darunter 59 neue aus dem Text und sechs zur Binnendifferenzierung; 43 davon sind ohne Sprachmodell verlässlich (`evaluation/merkmale-texte/ERGEBNIS-DEV-85.md`). Gelernt hat sie länger (9 Epochen) und mit doppeltem Gewicht für die 20 bisherigen Merkmale, weil die neuen Köpfe sie in Fassung 2 verdrängt hatten. Am Testsatz liest sie die 20 bisherigen im Mittel wie Fassung 1 (+0,35 Punkte, drei Trainingsläufe, nicht gesichert), Bildungsstufe besser (+7,0), Fachbereich schwächer (−4,9, sie setzt öfter „übergreifend“); die App nimmt beide ohnehin aus Formular und festen Mustern. Die Kettenwahl bleibt ohne gesicherten Unterschied (−0,8 Punkte). Eine Lesung dauert rund 80 ms (4 Threads). Zahlen je Merkmal stehen in der [Modellkarte](https://huggingface.co/JanSchachtschabel/fmt-stundenleser-geistbert-base); frühere Fassungen bleiben unter ihren Revisionen abrufbar (Fassung 1 `9b33c853`, 2 `948c6f6a`, 3 `b71a105d`).

Das Modell (`model.fp16.onnx`, `tokenizer.json`, `koepfe.json`, erzeugt von `scripts/kettenfix/onnx_export.py`) liegt in `models/stundenleser` (`FMT_STUNDENLESER_DIR`, `none` schaltet ab). Mit `FMT_STUNDENLESER_REPO=<hf-repository>` lädt der Server ein fehlendes Modell beim Start im Hintergrund herunter (private Repositories mit `FMT_STUNDENLESER_TOKEN`). Im Docker-Image ist das öffentliche Modell [`JanSchachtschabel/fmt-stundenleser-geistbert-base`](https://huggingface.co/JanSchachtschabel/fmt-stundenleser-geistbert-base) als fp16 (251 MB) voreingestellt, `FMT_STUNDENLESER_REPO=` (leer) schaltet den Download ab. `GET /api/meta` meldet es unter `stundenleser`.

**Update einer vorhandenen Docker-Installation:** Nach `docker compose pull` und `docker compose up -d` lädt der Server das neue Modell beim Start selbst, denn jedes Modell hat im Volume einen eigenen Ordner. Stehen in der `.env` noch eigene Werte für `FMT_STUNDENLESER_REPO`, `_REVISION` oder `_DTYPE`, gehen sie vor und sollten gelöscht werden. Frühere Modelle bleiben im Volume liegen: Fassung 1 von GeistBERT im Ordner `models/stundenleser/fmt-stundenleser-geistbert-base-9b33c853`, das noch ältere gbert-large (1,3 GB) direkt in `models/stundenleser`. Beide lassen sich entfernen, gbert-large so:

```bash
docker compose exec fmt sh -c 'cd /app/models/stundenleser && rm -f model.onnx tokenizer.json koepfe.json'
```

### Phasentexte ohne LLM (kleines Modell)

Im letzten Schritt des Baukastens schreibt ein kleines Modell den Ablauf jeder Phase zum Thema, zu den Zielen und zum Material, ohne Sprachmodell und ohne Kosten je Aufruf: [`JanSchachtschabel/fmt-phasentext-mt5-small-de`](https://huggingface.co/JanSchachtschabel/fmt-phasentext-mt5-small-de), ein auf deutsche Phasentexte trainiertes, gekürztes mT5-small (Modellkarte mit allen Messungen dort). Der Server rechnet es als ONNX fp32 mit eigener Schleife: gleiche Texte wie PyTorch, rund 1,7 s je Phase auf 4 Threads, etwa 0,5 GB Arbeitsspeicher. Die Spalten Lehrkraft und Lernende bleiben aus der Sofort-Ausarbeitung. Die Texte sind schlichter als die eines LLM und erfinden in rund 9 % der Phasen Fachinhalt, deshalb prüft die Lehrkraft sie.

In der App ist es der Hauptknopf „Phasentexte ohne KI schreiben“ mit Wartebalken und Restzeit; die KI bleibt ein zusätzlicher Knopf. Über die API: `POST /api/assistant/phasentexte` (Fortschritt als NDJSON) oder `POST /api/assistant/elaborate` mit `mode: "modell"`, im MCP `elaborate_plan` mit `phasentextModell: true`. Ohne Modell antworten die beiden Routen mit 503. Alle Anfragen teilen sich eine Warteschlange, damit ein kleiner Server nie zwei Texte zugleich rechnet. `GET /api/meta` meldet es unter `phasentextModell` (`bereit`, `msJePhase`).

Docker lädt es beim ersten Start ins Volume (`FMT_PHASENTEXT_REPO`, leer schaltet den Download ab; `FMT_PHASENTEXT_DIR=none` schaltet es ganz ab).

---

## Installation & Nutzung ohne Docker (Node.js)

**Voraussetzungen:** **Node.js 22+** (LTS) und `npm` (kein Python, kein Docker, keine Datenbank erforderlich).

### Produktivbetrieb lokal / auf eigenem Linux- oder Windows-Server

```bash
git clone https://github.com/janschachtschabel/Facettierte-Methodentaxonomie.git
cd Facettierte-Methodentaxonomie

npm ci
npm run build      # baut @fmt/core, dist-data/ (424 Einträge: 419 Methoden und 5 Hilfen, 93 SKOS-Vokabulare), @fmt/web und @fmt/server
npm test           # führt alle automatisierten Tests aus (Stand 2026-12-10: Kern 1831, Server 529, Web 749)

# Optional: lokale Konfiguration anlegen (wird beim Start automatisch aus ./.env geladen)
cp .env.example .env

# Optional: Textmodell herunterladen (ca. 32 MB, sonst 0-MB BM25+Trigram)
npm run download:embedding

# Produktionsserver starten (Standard: http://0.0.0.0:8080)
npm start
```

### Entwicklungsmodus (Hot-Reload)

```bash
npm run build:data # einmalig Katalog-Artefakte (dist-data/) erzeugen
npm run dev:server # Terminal 1: Fastify API + MCP mit Auto-Reload (Port 8080)
npm run dev:web    # Terminal 2: Vite Dev-Server (Proxy zu 8080)
```

### Wichtige URLs nach dem Start

| URL | Zweck |
|---|---|
| `http://localhost:8080/` | Web-App (Methodenkatalog, Szenariobaukasten, Vergleich, Systematik) |
| `http://localhost:8080/mcp` | Remote-MCP-Server (Streamable HTTP, 9 Werkzeuge ohne LLM) |
| `http://localhost:8080/api/search` | Suche nach Lernhandlung mit Zusageklassen (`POST`, Suchvertrag; Liste aller Endpunkte unten) |
| `http://localhost:8080/api/vocabularies` | Vokabular der Anfragen: Anfragefelder, Facetten und ihre Werte |
| `http://localhost:8080/api/meta` | Status, Version, Hash, Methodenanzahl, Klassifikations-Engine & LLM-Status |
| `http://localhost:8080/api/plan` | Ein-Schritt-Zero-LLM-Vorfilterung inkl. `llmBriefing` (`POST`); `umfang: "kompakt"` lässt die langen Blöcke weg, ungültige Angaben ergeben HTTP 400 |
| `http://localhost:8080/api/oer/wlo-search` | Live-Suche auf WirLernenOnline (`POST`); Treffer im Kachel-Format (siehe unten) |
| `http://localhost:8080/api/openapi` | OpenAPI-Beschreibung aller Pfade unter `/api`, mit Kachel-Schema `WloKachel` und Parameter `wlo` von `/plan` |
| `http://localhost:8080/api/classify` | Hybride Freitext-Klassifikation auf 6 Skalen & Matrix-Merkmale (`POST`) |
| `http://localhost:8080/api/terms` | Begriffsauflösung (`POST { begriffe: ["Sekundarstufe I", { begriff, feld }] }`): Wörter → Codes der Anfragefelder über Code, Bezeichnung, alternative Bezeichnung, Konzept-URI und die Textregeln (FMT 4.1) |
| `http://localhost:8080/bausteine/katalog.jsonld` | Linked-Data-Gesamtkatalog (JSON-LD, CC BY 4.0) |
| `http://localhost:8080/healthz` | Healthcheck (`200 OK`) |

---

## Alle relevanten Umgebungsvariablen (`.env`)

Die Anwendung lädt lokal automatisch eine `.env`-Datei im Projekt-Hauptordner (`process.loadEnvFile`) sowie reguläre Prozess-/Container-Umgebungsvariablen. Alle Variablen sind **optional** – ohne jede Konfiguration läuft die App im schnellen Zero-LLM-Modus.

### Server, Netzwerk & Reverse Proxy

| Variable | Standardwert | Beschreibung |
|---|---|---|
| `PORT` | `8080` | HTTP-Port des Fastify-Servers (im Docker-Container fest `8080`). |
| `HOST` | `0.0.0.0` | Bind-Adresse des Servers (`127.0.0.1` für rein lokalen Zugriff). |
| `TRUST_PROXY` | `0` lokal / `1` in `docker-compose.yml` | Anzahl vertrauenswürdiger Reverse-Proxy-Hops (`0`/`false`, `1`, `2`, `true`). Hinter Hostingers Traefik auf `1` lassen, damit Rate-Limits die echte Client-IP verwenden. |
| `CORS_ORIGIN` | `*` | Erlaubte Origins für Browser-/MCP-Zugriffe (`*` oder kommagetrennte Liste, z. B. `https://app.example.de,https://edu.example.de`). |
| `DOMAIN` | *(leer)* | **Reiner DNS-Hostname** ohne `https://`, Pfad oder Port (z. B. `methoden.deine-domain.de`). Leer beim Erst-Deploy erlaubt; ungültige Angaben mit `https://` brechen den Start gezielt mit Fehlermeldung ab. |

### Docker / Hostinger / Traefik (`docker-compose.yml`)

| Variable | Standardwert | Beschreibung |
|---|---|---|
| `FMT_IMAGE` | `ghcr.io/janschachtschabel/facettierte-methodentaxonomie:latest` | Zu verwendendes Container-Image (GHCR Standard; optional eigenes Docker-Hub-Image). |
| `TRAEFIK_NETWORK` | `fmt-methodendatenbank-web` | Name des Docker-Standardnetzes (wird automatisch angelegt/mitbenutzt, kein `external: true`). |
| `TRAEFIK_ENTRYPOINT` | `websecure` | Name des HTTPS-Entrypoints im Hostinger-Traefik. |
| `TRAEFIK_CERTRESOLVER` | `letsencrypt` | Name des ACME-/TLS-Certresolvers im Hostinger-Traefik. |

### Optionale Server-LLM-Anbindung (OpenAI-kompatibel)

| Variable | Standardwert | Beschreibung |
|---|---|---|
| `LLM_API_KEY` | *(leer)* | **Strikt opt-in.** Leer = Zero-LLM-Modus. Setzen aktiviert das Server-LLM. Wert `none` oder `off` erzwingt dauerhaft den Zero-LLM-Modus. |
| `LLM_BASE_URL` | `https://api.openai.com/v1` | Basis-URL eines OpenAI-kompatiblen Endpunkts (z. B. OpenAI, Mistral, Gemini, OpenRouter, GWDG Academic Cloud, lokales Ollama/vLLM). |
| `LLM_MODEL` | `gpt-6-luna` | Modellname beim Server-LLM. OpenAI-Reasoning-Modelle (`gpt-5*`, `gpt-6*`, `o1`/`o3`/`o4`) nutzen automatisch `max_completion_tokens` und `reasoning_effort`. |
| `LLM_USE_OPENAI_ENV` | `false` | Nur auf `true` setzen, wenn explizit ein bereits im Betriebssystem gesetzter `OPENAI_API_KEY` übernommen werden soll. |
| `OPENAI_API_KEY` | *(leer)* | Wird **nur** verwendet, wenn `LLM_USE_OPENAI_ENV=true`, `LLM_API_KEY` leer und `LLM_BASE_URL` auf `*.openai.com` zeigt. |
| `LLM_REASONING_EFFORT` | `none` | Reasoning-Stufe für OpenAI-Reasoning-Modelle (`none`, `minimal`, `low`, `medium`, `high`; was erlaubt ist, hängt vom Modell ab). `none` ist laut Messung vom 10.12.2026 8–20 % schneller als `low` (docs/qualitaet/2026-12-10-ki-reasoning-messung.md). |
| `LLM_ALLOW_BYOK` | `true` | Erlaubt Nutzern den Server-Proxy für freigegebene Provider (`openai`, `gemini`, `mistral`, `openrouter`, `groq`, `academiccloud`, `deepseek`, `together`). Eigene/lokale URLs (Ollama, LM Studio, LiteLLM) verbinden sich sicherheitshalber direkt aus dem Browser (SSRF-Schutz). |
| `LLM_RATE_LIMIT_PER_MIN` | `20` | Maximale KI-Anfragen pro Minute und Client-IP auf `/api/assistant/*`. Anfragen mit `mode: "schnell"` zählen getrennt und nach `API_RATE_LIMIT_PER_MIN`. |
| `API_RATE_LIMIT_PER_MIN` | `300` | Maximale Anfragen pro Minute und Client-IP auf die Rechen-Endpunkte ohne LLM (match, plan, adapt, classify, validate …). |
| `FMT_IMPRESSUM_EMAIL`, `FMT_IMPRESSUM_TELEFON`, `FMT_IMPRESSUM_ANSCHRIFT` | Angaben des Betreibers | Ersetzen E-Mail, Telefon und Anschrift im Impressum (Anschrift: Zeilen mit senkrechtem Strich getrennt). Die Web-App lädt sie zerlegt über `GET /api/contact/address`, sie stehen nie im Quelltext der Seite. |
| `LLM_TIMEOUT_MS` | `90000` | Upstream-Timeout in Millisekunden für Server-LLM-Aufrufe. |
| `LLM_CACHE_MAX` | `500` | Maximale Anzahl Einträge im In-Memory-LRU-Cache für Server-LLM-Antworten (BYOK-Anfragen werden nie geteilt gecacht). |
| `LLM_CACHE_TTL_MS` | `3600000` | Gültigkeitsdauer (TTL) des LLM-Caches in Millisekunden (`3600000` = 1 Stunde). |

### Klassifikation & Datenpfade

| Variable | Standardwert | Beschreibung |
|---|---|---|
| `FMT_EMBEDDING_MODEL` | `moz-de-en` | Textmodell: `moz-de-en`, `arctic-embed-m-v2`, `e5-small` oder `none` (aus). |
| `FMT_EMBEDDING_MODEL_DIR` | `./models/<ordner des Modells>` | Anderer Ordner für die Modelldateien (`npm run download:embedding`). |
| `FMT_EMBEDDING_DTYPE` | je Modell | Variante des Textmodells: `q8` (Standard bei `moz-de-en` und `arctic-embed-m-v2`) oder `fp32` (Standard bei `e5-small`). |
| `FMT_EMBEDDING_DOWNLOAD` | lokal aus, Docker `1` | Lädt ein fehlendes Textmodell beim Start im Hintergrund von Hugging Face. |
| `FMT_EMBEDDING_THREADS` | alle Kerne | Höchstzahl der CPU-Threads für das Textmodell. |
| `FMT_STUNDENLESER_DIR` | `./models/stundenleser`, mit `FMT_STUNDENLESER_REPO` darin ein Unterordner je Repository und Fassung | Ordner des Stundenlesers (ONNX). Mit `none` abschaltbar; ohne Modell aus. |
| `FMT_STUNDENLESER_REPO` | lokal leer, Docker `JanSchachtschabel/fmt-stundenleser-geistbert-base` | Hugging-Face-Repository, aus dem ein fehlender Stundenleser beim Start geladen wird (`FMT_STUNDENLESER_TOKEN` für private). |
| `FMT_STUNDENLESER_DTYPE` | lokal `fp32`, Docker `fp16` | `fp32`, `fp16` (halb so groß, liest gleich) oder `int8` (am kleinsten, liest aber spürbar schlechter). |
| `FMT_STUNDENLESER_SCHWELLE` | `0.5` | Mindestwahrscheinlichkeit, ab der ein gelesener Wert ein Feld füllt. |
| `FMT_STUNDENLESER_THREADS` | Laufzeit-Standard | CPU-Threads je Lesung. |
| `FMT_PHASENTEXT_REPO` | lokal leer, Docker `JanSchachtschabel/fmt-phasentext-mt5-small-de` | Hugging-Face-Repository, aus dem ein fehlendes Phasentext-Modell beim Start geladen wird (`FMT_PHASENTEXT_TOKEN` für private). |
| `FMT_PHASENTEXT_REVISION` | lokal `main`, Docker `56f4626d` | Fassung des Phasentext-Modells; jede Fassung hat einen eigenen Ordner. |
| `FMT_PHASENTEXT_DIR` | `./models/phasentext/<repo>-<fassung>` | Ordner des Phasentext-Modells (ONNX). Mit `none` abschaltbar; ohne Modell aus. |
| `FMT_PHASENTEXT_THREADS` | Laufzeit-Standard | CPU-Threads je Phase. |
| `FMT_M2V_MODEL_DIR` | `./models/m2v-qwen3-4b-256-edu` (Docker: `/app/models/m2v-qwen3-4b-256-edu`) | Verzeichnis für das optionale statische Model2Vec-Modell (`npm run download:m2v`). Mit `none` explizit abschaltbar (Fallback: `hybrid-bm25-trigram`). |
| `FMT_DATA_DIR` | `<repo>/dist-data` | Abweichender Pfad zu den gebauten Katalog-Artefakten (gilt für Server und `mcp:stdio`). |
| `FMT_WEB_DIR` | `<repo>/apps/web/dist` | Abweichender Pfad zum gebauten Frontend-Bundle. |

---

## REST-API (`/api`)

Alle Endpunkte stehen ohne Versionsnummer unter `/api`; `GET /api/openapi` beschreibt sie. Frühere Pfade unter `/api/v1` antworten weiter, mit `Deprecation: true` und `Link` auf den neuen Pfad; die Pfade unter `/api/v3` sind beendet und antworten mit `410 Gone`, `Link` auf den Ersatz und `{ fehler, ersatz }` (Tabelle: [docs/api/weiterleitungen.md](docs/api/weiterleitungen.md)).

| Endpunkt | Zweck |
|---|---|
| `GET /api/stundenmerkmale` | Merkmalsblatt für Sprachmodelle: die neun Kernmerkmale der Ablaufwahl (alle übrigen gehen ebenfalls gewichtet ein), der didaktische Ansatz (`ansatzfamilie`) und die direkte Kettennennung (`kettennennung`) mit allen Werten, Erklärungen und Leseregeln |
| `GET /api/elementmerkmale`, `GET /api/elementmerkmale/:element` | Merkmale der Methoden, Großmethoden, Ansätze, Abläufe, Hilfen und Teilgruppen (Kern, möglich, eher nicht), von Sprachmodellen bestimmt; die der Methoden und Großformen ordnen auch die Wahl (Anfragefeld `merkmale`, `data/elementgewichte.json`) |
| `GET /api/vocabularies` | Übersicht: Anfragefelder und Facetten mit Vokabular-ID und Anzahl der Werte |
| `GET /api/vocabularies/:id` | Werte eines Vokabulars (`id`: Anfragefeld, Facetten-ID oder Vokabular-ID) mit Bezeichnung, Definition, `altLabels`, Verweisen; `suche`, `seite`, `proSeite` |
| `POST /api/terms` | Begriffe → Codes der Anfragefelder (`{ begriffe: ["Sekundarstufe I", { begriff, feld }] }`) |
| `GET /api/facets` | Facettenregister (Methoden- und Szenariofacetten) und Anfragevertrag |
| `GET /api/profiles/:kennung` | Methodenprofil mit Aussagen je Facette, Herkunft und Prüfstand |
| `POST /api/search` | Suche nach Lernhandlung mit Zusageklassen (`liste` oder `rueckfrage`). Query: `modus=streng\|kuratiert` (Standard `streng`, solange keine Aussage geprüft ist; ein anderer Wert ist ein Eingabefehler mit `kategorie: "modus"`), `limit=1…1000` (kürzt nur `liste`, dann mit `liste_gesamt`) |
| `GET /api/search/examples` | Die sieben Beispielanfragen mit Referenzantwort |
| `POST /api/checks/differentiation` | Anpassungen für Teilgruppen prüfen: Körper `anfrage`, `variante`, `anpassungen`, optional `verfuegbar`; andere Felder sind Eingabefehler |
| `POST /api/checks/plan` | Kompositionsplan prüfen (K1–K16): `{plan, bausteine?}`; ohne `bausteine` gilt die Methodendatenbank. Keine Planzusage |
| `POST /api/checks/order` | Planungsauftrag prüfen (K17–K19): `{auftrag, bausteine?}` |
| `GET /api/typisierung` | Typisierung der Planungsinstrumente (Art, Einsatzzwecke, Handlungsebene, Ansatz); Filter `klasse`, `zweck`, `ebene`; Vorschlag einer KI, ändert die Rangfolge der Suche nicht |
| `GET /api/bundle` | Bündel der Web-App mit `ETag`; mit `?v=<sha256>` unveränderlich zwischenspeicherbar (`immutable`) |
| `GET /api/bundle/version` | `version`, `versionHash` und `katalog` (Pfad mit `?v=`); die Web-App lädt das Bündel darüber |
| `GET /api/meta` | Status, Version, Hash, Zählungen, Klassifikations-Engine und LLM-Status |
| `GET /api/catalog` | Katalogbündel der Ablaufplanung (`ETag`, `304`) |
| `GET /api/methods`, `GET /api/methods/:kennung` | Facettierte Suche (`limit`, `offset`) und einzelne Methode |
| `GET /api/fields`, `GET /api/schema` | Anfragefelder mit Werten, JSON-Schema der Anfrage |
| `POST /api/plan` | Zero-LLM-Plan inkl. `llmBriefing`; `umfang: "kompakt"` lässt die langen Blöcke weg |
| `GET\|POST /api/match` | Zuordnung in fünf Stufen (Alias `POST /zuordnung`) |
| `POST /api/validate`, `POST /api/replacements` | Prüfung gegen R-00..R-12, Ersatzkandidaten |
| `POST /api/classify`, `POST /api/text-signals` | Freitext-Klassifikation, Textsignale für den Baukasten |
| `POST /api/adapt`, `GET /api/differentiation/meta`, `POST /api/differentiation/score` | Binnendifferenzierung |
| `POST /api/assistant/{translate,briefing,elaborate,differentiate,material}` | Prompt-Pakete, Ausarbeitung, Differenzierung und Material; `mode: "schnell"` antwortet bei den drei letzten sofort ohne LLM |
| `POST /api/oer/wlo-search`, `GET /api/oer/vorschau` | WLO-Suche im Kachel-Format, Vorschaubilder |
| `POST /api/oer/phasenmaterial` | Material für die Phasen eines Plans auswählen (meist eines, höchstens zwei; Phasen ohne Bedarf bleiben leer) |
| `GET /api/contact/address` | Kontaktadresse für Impressum und Datenschutz |
| `GET /api/openapi` | OpenAPI-3.1-Beschreibung aller Pfade unter `/api` |

Die POST-Endpunkte nehmen höchstens 100 kB an (größer: HTTP `413`). Eingabefehler der Suche und der Prüfungen ergeben HTTP `422` mit `{ fehler: "EingabeFehler", meldung, kategorie? }`; nichts wird still korrigiert. Fehler auf dem Server (z. B. fehlerhafte Kurationsdaten) ergeben HTTP `500` mit einer neutralen `meldung`; Einzelheiten stehen nur im Log.

```bash
curl -s -X POST http://localhost:8080/api/search \
  -H "Content-Type: application/json" \
  -d '{"id":"B01","absicht":"zielpassung","angaben":{"handlung":"act.explain","austausch":"exchange","stufe":"sek1-7","anzahl":26,"zeit":15,"raum":["schreibplatz"]}}'
```

Die Abläufe der Ablaufplanung sind ungeprüfte Ablaufvorlagen (siehe unten, Feld `ablaufvorlage`).

---

## WLO-Inhalte (WirLernenOnline) im Kachel-Format

`POST /api/oer/wlo-search` und das MCP-Werkzeug `search_oer` suchen live auf WirLernenOnline (`redaktion.openeduhub.net`). Jeder Treffer trägt das **Kachel-Format** – alles, was eine Kachelanzeige braucht – und daneben die bisherigen Felder (`title`, `description`, `url`, `previewUrl`, `license`, `resourceType` …), die die Web-App liest:

| Feld | Inhalt (Quelle in edu-sharing) |
|---|---|
| `id` | Knoten-ID in WLO |
| `titel` | `cclom:title` |
| `beschreibung` | `cclom:general_description` ohne HTML, höchstens 400 Zeichen; sonst `null` |
| `vorschaubild` | https-Link zum Vorschaubild; `null` ohne Bild oder bei einem bloßen Dateityp-Symbol |
| `schlagworte` | `cclom:general_keyword` (Liste) |
| `inhaltstyp` | Lernressourcentyp im Klartext (`ccm:oeh_lrt_aggregated_DISPLAYNAME`), z. B. „Arbeitsblatt“ |
| `fach` | Fächer im Klartext (`ccm:taxonid_DISPLAYNAME`, Liste) |
| `bildungsstufe` | Bildungsstufen im Klartext (`ccm:educationalcontext_DISPLAYNAME`, Liste) |
| `lizenz` | Kürzel mit Version aus `ccm:commonlicense_key` und `ccm:commonlicense_cc_version`, z. B. „CC BY-SA 4.0“ |
| `wwwurl` | Direkter Link (bevorzugt `ccm:wwwurl`, sonst die Ansicht in WLO) |
| `quelle` | immer `"WirLernenOnline"` |

Fehlt ein Wert in WLO, steht `null` bzw. eine leere Liste; nichts wird ergänzt. Jede Antwort nennt einmal `einordnung`: „Treffer der WLO-Suche zu Thema, Fach und Bildungsstufe; nicht fachlich auf die Methode geprüft.“

**WLO-Inhalte je Phase eines Plans:** `POST /api/plan` und `plan_scenario` nehmen den freiwilligen Parameter `wlo` an (Voreinstellung aus): `true` oder `{ "proPhase": n }`.

- **`true` wählt aus** (dieselbe Auswahl wie der Knopf „Material für alle Phasen vorschlagen“ im Baukasten): Material nur für Phasen, deren Methode welches zum Thema braucht, nur Treffer, die sicher zum Thema gehören (Titel und Schlagworte nennen das ganze Thema, kein anderer Fachbereich, keine weit entfernte Bildungsstufe), in der Regel eines je Phase, bei Methoden mit mehreren Materialien nebeneinander (z. B. Stationenlernen) höchstens zwei, jedes nur einmal im Plan. Leere Phasen nennen `wloGrund`. Das Material ist in `thematischeTabelle` und `llmBriefing` eingearbeitet. Ob es didaktisch zur Methode passt, wird nicht geprüft. Für einen vorhandenen Plan macht das `POST /api/oer/phasenmaterial`, dort mit bis zu drei `alternativen` je Phase, auch unsicheren (`luecke: "unsicher"`, wenn es nur solche gibt).
- **`{ "proPhase": n }` gibt die Trefferliste** (Voreinstellung 1, höchstens 6) für jede Phase, ohne Auswahl und ohne Einarbeitung.

In beiden Fällen trägt jede Zeile von `methodenDetails` das Feld `wloTreffer` im Kachel-Format (nur die Kachel-Felder, auch in der kompakten MCP-Antwort). Gesucht wird mit dem Thema des Plans (nie nur mit dem Methodennamen), dem Fach bzw. Fachbereich und der Bildungsstufe der erkannten Kriterien; Treffer der Materialart, die die Methode braucht, stehen vorn (in der Trefferliste ohne Angabe an der Methode: nach der Funktion der Phase). Der Block `wlo` auf Planebene nennt `quelle`, `einordnung` und `suchangaben` (Suchbegriff, Fach, Fachbereich, Bildungsstufe, `proPhase`, `auswahl`, Inhaltstyp je Phase). Höchstens acht Suchen laufen gleichzeitig, jede mit 9 s Zeitlimit, alle zusammen höchstens 15 s; gleiche Suchanfragen laufen nur einmal, und in der Trefferliste erscheint ein Treffer nur in einer Phase, solange es Alternativen gibt. **Fällt WLO aus** (nicht erreichbar, Fehlerstatus, Zeitüberschreitung), kommt der Plan trotzdem mit HTTP 200, mit `wlo.fehler` statt Treffern; ein unlesbarer Wert (z. B. `{ "proPhase": 7 }`) ergibt HTTP 400 bzw. `isError`. Das ältere `includeWloOer` (eine Liste `wloOerRessourcen` für den ganzen Plan) bleibt erhalten.

```bash
curl -s -X POST http://localhost:8080/api/plan \
  -H "Content-Type: application/json" \
  -d '{"text":"Mathematik Klasse 6, Bruchrechnung, 45 Minuten","umfang":"kompakt","wlo":true}'
```

```json
{
  "methodenDetails": [
    {
      "phase": "Konzept generieren oder darbieten und sichern",
      "kennung": "sos-modell",
      "wloTreffer": [
        {
          "id": "5b1d0c2e-1f4a-4c55-9a51-3e0f6f7c2a10",
          "titel": "Brüche addieren und subtrahieren",
          "beschreibung": "Arbeitsblatt mit Aufgaben zum Addieren und Subtrahieren gleichnamiger und ungleichnamiger Brüche, mit Lösungen.",
          "vorschaubild": "https://redaktion.openeduhub.net/edu-sharing/preview?nodeId=5b1d0c2e-1f4a-4c55-9a51-3e0f6f7c2a10",
          "schlagworte": ["Bruchrechnung", "Addition", "Subtraktion"],
          "inhaltstyp": "Arbeitsblatt",
          "fach": ["Mathematik"],
          "bildungsstufe": ["Sekundarstufe I"],
          "lizenz": "CC BY-SA 4.0",
          "wwwurl": "https://example.org/brueche-addieren",
          "quelle": "WirLernenOnline"
        }
      ]
    }
  ],
  "wlo": {
    "quelle": "WirLernenOnline",
    "einordnung": "Treffer der WLO-Suche zu Thema, Fach und Bildungsstufe; nicht fachlich auf die Methode geprüft.",
    "suchangaben": { "suchbegriff": "Bruchrechnung", "fach": "Mathematik", "fachbereich": "mathe-informatik", "bildungsstufe": "sek1", "proPhase": 2, "phasen": [{ "phase": "Konzept generieren oder darbieten und sichern", "inhaltstyp": "arbeitsblatt" }] }
  }
}
```

Im MCP-Aufruf heißt der Parameter gleich: `plan_scenario { "text": "…", "wlo": true }`.

**Binnendifferenzierung bleibt eigenständig nutzbar** (unabhängig vom Plan und von WLO): MCP `differentiate_plan` (`art` `anpassen`, `matrix`, `pruefen`) und `describe_vocabulary` mit `feld: "differenzierung"`; REST `POST /api/differentiation/score`, `POST /api/adapt`, `GET /api/differentiation/meta` und `POST /api/checks/differentiation`. Sie nehmen den Parameter `wlo` nicht an.

---

## MCP-Server (9 Werkzeuge für KI-Clients)

Neun Werkzeuge (`/mcp` und `stdio`); sie antworten ohne Server-LLM und liefern bei komplexen Aufgaben ein fertiges `llmBriefing` für das Sprachmodell des Clients. Codefelder nehmen Code, Bezeichnung, `altLabel` oder Konzept-URI; was übersetzt wurde, steht in `uebersetzt`.

1. `describe_vocabulary` – Ohne `feld` die Übersicht der Anfragefelder und Facetten; mit `feld` (Anfragefeld, Facetten-ID oder Vokabular-ID) die Werte mit Bezeichnung, Definition, `altLabels` und Verweisen, seitenweise (`seite`, `proSeite` ≤ 100). Dazu `feld: "katalog"` (Codes, W-Felder, Funktionsketten, Passungsregeln, Raumtypen, Zielarten, Planungsprofile; wie REST `/api/meta`), `"differenzierung"` (Lernvoraussetzungs-Merkmale, Schnellprofile, Personas, Handlungsebenen) und `"suchvertrag"` (Kategorien der Suche nach Lernhandlung)
2. `resolve_terms` – Übersetzt Begriffe in Codes der Anfragefelder („Sekundarstufe I“ → `bildungsstufe: sek1`, „Beamer“ → `maxTechnik: t-projektion`) mit `status` eindeutig, mehrdeutig oder unbekannt; mit `text` liest es einen Freitext ohne LLM: erkannte Felder, Fach, Thema, passende Methoden und `pflichtangaben`
3. `search_methods` – Facettierte Suche im Katalog: Freitext, Kernfelder und Facetten, Fach bzw. Fachbereich, Bedarf, Eintragsart sowie Kette (`zieltyp`) und Kettenschritt; mit `modus: "lernhandlung"` die Suche nach dem, was die Lernenden tun, mit Zusageklasse (gestützt … Konflikt), offenen Punkten, `naechste_frage` und `zusagegrenzen`
4. `get_methods` – Ein bis fünf Einträge (`kurz` oder `voll`): Durchführung, Schnittstellen, Kernkomponenten, Risiken, Bedarf, Eignung, Evidenz, Quellen, Facettenprofil, Prüfstand und Lernhandlungen; mit mehreren Kennungen die Unterschiede zur ersten
5. `plan_scenario` – Vollständiges, `R-00`..`R-12`-geprüftes Szenario ohne Server-LLM (Ablauf, `methodenDetails`, Matrix, `teilgruppenMethoden`, `zusatzphasen`, `pflichtangaben`, `regelmeldungen`); standardmäßig kompakt, `umfang: "voll"` ergänzt `entwurf`, `llmBriefing` und `maschinenlesbar`, `umfang: "kandidaten"` liefert die Zuordnung in fünf Stufen für eine Phase oder einen Ablauf; mit `wlo: true` oder `wlo: { proPhase: n }` je Phase bis zu n WLO-Inhalte im Kachel-Format
6. `check_plan` – Prüft einen Plan: `pruefen: ["regeln"]` (Standard) gegen `R-00` bis `R-12` mit Grundlage, mit der Situation auch die `regelmeldungen` der Passungsregeln; `"ersatz"` Ersatzmethoden an einem Knotenpfad; `"ablauf"` einen Kompositionsplan (K1–K16); `"auftrag"` einen Planungsauftrag (K17–K19)
7. `differentiate_plan` – Differenziert für Teilgruppen: `art: "anpassen"` (Standard) je Phase und Teilgruppe passt, Hilfe oder Tausch mit Beleg, UDL-Basis, Zielkonflikte, parallele Methoden und Zusatzphasen; `"matrix"` die Binnendifferenzierungsmatrix (115 Ausprägungen × 172 Maßnahmen, −100..+100 %); `"pruefen"` Anpassungen einer Variante mit drei Befunden
8. `elaborate_plan` – `teil: "ausarbeitung"` (Standard): Verlaufstabelle und Entwurf mit sieben Kernfeldern in den Begriffen des Planungsprofils und `llmBriefing`, `regelmeldungen` unter Reflexion; `"material"`: druckfertige Vorlage (7 Typen) zur Methode einer Phase
9. `search_oer` – Live-OER-Suche auf WirLernenOnline (`redaktion.openeduhub.net`); jeder Treffer im Kachel-Format (`id`, `titel`, `beschreibung`, `vorschaubild`, `schlagworte`, `inhaltstyp`, `fach`, `bildungsstufe`, `lizenz`, `wwwurl`, `quelle`)

Ressourcen: `fmt://catalog/summary`, `fmt://facets`, `fmt://sequence-patterns` (Ablaufmuster), `fmt://approaches` (Ansatzregister), `fmt://differentiation/options`, `fmt://method/{kennung}`, `fmt://vocab/{id}`. Prompts: `design_learning_scenario`, `adapt_lesson_differentiation`, `audit_lesson_plan`.

Was die Planungswerkzeuge als Ablauf liefern (`plan_scenario`, `elaborate_plan`, `differentiate_plan`), ist eine ungeprüfte Ablaufvorlage (Regel K9, Feld `ablaufvorlage`, ebenso in den REST-Antworten von `/api/match` im Modus `ablauf`, `/api/plan`, `/api/assistant/elaborate` und `/api/adapt`).

**Fehler:** Ein unbekannter Wert in einem Codefeld ergibt `isError: true` mit `{ fehler, feld, eingabe, vorschlaege }` (höchstens drei Vorschläge). Eigene Fehler der Werkzeuge tragen denselben deutschen Text wie REST (HTTP 400 `{ fehler, erlaubt? }`). Fehler aus der Schemaprüfung des MCP-SDK (z. B. `plan_scenario { umfang: "lang" }`) kommen als englischer SDK-Text („MCP error -32602: Input validation error …“), ebenfalls mit `isError: true`.

Frühere Werkzeugnamen und ihre neuen Aufrufe: [docs/api/weiterleitungen.md](docs/api/weiterleitungen.md).

### Remote MCP (`Streamable HTTP` – z. B. hinter Hostinger HTTPS)

```json
{
  "mcpServers": {
    "fmt-methodendatenbank": {
      "url": "https://methoden.deine-domain.de/mcp"
    }
  }
}
```

### Lokaler MCP (`stdio` – z. B. Claude Desktop, Cursor, Antigravity)

```json
{
  "mcpServers": {
    "fmt-methodendatenbank-local": {
      "command": "node",
      "args": ["apps/server/dist/mcp/stdio.js"]
    }
  }
}
```

---

## Architektur, Verzeichnisse & Skripte

- `data/` – Single Source of Truth unter **CC BY 4.0** (`meta.json`, `vocab.json`, `ketten.json`, `crosswalk/`, `beispiele/`, `bausteine/*.json` mit **424 Einträgen**: 419 Methoden und 5 Hilfen), dazu die Regelsätze `regeln.json` (Passungsregeln), `teilgruppen.json` (Tausch oder Hilfe), `planungsprofile.json` und `weiterleitungen.json`
- `data/crosswalk/oeh-faecher.json` – Erkennungsschicht: 70 OEH-Schulfächer und 344 Hochschulfächer (Destatis) mit Zuordnung zu den acht FMT-Fachbereichen. Ein im Text genanntes Fach liefert Fachbereich und OEH-Kennung; an Methoden hängen keine Einzelfächer.
- `data/fmt4/` – FMT 4.1: Methodenprofile (`methoden/<kennung>.json`, Quelle der Bausteine), Facettenregister, Vokabulare (`vokabulare/`), Suchvertrag, Schemas und Beispiele (`suche/`), Regeln der Suche und Prüfungen (`regeln/`), Übergangsdaten (`uebergang/`). Suche und Prüfungen leiten ihre Daten aus den Profilen ab. Das frühere `data/fmt3/` ist seit 2026-12-08 nur noch in der Git-Historie (Migrationsstand `3d3d7fc`, letzter Stand `a3c6086`); die Pflegeskripte lesen es über `scripts/fmt4/archiv.mjs`.
- `packages/fmt-core/` – Abhängigkeitsfreier TypeScript-Kern (`validate`, `suche`, `zuordnung`, `semantic`, `differentiationMatrix`; unter `src/suchkern/` Suche, Prüfer und Binnendifferenzierung, abgeleitet aus den Profilen; unter `src/fmt4/` Profile und Profilanzeige) & Artefakt-Generator (`dist-data/`)
- `apps/server/` – Fastify-Server (Static SPA, REST API `/api` inkl. `/api/classify`, `/api/plan`, `/api/assistant/briefing`, Linked Data + `w3id.org`, MCP Streamable HTTP + `stdio`, optionales Textmodell bzw. Model2Vec-Embedding & OpenAI-kompatibles LLM)
- `apps/web/` – React + TypeScript + Vite SPA mit Browser-Cache-Sync, Szenariobaukasten in fünf Schritten, globalen **⚙ KI-Einstellungen** (Proxy + Browser-Direktmodus) und KaTeX/Markdown-Export
- `docs/` – Vertiefende Dokumentation ([DEPLOYMENT-UND-KONFIGURATION.md](docs/DEPLOYMENT-UND-KONFIGURATION.md))
- `.github/workflows/` – Automatisierte CI (`ci.yml` inkl. Docker First-Deploy Smoke Test) & Multi-Arch-Image-Publish (`docker-publish.yml` → Docker Hub & GHCR)

| npm-Skript | Funktion |
|---|---|
| `npm run build` | Baut Core, `dist-data/`, Web-App und Server |
| `npm run build:data` | Baut nur `@fmt/core` und generiert `dist-data/` |
| `npm test` | Führt die komplette Testsuite über alle 3 Workspaces aus (Stand 2026-12-10: Kern 1831, Server 529, Web 749 Tests) |
| `npm run qualitaet [-- reihe2\|reihe3\|reihe4]` | Qualitätsbericht der Szenariovorschläge je Testreihe (Markdown-Tabelle) |
| `npm run qualitaet:getrennt` | Getrennter Bericht: Lesetest (Freitext → Werte) und Taxonomietest (Werte → Methoden) |
| `npm run qualitaet:ausgang` | Vergleicht die Reihen 1 bis 3 mit dem Ausgangsstand `ausgang.json`; meldet nur Verschlechterungen |
| `npm start` | Startet den gebauten Produktionsserver (`apps/server/dist/index.js`) |
| `npm run mcp:stdio` | Startet den lokalen MCP-Server über `stdin`/`stdout` |
| `npm run download:embedding` | Lädt optional `Mozilla/moz-embeddings-de-en` (ONNX) nach `models/` |
| `npm run build:embedding` | Berechnet die Vektoren des Textmodells für Zielarten, Methoden und Vokabelwerte vor |
| `npm run download:m2v` | Lädt optional `JanSchachtschabel/m2v-qwen3-4b-256-edu` nach `models/` |
| `npm run check:links` | Prüft alle freien Quellen-URLs der Methodendatenbank per HTTP |

---

## Die vier FMT-Leitplanken

1. Der Prüfer ist ein struktureller Filter – ein gültiger Ablauf ist kein Qualitätsurteil.
2. Jede Regelmeldung weist aus, ob sie `formal`, empirisch belegt `[E]`, gefolgert `[S]` oder gesetzt `[A]` ist.
3. Hoch-inferente Facetten (`A1`, `D1`) sind didaktische Einschätzungen, keine objektiven Tatsachen.
4. Evidenzbefunde gelten immer nur mit ihrer genannten Geltung und Gegenposition; die Entscheidung bleibt bei der Lehrkraft.
