# Facettierte Methodentaxonomie (FMT) – Methodendatenbank, Web-App, REST-API & MCP-Server

Eine offene, maschinenlesbare **Datenbank für 307 Unterrichtsmethoden und 4 Hilfen** im deutschsprachigen Bildungsraum auf Basis der **Facettierten Methodentaxonomie (FMT)** – für Lehrkräfte, Didaktiker:innen und KI-Agents.

- **Autor (Inhalte, Taxonomie & Grafiken):** Jan Schachtschabel
- **Inhalts- & Datenlizenz:** [CC BY 4.0](LICENSE-CONTENT.md) (`https://creativecommons.org/licenses/by/4.0/`)
- **Software-Quellcode:** [Apache License 2.0](LICENSE)
- **Ausführlicher Betriebs-, Deployment- & Konfigurations-Guide:** [docs/DEPLOYMENT-UND-KONFIGURATION.md](docs/DEPLOYMENT-UND-KONFIGURATION.md)

---

## Funktionsumfang

- **FMT 3.0 (aktueller Stand):** 55 Merkmale in sechs Sichten, 36 Vokabulare, Methodendatenbank 3.0 mit qualifizierten Aussagen (Wert, Rolle, Kraft, Geltung, Prüfstand, Herkunft) zu 345 Einträgen (341 Methoden, 4 Hilfen). Die Methodensuche nach dem Eingabevertrag ordnet jede Methode in eine Zusageklasse ein (gestützt, gestützt mit Vorbehalt, zu klären, Idee, Konflikt) und nennt offene Punkte und die nächste Rückfrage; dazu die Binnendifferenzierung nach E50/F50. Alle Katalogaussagen sind ungeprüft, bis die Kuration läuft; die App gibt keine Planzusage. REST unter `/api/v3`, fünf MCP-Werkzeuge `fmt3_*`. Design: [docs/superpowers/specs/2026-12-02-fmt3-design.md](docs/superpowers/specs/2026-12-02-fmt3-design.md), Abnahme: [docs/fmt3/ABNAHME.md](docs/fmt3/ABNAHME.md).
- **Methodenkatalog (341 Methoden, 4 Hilfen, 36 SKOS-Vokabulare):** Kuratierte Kernbausteine + breit gestreute Ersterfassungen über alle 12 didaktischen Ansätze, Granularitätsebenen (`R1`–`R4`) und Facetten – jeweils mit vollständigem 13-Facetten-Profil, 5-Achsen-Steuerungsprofil, Durchführungsschritten, Kernkomponenten, Qualitätsrisiken, Evidenzgrad (mit Geltung & Gegenposition), Piktogramm, Mini-Ablaufgrafik und geprüften freien Quellen.
- **Zero-LLM-First (`< 5 ms`, 0 € Betriebskosten):**
  - Facettierte Suche, 5-Stufen-Zuordnung (`lesen()` + `zuordnen()`), 13-Regeln-Validator (`R-00`–`R-12`), Binnendifferenzierungsmatrix (115 Variablen × 172 Maßnahmen), 7 druckfertige Material-Strukturvorlagen und hybride Freitext-Klassifikation (`POST /api/v1/classify`, `POST /api/v1/plan`) laufen **komplett ohne Sprachmodell**.
  - Optionales statisches deutsches Bildungs-Embedding (**`JanSchachtschabel/m2v-qwen3-4b-256-edu`**, Apache-2.0) direkt in reinem Node.js ohne Python/ONNX nachladbar (`npm run download:m2v`).
- **Ablaufplanung aus FMT 2.0/2.1 (ungeprüfte Ablaufvorlagen, Regel K9): W-Raster, Bedarf, Teilgruppen, Planungsprofile und Begleitziele:** Jede Angabe einer Methode gehört zu einer von neun W-Fragen und einer von fünf Arten von Aussagen (Bauweise, Beitrag, Bedarf, Eignung, Einordnung). Die Wissensart eines Schritts bindet die Kette, Raum- und Schriftbedarf werden mit den Rahmenbedingungen abgeglichen, und 16 Passungsregeln nennen jede Meldung mit Wirkung und Grundlage (`regelmeldungen`). Ein Merkmal einer Teilgruppe tauscht die Methode nur mit Befund, sonst gibt es eine Hilfe in derselben Methode (`data/teilgruppen.json`). Fünf Planungsprofile (Schule, Berufsschule, Betrieb, Hochschule, Erwachsenenbildung) geben dem Entwurf mit sieben Kernfeldern die Begriffe des Bereichs. Begleitziele (Sprache, soziales Lernen, Selbstregulation) ordnen nur unter gleichwertigen Methoden und schlagen einen kurzen `begleitstrang` vor. Hilfen (`eintragsart: hilfe`) sind nie eine Phase. Grenzen und offene Punkte stehen auf der Systematikseite; Datenpflege nach dem [Kodierleitfaden](docs/datenpflege/2026-11-27-kodierleitfaden-fmt2.md), Stand der Qualitätsfälle im [Abschlussbericht](docs/qualitaet/2026-11-27-fmt2-abschluss.md).
- **Szenario-Baukasten (5 Schritte) & Exporte:** Live-Zeitband (`TimelineBandSvg`), Didaktische Partitur, IMS-LD-Verlaufsplan, eigener Schritt 3 „Binnendifferenzierung“ (startet mit Standardgruppe + klickbaren Teilgruppen-Chips, UDL-Basis & Zielkonflikten), Live-WLO-OER-Suche (`wwwurl`), druckfertiger PDF-Export (inkl. UDL, Zielkonflikten & isolierten Materialseiten), **1-Seiten-A4-Kurzablauf (Pultvorlage)**, Markdown/LaTeX-Formeln (KaTeX offline), Word/LibreOffice (`.doc`), HTML+JSON-LD, **IMS Common Cartridge (`.imscc`)** und **Moodle-XML**.
- **Flexible KI-Anbindung (optional):**
  1. **Zero-LLM-Standard:** Server läuft ohne API-Key; API & MCP liefern bei komplexen Aufgaben fertige `llmBriefing`-Pakete für das eigene Enduser-LLM.
  2. **Eigene KI in den App-Einstellungen (`⚙ KI-Einstellungen`):** Endnutzer können direkt im Browser jede OpenAI-kompatible Anbindung eintragen (OpenAI, Google Gemini, Mistral AI, OpenRouter, GWDG Academic Cloud, Groq, **lokales Ollama / LM Studio** oder eigene LiteLLM/vLLM-Endpunkte – inkl. Browser-Direktmodus ohne Weitergabe des Keys an den FMT-Server).
  3. **Optionales Server-LLM per ENV:** Strikt opt-in über `LLM_API_KEY`.
- **MCP-Server (23 Tools: 15 für die Ablaufplanung, 7 `fmt3_*` für FMT 3.0, `resolve_terms` für die Begriffsauflösung) & Linked Data:** Remote-MCP (`/mcp` via Streamable HTTP) + lokaler `stdio`-Start (inkl. eigenständiger Differenzierungs-Tools `list_differentiation_options`, `adapt_scenario` auch für Einzelmethoden & freie Chat-Entwürfe und `score_differentiation_matrix`), REST-API (`/api/v3/*` für FMT 3.0; `/api/v1/*`, `/api/v1/adapt`, `/api/v1/differentiation/meta` + v0.7.0-Aliase für die Ablaufplanung), 36 SKOS-Vokabulare (`.ttl`: 35 Schemata aus `data/vocab.json` und die Funktionsketten), JSON-LD, JSON Schema und `w3id.org/fmt/`-Content-Negotiation.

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

### 4. Optional: Lokales Model2Vec-Embedding im Docker-Container aktivieren

Standardmäßig nutzt der Container den 0-MB-Hybridklassifikator (`hybrid-bm25-trigram`). Um zusätzlich das deutsche Bildungs-Embedding `JanSchachtschabel/m2v-qwen3-4b-256-edu` (~255 MB, einmalig ins Volume `fmt-models`) zu aktivieren:

```bash
docker compose exec fmt node scripts/download-m2v.mjs
docker compose restart fmt
```

Nach dem Neustart meldet `GET /api/v1/meta` automatisch `"embeddingsEngine": "hybrid-model2vec"`.

### 5. Optional: Kontextuelles E5-Embedding (ONNX) aktivieren

`multilingual-e5-small` (MIT) liest Zielart und passende Methoden aus dem Satzzusammenhang, für REST-Plan und Baukasten (`POST /api/v1/textsignale`). Es läuft über ONNX Runtime im Server und hat Vorrang vor Model2Vec. Variante über `FMT_E5_DTYPE`: `fp32` (Standard, ca. 470 MB) oder `q8` (ca. 120 MB).

Im Docker-Container lädt der Server das Modell beim ersten Start im Hintergrund ins Volume `fmt-models` (`FMT_E5_DOWNLOAD=1`, Standard im Image) und antwortet währenddessen mit Regeln und BM25. Ohne Netz oder mit `FMT_E5_DOWNLOAD=0` bleibt E5 aus; `FMT_E5_MODEL_DIR=none` schaltet es ganz ab. Von Hand geht es so:

```bash
docker compose exec fmt node scripts/download-e5.mjs
docker compose restart fmt
```

Sobald E5 bereit ist, meldet `GET /api/v1/meta` `"embeddingsEngine": "e5"`. Lokal berechnet `npm run build:e5` die Vektoren für Zielarten, Methoden und alle Vokabelwerte vor (`dist-data/e5-vektoren.<variante>.json`); ohne Datei rechnet der Server sie beim Start selbst.

---

## Installation & Nutzung ohne Docker (Node.js)

**Voraussetzungen:** **Node.js 22+** (LTS) und `npm` (kein Python, kein Docker, keine Datenbank erforderlich).

### Produktivbetrieb lokal / auf eigenem Linux- oder Windows-Server

```bash
git clone https://github.com/janschachtschabel/Facettierte-Methodentaxonomie.git
cd Facettierte-Methodentaxonomie

npm ci
npm run build      # baut @fmt/core, dist-data/ (345 Einträge: 341 Methoden und 4 Hilfen, 36 SKOS-Vokabulare), @fmt/web und @fmt/server
npm test           # führt alle 1607 automatisierten Tests aus (Kern 986, Server 274, Web 347)

# Optional: lokale Konfiguration anlegen (wird beim Start automatisch aus ./.env geladen)
cp .env.example .env

# Optional: Model2Vec-Embedding herunterladen (~255 MB, sonst 0-MB BM25+Trigram)
npm run download:m2v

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
| `http://localhost:8080/` | Web-App (Methodenkatalog, Szenario-Baukasten, Vergleich, Systematik) |
| `http://localhost:8080/mcp` | Remote-MCP-Server (Streamable HTTP, 20 Zero-LLM-Tools) |
| `http://localhost:8080/api/v3/suche` | Methodensuche FMT 3.0 mit Zusageklassen (`POST`, Eingabevertrag; Liste aller Endpunkte unten) |
| `http://localhost:8080/api/v3/openapi` | OpenAPI-Beschreibung von `/api/v3` |
| `http://localhost:8080/api/v1/meta` | Status, Version, Hash, Methodenanzahl, Klassifikations-Engine & LLM-Status |
| `http://localhost:8080/api/v1/plan` | Ein-Schritt-Zero-LLM-Vorfilterung inkl. `llmBriefing` (`POST`); `umfang: "kompakt"` lässt die langen Blöcke weg, ungültige Angaben ergeben HTTP 400 |
| `http://localhost:8080/api/v1/oer/wlo-search` | Live-Suche auf WirLernenOnline (`POST`); Treffer im Kachel-Format (siehe unten) |
| `http://localhost:8080/api/v1/openapi` | OpenAPI-Teilbeschreibung von `/api/v1`: WLO-Suche, Kachel-Schema `WloKachel`, Parameter `wlo` von `/plan` |
| `http://localhost:8080/api/v1/classify` | Hybride Freitext-Klassifikation auf 6 Skalen & Matrix-Merkmale (`POST`) |
| `http://localhost:8080/api/v1/begriffe` | Begriffsauflösung (`POST { begriffe: ["Sekundarstufe I", { begriff, feld }] }`): Wörter → Codes der Anfragefelder über Code, Bezeichnung, alternative Bezeichnung, Konzept-URI und die Textregeln (FMT 4.1) |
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
| `LLM_REASONING_EFFORT` | `low` | Reasoning-Stufe für OpenAI-Reasoning-Modelle (`low`, `medium`, `high`). |
| `LLM_ALLOW_BYOK` | `true` | Erlaubt Nutzern den Server-Proxy für freigegebene Provider (`openai`, `gemini`, `mistral`, `openrouter`, `groq`, `academiccloud`, `deepseek`, `together`). Eigene/lokale URLs (Ollama, LM Studio, LiteLLM) verbinden sich sicherheitshalber direkt aus dem Browser (SSRF-Schutz). |
| `LLM_RATE_LIMIT_PER_MIN` | `20` | Maximale KI-Anfragen pro Minute und Client-IP auf `/api/v1/assistant/*`. |
| `API_RATE_LIMIT_PER_MIN` | `300` | Maximale Anfragen pro Minute und Client-IP auf die Rechen-Endpunkte ohne LLM (match, plan, adapt, classify, validate …). |
| `LLM_TIMEOUT_MS` | `90000` | Upstream-Timeout in Millisekunden für Server-LLM-Aufrufe. |
| `LLM_CACHE_MAX` | `500` | Maximale Anzahl Einträge im In-Memory-LRU-Cache für Server-LLM-Antworten (BYOK-Anfragen werden nie geteilt gecacht). |
| `LLM_CACHE_TTL_MS` | `3600000` | Gültigkeitsdauer (TTL) des LLM-Caches in Millisekunden (`3600000` = 1 Stunde). |

### Klassifikation & Datenpfade

| Variable | Standardwert | Beschreibung |
|---|---|---|
| `FMT_E5_MODEL_DIR` | `./models/multilingual-e5-small` (Docker: `/app/models/multilingual-e5-small`) | Verzeichnis für das optionale E5-Modell (`npm run download:e5`). Mit `none` abschaltbar. |
| `FMT_E5_DTYPE` | `fp32` | Variante des E5-Modells: `fp32` oder `q8`. |
| `FMT_E5_DOWNLOAD` | lokal aus, Docker `1` | Lädt ein fehlendes E5-Modell beim Start im Hintergrund von Hugging Face. |
| `FMT_M2V_MODEL_DIR` | `./models/m2v-qwen3-4b-256-edu` (Docker: `/app/models/m2v-qwen3-4b-256-edu`) | Verzeichnis für das optionale statische Model2Vec-Modell (`npm run download:m2v`). Mit `none` explizit abschaltbar (Fallback: `hybrid-bm25-trigram`). |
| `FMT_DATA_DIR` | `<repo>/dist-data` | Abweichender Pfad zu den gebauten Katalog-Artefakten (gilt für Server und `mcp:stdio`). |
| `FMT_WEB_DIR` | `<repo>/apps/web/dist` | Abweichender Pfad zum gebauten Frontend-Bundle. |

---

## REST `/api/v3` (FMT 3.0)

| Endpunkt | Zweck |
|---|---|
| `POST /api/v3/suche` | Methodensuche nach dem Eingabevertrag mit Zusageklassen (`liste` oder `rueckfrage`). Query: `modus=streng\|kuratiert` (Standard `streng`, solange keine Aussage geprüft ist; ein anderer Wert ist ein Eingabefehler mit `kategorie: "modus"`), `limit=1…400` (kürzt nur `liste`, dann mit `liste_gesamt`) |
| `POST /api/v3/differenzierung/pruefen` | Binnendifferenzierung E50/F50: Körper `anfrage`, `variante`, `anpassungen`, optional `verfuegbar`; andere Felder sind Eingabefehler |
| `POST /api/v3/baukasten/pruefen` | Kompositionsplan prüfen (Komposition 3.1, K1–K16): `{plan, bausteine?}`; ohne `bausteine` gilt die Methodendatenbank. Keine Planzusage |
| `POST /api/v3/auftrag/pruefen` | Planungsauftrag prüfen (Auftrag 3.2, K17–K19): `{auftrag, bausteine?}` |
| `GET /api/v3/vertrag` | Eingabevertrag 3.0 |
| `GET /api/v3/merkmale` | Merkmale F01–F55 |
| `GET /api/v3/sichten` | Sechs Sichten mit W-Fragen und Zuordnung der Merkmale |
| `GET /api/v3/vokabulare` | Übersicht der 36 Vokabulare |
| `GET /api/v3/vokabulare/:id` | Ein Vokabular (unbekannte Kennung: 404) |
| `GET /api/v3/texte` | Verbindliche Oberflächentexte (`ui_texte_3.0.json`) |
| `GET /api/v3/methoden` | Methodendatenbank 3.0 in Kurzform |
| `GET /api/v3/methoden/:kennung` | Eine Methode mit ihren 3.0-Aussagen; frühere Kennungen führen zur aktuellen |
| `GET /api/v3/katalog` | Bündel der Web-App mit `ETag`; mit `?v=<sha256>` unveränderlich zwischenspeicherbar (`immutable`) |
| `GET /api/v3/version` | `version`, `versionHash` und `katalog` (Pfad mit `?v=`); die Web-App lädt das Bündel darüber |
| `GET /api/v3/beispiele` | Die sieben Beispielanfragen mit Referenzantwort |
| `GET /api/v3/typisierung` | Typisierung der Planungsinstrumente 3.2.9: Vokabulare, Entscheidungsregel und Zuordnung (Art, Einsatzzwecke, Handlungsebene, Ansatz); Filter `klasse`, `zweck`, `ebene`; Vorschlag einer KI, ändert die Rangfolge der Suche nicht |
| `GET /api/v3/openapi` | OpenAPI-3.1-Beschreibung von `/api/v3` |

Die POST-Endpunkte nehmen höchstens 100 kB an (größer: HTTP `413`). Eingabefehler ergeben HTTP `422` mit `{ fehler: "EingabeFehler", meldung, kategorie? }` (`fehler_3.0.schema.json`); nichts wird still korrigiert. Fehler auf dem Server (z. B. fehlerhafte Kurationsdaten) ergeben HTTP `500` mit einer neutralen `meldung`; Einzelheiten stehen nur im Log. Die Werkzeuge `fmt3_*` antworten in diesen Fällen mit `isError: true` und derselben Meldung.

```bash
curl -s -X POST http://localhost:8080/api/v3/suche \
  -H "Content-Type: application/json" \
  -d '{"id":"B01","absicht":"zielpassung","angaben":{"handlung":"act.explain","austausch":"exchange","stufe":"sek1-7","anzahl":26,"zeit":15,"raum":["schreibplatz"]}}'
```

`/api/v1` bleibt für die Ablaufplanung (Baukasten, Exporte); ihre Abläufe sind ungeprüfte Ablaufvorlagen (siehe unten, Feld `ablaufvorlage`).

---

## WLO-Inhalte (WirLernenOnline) im Kachel-Format

`POST /api/v1/oer/wlo-search` und das MCP-Werkzeug `search_wlo_oer` suchen live auf WirLernenOnline (`redaktion.openeduhub.net`). Jeder Treffer trägt das **Kachel-Format** – alles, was eine Kachelanzeige braucht – und daneben die bisherigen Felder (`title`, `description`, `url`, `previewUrl`, `license`, `resourceType` …), die die Web-App liest:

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

**WLO-Inhalte je Phase eines Plans:** `POST /api/v1/plan` und `build_scenario_plan` nehmen den freiwilligen Parameter `wlo` an (Voreinstellung aus): `true` oder `{ "proPhase": n }` (Voreinstellung 3, höchstens 6). Dann trägt jede Zeile von `methodenDetails` das Feld `wloTreffer` mit bis zu n Treffern im Kachel-Format (nur die Kachel-Felder, auch in der kompakten MCP-Antwort). Gesucht wird mit dem Thema des Plans (nie nur mit dem Methodennamen), dem Fach bzw. Fachbereich und der Bildungsstufe der erkannten Kriterien und einem Inhaltstyp nach der Funktion der Phase (z. B. Einstieg: Video, Erarbeitung: Arbeitsblatt, Üben: Übung, Lernstand: Quiz; die Suche lockert den Inhaltstyp selbst, wenn er zu wenig bringt). Der Block `wlo` auf Planebene nennt `quelle`, `einordnung` und `suchangaben` (Suchbegriff, Fach, Fachbereich, Bildungsstufe, `proPhase`, Inhaltstyp je Phase). Höchstens drei Suchen laufen gleichzeitig, jede mit 9 s Zeitlimit, alle zusammen höchstens 15 s; gleiche Suchanfragen laufen nur einmal, und ein Treffer erscheint nur in einer Phase, solange es Alternativen gibt. **Fällt WLO aus** (nicht erreichbar, Fehlerstatus, Zeitüberschreitung), kommt der Plan trotzdem mit HTTP 200, mit `wlo.fehler` statt Treffern; ein unlesbarer Wert (z. B. `{ "proPhase": 7 }`) ergibt HTTP 400 bzw. `isError`. Das ältere `includeWloOer` (eine Liste `wloOerRessourcen` für den ganzen Plan) bleibt erhalten.

```bash
curl -s -X POST http://localhost:8080/api/v1/plan \
  -H "Content-Type: application/json" \
  -d '{"text":"Mathematik Klasse 6, Bruchrechnung, 45 Minuten","umfang":"kompakt","wlo":{"proPhase":2}}'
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

Im MCP-Aufruf heißt der Parameter gleich: `build_scenario_plan { "text": "…", "wlo": true }`.

**Binnendifferenzierung bleibt eigenständig nutzbar** (unabhängig vom Plan und von WLO): MCP `score_differentiation_matrix`, `adapt_scenario`, `list_differentiation_options` und `fmt3_check_differentiation`; REST `POST /api/v1/differentiation/score`, `POST /api/v1/adapt`, `GET /api/v1/differentiation/meta` und `POST /api/v3/differenzierung/pruefen`. Sie nehmen den Parameter `wlo` nicht an.

---

## MCP-Server (20 Zero-LLM-Tools für KI-Clients)

Alle MCP-Tools antworten standardmäßig **ohne Server-LLM in `< 5 ms`** (Suche, 5-Stufen-Zuordnung, Regelprüfung, Binnendifferenzierungsmatrix, hybride Freitext-Klassifikation) und liefern bei komplexen Aufgaben ein fertiges **`llmBriefing`** für das aufrufende Enduser-LLM.

Erlaubte Werte stehen als Enum im Tool-Schema. `match_scenario` liefert im Modus `phase` höchstens `limit` Vorschläge (Standard 10) und nennt die Gesamtzahl in `vorschlaegeGesamt`. `build_scenario_plan` antwortet standardmäßig kompakt (rund 19 KB statt 51 KB); `umfang: "voll"` ergänzt `llmBriefing`, `maschinenlesbar` für den Baukasten-Import, `udlBasis` und `konflikte`. Im Text genannte Teilgruppen (z. B. „5 DaZ-Kinder, 4 leistungsstarke“) werden als Lerngruppen übernommen.

**Fehler:** Eigene Fehler der Tools kommen mit `isError: true` und demselben deutschen Text wie REST (HTTP 400 `{ fehler, erlaubt? }`). Fehler aus der Schemaprüfung des MCP-SDK (z. B. ein Wert außerhalb eines Enums: `match_scenario { raum: "mondbasis" }`) kommen dagegen als englischer SDK-Text („MCP error -32602: Input validation error … Invalid option: expected one of …“), ebenfalls mit `isError: true`; die erlaubten Werte stehen in diesem Text und als Enum im Tool-Schema.

**Die Tools** (`/mcp` und `stdio`; 1–15 Ablaufplanung, 16–20 FMT 3.0, dazu `fmt3_check_plan`, `fmt3_check_order` und seit FMT 4.1 `resolve_terms`):

1. `search_methods` – Facettierte Suche im Katalog (341 Methoden und 4 Hilfen): Freitext, 13 Facetten, Fach bzw. Fachbereich, Zeit, Gruppengröße, Technik, Evidenzgrad, Bedarf, Eintragsart sowie Kette (`zieltyp`) und Kettenschritt (`kettenschritt`); Treffer mit Bedarf, Eignung, Evidenzbezug und `einordnung`
2. `get_method` – Vollständiger Eintrag einer Methode oder Hilfe: 13-Facetten-Profil, Durchführung, Schnittstellen, Kernkomponenten, Risiken, Bedarf, Eignung, Evidenz mit Geltung und Evidenzbezug, Quellen und `einordnung` (Kettenschritte)
3. `compare_methods` – Vergleicht zwei Einträge Facette für Facette, dazu Eintragsart, Bedarf, Eignung und Evidenzbezug (`unterschiede`, `verglichen`)
4. `match_scenario` – Deterministische 5-Stufen-Zuordnung für eine Phase oder einen geprüften Ablauf mit `pflichtangaben`, `regelmeldungen`, `begleitstrang` und `planungsprofil`
5. `validate_arrangement` – Prüft ein Arrangement gegen `R-00` bis `R-12` mit Grundlage (`formal`, `[E]`, `[S]`, `[A]`); mit `situation` zusätzlich die Passungsregeln dieses (auch von Hand geänderten) Ablaufs als `regelmeldungen`
6. `suggest_replacements` – Ersatzkandidaten an einem Knotenpfad, live gegen `R-00` bis `R-12` geprüft; mit der Situation nur Kandidaten, deren Bedarf gedeckt ist, dazu `ausgeschlossen`: bis zu 20 übrige Methoden mit baustein, merkmal und grund, `ausgeschlossenGesamt` ihre Zahl
7. `list_vocabularies` – Alle Vokabulare, W-Felder, Arten und Merkmale, Funktionsketten mit Schritten, Passungsregeln, Planungsprofile, Teilgruppen-Tabelle, Raumtypen, Zielarten, Personas, Anfragefelder und die Zahl der Methoden und Hilfen (wie REST `/meta`)
7a. `resolve_terms` (FMT 4.1) – Löst Begriffe des Nutzers in Codes der Anfragefelder auf („Sekundarstufe I“ → `bildungsstufe: sek1`, „Turnhalle“ → `raum: bewegungsraum`, „Beamer“ → `maxTechnik: t-projektion`) mit `status` eindeutig, mehrdeutig oder unbekannt; wie `POST /api/v1/begriffe`. Die Codefelder aller Tools nehmen Bezeichnungen, alternative Bezeichnungen und Konzept-URIs auch direkt; das Tool-Schema behält das Enum.
8. `search_wlo_oer` – Live-OER-Suche auf WirLernenOnline (`redaktion.openeduhub.net`) mit offiziellen Fach-, Bildungsstufen- und Medientyp-URIs; jeder Treffer im Kachel-Format (`titel`, `beschreibung`, `vorschaubild`, `schlagworte`, `inhaltstyp`, `fach`, `bildungsstufe`, `lizenz`, `wwwurl`, `quelle`, `id`; siehe „WLO-Inhalte“)
9. `score_differentiation_matrix` – Binnendifferenzierungsmatrix (115 Ausprägungen × 172 Maßnahmen, −100..+100 %) nach Schnellprofil, Persona oder eigenen Werten; mit Baustein geprüfte alternative Methoden für die Teilgruppe (`alternativenPruefung`)
10. `build_scenario_plan` – Vollständiges, `R-00`..`R-12`-geprüftes Szenario ohne Server-LLM (Ablauf, `methodenDetails`, Matrix, `thematischeTabelle`, `teilgruppenMethoden`, `zusatzphasen`); `umfang: "voll"` ergänzt `llmBriefing` und `maschinenlesbar`; mit `wlo: true` oder `wlo: { proPhase: n }` je Phase bis zu n WLO-Inhalte im Kachel-Format (`methodenDetails[].wloTreffer`)
11. `elaborate_scenario` – Verlaufstabelle und Entwurf mit sieben Kernfeldern in den Begriffen des Planungsprofils, dazu ein gefiltertes `llmBriefing`; `regelmeldungen` aus dem Plan stehen unter Reflexion
12. `generate_phase_material` – Druckfertige Material-Strukturvorlage (7 Typen) zu einer Methode, Hilfe oder Methode des Begleitstrangs, mit gestuften Hilfen je Lerngruppe und `llmBriefing`
13. `classify_scenario_text` – Freitext-Klassifikation ohne LLM (Regeln, BM25/Trigram, optional Model2Vec) auf Filterskalen, Fach/Thema, Methoden und Matrix-Merkmale; `pflichtangaben` nennt, was fehlt und was angenommen würde
14. `adapt_scenario` – Anpassung eines freien Szenarios, einer Methode (`baustein`) oder eines Arrangements an Lernvoraussetzungen: UDL-Basis, Zielkonflikte, Maßnahmen, `teilgruppenImpulse`, `teilgruppenMethoden`, `zusatzphasen`, `gesperrt` und `regelmeldungen` (auch als `POST /api/v1/adapt`)
15. `list_differentiation_options` – Alle Lernvoraussetzungs-Merkmale (36 Variablen mit 115 Ausprägungen), 8 Schnellprofile, Personas und Handlungsebenen; je Ausprägung, ob die Tabelle Tausch oder Hilfe vorsieht; gesperrte Kategorien unter `gesperrteKategorien`
16. `fmt3_search` – Methodensuche FMT 3.0 nach dem Eingabevertrag (wie `POST /api/v3/suche`): kompakt Zusageklasse mit Erklärung, Datengrundlage, offene Punkte (als Rückfrage nur, was die Anfrage nicht angibt; sonst „Noch offen: …“ mit der Angabe, weil die Katalogangabe der Methode ungeprüft ist oder fehlt), Vorbehalte nach Ursache, `naechste_frage`, `zusagegrenzen`, `katalogstand` und `hinweise` für KI-Clients (`fmt3KiHinweise`, der Satz „alle Katalogangaben ungeprüft“ nur, solange keine Angabe geprüft ist); `umfang: "voll"` liefert die Rohantwort mit Entscheidungsnachweis (mit `limit` gekürzt, dann mit `liste_gesamt`)
17. `fmt3_contract` – Eingabevertrag 3.0: Kategorien mit Typ, Werten und Hinweis, Lernhandlungen mit Label und Definition, Beispielanfrage
18. `fmt3_features` – Merkmale F01–F55 kompakt (Sicht, W-Fragen, Träger, Definition), Filter `sicht`/`id`, oder ein Vokabular (`vokabular`)
19. `fmt3_method` – 3.0-Aussagen einer Methode im Klartext nach Sichten, mit Suchfähigkeit und offenen Kurationspunkten (alle Aussagen ungeprüft)
20. `fmt3_check_differentiation` – Binnendifferenzierung E50/F50 wie `POST /api/v3/differenzierung/pruefen`

Die Planungswerkzeuge (`match_scenario` im Modus `ablauf`, `build_scenario_plan`, `elaborate_scenario`, `adapt_scenario`) nennen in Beschreibung und Antwort (`ablaufvorlage`): Der Ablauf ist eine ungeprüfte Ablaufvorlage (Regel K9); für die geprüfte Methodensuche ist `fmt3_search` da. Die REST-Gegenstücke unter `/api/v1` (`match` im Modus `ablauf`, auch `GET` und `/zuordnung`, `plan`, `assistant/elaborate`, `adapt`) tragen dasselbe Feld `ablaufvorlage` mit demselben Satz; Fehlerantworten und Vorschläge für eine einzelne Phase (`match` im Modus `phase`) tragen es nicht.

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

- `data/` – Single Source of Truth unter **CC BY 4.0** (`meta.json`, `vocab.json`, `ketten.json`, `crosswalk/`, `beispiele/`, `bausteine/*.json` mit **345 Einträgen**: 341 Methoden und 4 Hilfen), dazu die Regelsätze `regeln.json` (Passungsregeln), `teilgruppen.json` (Tausch oder Hilfe), `planungsprofile.json` und `weiterleitungen.json`
- `data/crosswalk/oeh-faecher.json` – Erkennungsschicht: 70 OEH-Schulfächer und 344 Hochschulfächer (Destatis) mit Zuordnung zu den acht FMT-Fachbereichen. Ein im Text genanntes Fach liefert Fachbereich und OEH-Kennung; an Methoden hängen keine Einzelfächer.
- `data/fmt3/` – FMT 3.0: Taxonomie (Merkmale, Sichten), Vokabulare, Methodendatenbank 3.0 (`methoden/<kennung>.json`), Regeln (Eingabevertrag, Suchregeln, Oberflächentexte, Baukastenregeln, Abnahmefälle), Schemas und Beispiele
- `packages/fmt-core/` – Abhängigkeitsfreier TypeScript-Kern (`validate`, `suche`, `zuordnung`, `semantic`, `differentiationMatrix`; unter `src/fmt3/` Suche, Prüfer und Binnendifferenzierung von FMT 3.0) & Artefakt-Generator (`dist-data/`)
- `apps/server/` – Fastify-Server (Static SPA, REST API `/api/v3` und `/api/v1` inkl. `/api/v1/classify`, `/api/v1/plan`, `/api/v1/assistant/briefing`, Linked Data + `w3id.org`, MCP Streamable HTTP + `stdio`, optionales Model2Vec & OpenAI-kompatibles LLM)
- `apps/web/` – React + TypeScript + Vite SPA mit Browser-Cache-Sync, 4-Schritte-Szenario-Studio, globalen **⚙ KI-Einstellungen** (Proxy + Browser-Direktmodus) und KaTeX/Markdown-Export
- `docs/` – Vertiefende Dokumentation ([DEPLOYMENT-UND-KONFIGURATION.md](docs/DEPLOYMENT-UND-KONFIGURATION.md))
- `.github/workflows/` – Automatisierte CI (`ci.yml` inkl. Docker First-Deploy Smoke Test) & Multi-Arch-Image-Publish (`docker-publish.yml` → Docker Hub & GHCR)

| npm-Skript | Funktion |
|---|---|
| `npm run build` | Baut Core, `dist-data/`, Web-App und Server |
| `npm run build:data` | Baut nur `@fmt/core` und generiert `dist-data/` |
| `npm test` | Führt die komplette Testsuite über alle 3 Workspaces aus (Kern 986, Server 274, Web 347 Tests) |
| `npm run qualitaet [-- reihe2\|reihe3\|reihe4]` | Qualitätsbericht der Szenariovorschläge je Testreihe (Markdown-Tabelle) |
| `npm run qualitaet:ausgang` | Vergleicht die Reihen 1 bis 3 mit dem Ausgangsstand `ausgang.json`; meldet nur Verschlechterungen |
| `npm start` | Startet den gebauten Produktionsserver (`apps/server/dist/index.js`) |
| `npm run mcp:stdio` | Startet den lokalen MCP-Server über `stdin`/`stdout` |
| `npm run download:e5` | Lädt optional `Xenova/multilingual-e5-small` (ONNX) nach `models/` |
| `npm run build:e5` | Berechnet die E5-Vektoren für Zielarten, Methoden und Vokabelwerte vor |
| `npm run download:m2v` | Lädt optional `JanSchachtschabel/m2v-qwen3-4b-256-edu` nach `models/` |
| `npm run check:links` | Prüft alle freien Quellen-URLs der Methodendatenbank per HTTP |

---

## Die vier FMT-Leitplanken

1. Der Prüfer ist ein struktureller Filter – ein gültiger Ablauf ist kein Qualitätsurteil.
2. Jede Regelmeldung weist aus, ob sie `formal`, empirisch belegt `[E]`, gefolgert `[S]` oder gesetzt `[A]` ist.
3. Hoch-inferente Facetten (`A1`, `D1`) sind didaktische Einschätzungen, keine objektiven Tatsachen.
4. Evidenzbefunde gelten immer nur mit ihrer genannten Geltung und Gegenposition; die Entscheidung bleibt bei der Lehrkraft.
