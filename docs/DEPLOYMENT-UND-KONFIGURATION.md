# Deployment-, Betriebs- & Konfigurationshandbuch (FMT Methodendatenbank)

Dieser Leitfaden beschreibt alle Betriebsarten der **FMT Methodendatenbank** – vom 1-Klick-Deploy bei Hostinger über eigene Reverse-Proxy-Setups und den Betrieb ohne Docker bis hin zu allen Umgebungsvariablen, KI-Modi (Zero-LLM, Browser-Direkt-KI, Ollama/LM Studio, Server-LLM) sowie REST-API und MCP-Nutzung.

---

## 1. Übersicht der Betriebsarten

| Szenario | Weg | Benötigte Infrastruktur |
|---|---|---|
| **Hostinger VPS (Docker Manager)** | `docker-compose.yml` per **Compose from URL** | Hostinger VPS mit vorinstalliertem Traefik |
| **Eigener Server mit Docker** | `docker run` oder `docker-compose.yml` / `docker-compose.build.yml` | Docker Engine + Compose |
| **Betrieb ohne Docker (Linux / Windows / macOS)** | Node.js 22 + `npm ci && npm run build && npm start` | Nur Node.js 22+ (keine DB, kein Python) |
| **Lokaler KI-Agent (Claude Desktop / Cursor / Antigravity)** | `npm run mcp:stdio` oder Remote `https://<domain>/mcp` | Node.js 22+ oder laufender Server |

---

## 2. Deployment mit Docker

### 2.1 Hostinger Docker Manager („Compose from URL“)

Die Datei `docker-compose.yml` im Projekt-Hauptordner erfüllt alle Hostinger-Anforderungen:
- vorgebautes öffentliches Multi-Arch-Image (`linux/amd64`, `linux/arm64`) auf GHCR (`ghcr.io/janschachtschabel/facettierte-methodentaxonomie:latest`), ohne Registry-Login direkt pullbar,
- kein `build:` und keine Bind-Mounts auf Repo-Dateien,
- kein `external: true`-Netz (benanntes Standardnetz `fmt-methodendatenbank-web`),
- keine Host-Ports `80`/`443` (HTTPS übernimmt Hostingers Traefik über Labels),
- Datenschutz: Die Datenschutzerklärung sagt zu, dass auch der Reverse Proxy kein Zugriffsprotokoll mit IP-Adressen führt. Traefiks `accessLog` muss deshalb ausgeschaltet bleiben (Standard) oder IP-Adressen auslassen,
- **erster Deploy gelingt komplett ohne Variablen**.

#### Schritt-für-Schritt-Ablauf
1. **Docker Manager → Compose → Compose from URL** öffnen.
2. Repository-URL eingeben:
   ```text
   https://github.com/janschachtschabel/Facettierte-Methodentaxonomie
   ```
3. Vorgeschlagenen Anwendungsnamen übernehmen und **Bereitstellen** klicken.
   *(Hostinger kopiert `.env.example` automatisch als Start-`.env` und startet den Container im Zero-LLM-Modus.)*
4. Projekt öffnen → **Bearbeiten** → `.env` anpassen:
   ```env
   # WICHTIG: Reiner Hostname OHNE https:// und OHNE abschließenden Slash!
   DOMAIN=methoden.deine-domain.de
   ```
   *(Ohne eigene Domain kann der Hostinger-VPS-Hostname `srvNNNNNN.hstgr.cloud` verwendet werden.)*
5. DNS-A-Eintrag der Domain auf die VPS-IP setzen und im Docker Manager erneut **Bereitstellen** klicken. Traefik beantragt automatisch ein Let's-Encrypt-Zertifikat.

#### Diagnose über die Hostinger-Webkonsole (Root-Shell)

```bash
# Echte Fehlermeldung bei fehlgeschlagenem Deploy anzeigen:
cat /docker/<projektname>/.build.log

# Compose-Konfiguration prüfen:
cd /docker/<projektname> && docker compose config -q && echo CONFIG-OK

# Container-Logs der FMT-App (inkl. DOMAIN-Prüfung & Engine-Status):
docker logs <projektname>-fmt-1 --tail 80

# Traefik-Logs bei Zertifikats- oder Hostname-Problemen:
docker logs $(docker ps -q --filter name=traefik) --tail 40 2>&1

# Healthcheck im Container prüfen:
docker exec <projektname>-fmt-1 node -e "fetch('http://127.0.0.1:8080/api/meta').then(r=>r.text()).then(console.log)"
```

> **Typischer Fehler bei `DOMAIN`:** Steht versehentlich `DOMAIN=https://methoden.example.de` in `.env`, bricht die Anwendung beim Start gezielt mit einer klaren Fehlermeldung ab (`Exit 1`), statt still einen Traefik-`404`-Fehler mit Default-Zertifikat zu erzeugen. Einfach `https://` entfernen und neu bereitstellen.

### 2.2 Eigener Server mit Docker (ohne Hostinger-Traefik)

Direkt per `docker run` auf Port `8080`:

```bash
docker run -d \
  --name fmt-methodendatenbank \
  -p 8080:8080 \
  -e TRUST_PROXY=1 \
  -e CORS_ORIGIN=* \
  -v fmt-models:/app/models \
  --restart unless-stopped \
  ghcr.io/janschachtschabel/facettierte-methodentaxonomie:latest
```

Oder lokal aus dem Quellcode bauen:

```bash
docker compose -f docker-compose.build.yml up --build -d
```

#### Betrieb hinter eigenem Nginx oder Caddy
- Container intern auf `127.0.0.1:8080` binden (`-p 127.0.0.1:8080:8080`).
- `TRUST_PROXY=1` setzen (bei genau **einem** Reverse Proxy vor Node.js).
- Für MCP Streamable HTTP (`/mcp`) Proxy-Buffering deaktivieren (`proxy_buffering off;` in Nginx), damit Streaming-Antworten verzögerungsfrei ankommen.

---

## 3. Installation & Betrieb ohne Docker (Node.js 22+)

### 3.1 Lokale Installation (Linux, macOS, Windows)

```bash
git clone https://github.com/janschachtschabel/Facettierte-Methodentaxonomie.git
cd Facettierte-Methodentaxonomie

npm ci
npm run build
npm test
npm start
```

Die App liest automatisch eine `.env`-Datei im Projekt-Hauptordner (sofern vorhanden). Umgebungsvariablen der Shell haben Vorrang.

**Windows PowerShell Beispiel:**
```powershell
$env:PORT = '8080'
$env:HOST = '127.0.0.1'
npm start
```

### 3.2 Dauerbetrieb unter Linux mit `systemd` (ohne Docker)

Beispiel `/etc/systemd/system/fmt-methodendatenbank.service`:

```ini
[Unit]
Description=FMT Methodendatenbank (Web, REST API & MCP)
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/fmt-methodendatenbank
EnvironmentFile=-/opt/fmt-methodendatenbank/.env
Environment=NODE_ENV=production
Environment=PORT=8080
Environment=HOST=127.0.0.1
Environment=TRUST_PROXY=1
ExecStart=/usr/bin/node /opt/fmt-methodendatenbank/apps/server/dist/index.js
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now fmt-methodendatenbank
sudo systemctl status fmt-methodendatenbank
```

---

## 4. Die drei KI- & Klassifikations-Modi im Detail

### Modus A: Zero-LLM-Modus (Standard, 0 €)
- Aktiv, solange `LLM_API_KEY` leer ist.
- Alle Kernfunktionen laufen deterministisch in **< 5 ms**: Suche, 5-Stufen-Zuordnung, 13-Regeln-Validator, Binnendifferenzierungsmatrix, Freitext-Klassifikation (`POST /api/classify`), Szenario-Vorfilterung (`POST /api/plan`), 7 druckfertige Material-Vorlagen, die Suche nach Lernhandlung, die Prüfungen und alle neun MCP-Werkzeuge.
- Komplexe Endpunkte (`POST /api/plan`, `POST /api/assistant/briefing`, MCP `plan_scenario` / `elaborate_plan`) liefern ein fertiges **`llmBriefing`** (`systemPrompt`, `userPrompt`, Katalogfakten, Leitplanken) mit, das der Endnutzer direkt in seinem eigenen LLM weiterverarbeitet.

- **Phasentexte ohne LLM:** Mit geladenem Phasentext-Modell (`FMT_PHASENTEXT_REPO`, im Docker-Image voreingestellt) schreibt ein kleines Modell auf dem Server im letzten Baukastenschritt den Ablauf jeder Phase zum Thema und zum Material, rund 2 s je Phase auf der CPU (`POST /api/assistant/phasentexte` mit Fortschritt, `POST /api/assistant/elaborate` mit `mode: "modell"`, MCP `elaborate_plan` mit `phasentextModell: true`). Es kostet nichts je Aufruf, die Texte sind aber schlichter als die eines LLM. In der App ist es der Hauptknopf, die KI ist ein Zusatz.

### Modus B: Eigene OpenAI-kompatible KI in den App-Einstellungen (`⚙ KI-Einstellungen`)
Auch wenn auf dem Server **kein** `LLM_API_KEY` gesetzt ist, kann jede:r Nutzer:in oben rechts über **`⚙ KI-Einstellungen`** eine eigene OpenAI-kompatible Anbindung eintragen:
- **Vorkonfigurierte Anbieter:** OpenAI, Google Gemini, Mistral AI (EU), OpenRouter, GWDG Academic Cloud / SAIA, Groq, **Ollama (lokal)**, **LM Studio (lokal)** sowie **beliebige eigene `/v1`-Endpunkte** (z. B. Hochschul-LiteLLM, vLLM, OpenWebUI).
- **Zwei sichere Verbindungswege:**
  1. **Direkt aus dem Browser (Standard für eigene & lokale Endpunkte):** Der FMT-Server liefert in `< 2 ms` das vorab gefilterte Prompt-Paket über `/api/assistant/briefing`; der Browser sendet den OpenAI-Call direkt an die eingetragene Base-URL. Der API-Key erreicht den FMT-Server nie (kein SSRF-Risiko), und **lokales Ollama/LM Studio funktioniert sogar gegen eine remote gehostete FMT-Instanz**.
     - *Tipp für lokales Ollama:* `OLLAMA_ORIGINS=*` setzen, damit der Browser per CORS auf `http://localhost:11434/v1` zugreifen darf.
     - *Tipp für LM Studio:* Im Local-Server-Tab **Enable CORS** aktivieren.
  2. **Über Server-Proxy (Allowlist):** Für die freigegebenen öffentlichen Provider (`openai`, `gemini`, `mistral`, `openrouter`, `groq`, `academiccloud`, `deepseek`, `together`) – verhindert CORS-Probleme bei Anbietern ohne Browser-CORS-Header.
- **Speicherung:** Standardmäßig nur im `sessionStorage` des aktuellen Browser-Tabs; optional per Checkbox dauerhaft im `localStorage` des eigenen Browsers. Inklusive **`🔌 Verbindung testen`**-Button.

### Modus C: Optionales Server-LLM über Umgebungsvariablen
Wenn du als Betreiber allen Nutzern standardmäßig ein zentrales Modell bereitstellen möchtest, setze in `.env`:

```env
LLM_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-6-luna
LLM_API_KEY=sk-...
```

Andere OpenAI-kompatible Server-Beispiele:
- **Mistral (EU):** `LLM_BASE_URL=https://api.mistral.ai/v1`, `LLM_MODEL=mistral-small-latest`
- **GWDG Academic Cloud (SAIA):** `LLM_BASE_URL=https://chat-ai.academiccloud.de/v1`, `LLM_MODEL=meta-llama-3.1-8b-instruct`
- **Google Gemini:** `LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai`, `LLM_MODEL=gemini-2.5-flash`
- **Lokales Ollama am Server:** `LLM_BASE_URL=http://127.0.0.1:11434/v1`, `LLM_MODEL=qwen2.5:14b`, `LLM_API_KEY=ollama`

---

## 5. Optionales lokales Model2Vec-Embedding (`m2v-qwen3-4b-256-edu`)

Für eine noch stärkere rein semantische Freitext-zu-Filter-Klassifikation ohne LLM kann das statische deutsche Bildungs-Embedding **`JanSchachtschabel/m2v-qwen3-4b-256-edu`** (Apache-2.0, ~255 MB, reines Node.js ohne Python/ONNX) einmalig geladen werden:

- **Ohne Docker:**
  ```bash
  npm run download:m2v
  npm start
  ```
- **Mit Docker (bleibt im Volume `fmt-models` erhalten):**
  ```bash
  docker compose exec fmt node scripts/download-m2v.mjs
  docker compose restart fmt
  ```
- **Abschalten trotz vorhandenem Ordner:** `FMT_M2V_MODEL_DIR=none` setzen (fällt auf das 0-MB-Standardmodell `hybrid-bm25-trigram` zurück).

---

## 6. Vollständige Referenz aller Umgebungsvariablen

| Variable | Typ / Werte | Default | Gültig in | Wirkung |
|---|---|---|---|---|
| `PORT` | Integer | `8080` | Server / Build-Compose | HTTP-Port des Fastify-Servers |
| `HOST` | IP / Hostname | `0.0.0.0` | Server | Bind-Interface (`127.0.0.1` für nur lokal) |
| `TRUST_PROXY` | `0`, `false`, `1`, `2`, `true` | `0` (`1` in `docker-compose.yml`) | Server | Vertraute Proxy-Hops für `X-Forwarded-For` & Rate-Limiting |
| `CORS_ORIGIN` | `*` oder CSV-Liste | `*` | Server | Erlaubte CORS-Origins |
| `DOMAIN` | Reiner Hostname (ohne `https://`) | *(leer)* | Server + Hostinger-Compose | Hostname für Traefik-Router & Let's Encrypt; wird beim Start strikt validiert |
| `HOST_PORT` | Integer | `8120` | `docker-compose.yml` | Konfigurierbarer Host-Port auf dem VPS (`http://<VPS-IP>:8120`), kollisionsfrei neben 80/443/8080 |
| `HOST_BIND` | IP-Adresse | `0.0.0.0` | `docker-compose.yml` | Bind-Adresse des Host-Ports (`127.0.0.1` für reinen Traefik-HTTPS-Zugriff ohne direkten HTTP-Port) |
| `FMT_IMAGE` | Docker-Image-Tag | `ghcr.io/janschachtschabel/facettierte-methodentaxonomie:latest` | `docker-compose.yml` | Image-Quelle (GHCR Standard oder Docker Hub) |
| `TRAEFIK_NETWORK` | Netzwerkname | `fmt-methodendatenbank-web` | `docker-compose.yml` | Name des benannten Docker-Standardnetzes |
| `TRAEFIK_ENTRYPOINT` | Traefik-Entrypoint | `websecure` | `docker-compose.yml` | HTTPS-Entrypoint auf dem VPS |
| `TRAEFIK_CERTRESOLVER` | Traefik-Resolver | `letsencrypt` | `docker-compose.yml` | ACME-Certresolver auf dem VPS |
| `LLM_API_KEY` | String / `none` / `off` | *(leer)* | Server | Aktiviert Server-LLM (opt-in); `none`/`off` deaktiviert jedes Server-LLM |
| `LLM_BASE_URL` | HTTPS/HTTP URL | `https://api.openai.com/v1` | Server | OpenAI-kompatible Basis-URL |
| `LLM_MODEL` | Modellname | `gpt-6-luna` | Server | Standardmodell für Server-LLM |
| `LLM_USE_OPENAI_ENV` | `true` / `false` | `false` | Server | Erlaubt bei `true` die Übernahme von OS-`OPENAI_API_KEY` für `*.openai.com` |
| `OPENAI_API_KEY` | String | *(leer)* | Server | Nur aktiv bei `LLM_USE_OPENAI_ENV=true` |
| `LLM_REASONING_EFFORT` | `low` / `medium` / `high` | `low` | Server | Parameter für OpenAI GPT-5/GPT-6/o-Serie |
| `LLM_ALLOW_BYOK` | `true` / `false` | `true` | Server | Aktiviert/deaktiviert Server-Proxy-BYOK (Allowlist) |
| `LLM_RATE_LIMIT_PER_MIN` | Integer | `20` | Server | Rate-Limit pro IP und Minute auf `/api/assistant/*`; `mode: "schnell"` zählt getrennt nach `API_RATE_LIMIT_PER_MIN` |
| `API_RATE_LIMIT_PER_MIN` | Integer | `300` | Server | Rate-Limit pro IP und Minute auf die Rechen-Endpunkte ohne LLM (`/api/match`, `/plan`, `/adapt`, `/api/search`, `/api/checks/*` …) |
| `LLM_TIMEOUT_MS` | Integer (ms) | `90000` | Server | Timeout für LLM-Upstream-Anfragen |
| `LLM_CACHE_MAX` | Integer | `500` | Server | Maximale LRU-Cache-Größe für Server-LLM-Antworten |
| `LLM_CACHE_TTL_MS` | Integer (ms) | `3600000` | Server | Cache-Lebensdauer in ms (1 Stunde) |
| `FMT_PHASENTEXT_REPO` | Hugging-Face-Repository oder leer | lokal leer, Docker `JanSchachtschabel/fmt-phasentext-mt5-small-de` | Server | Lädt das kleine Phasentext-Modell (ONNX fp32, ca. 395 MB, ca. 0,5 GB RAM) beim Start im Hintergrund; leer: kein Download |
| `FMT_PHASENTEXT_REVISION` | Commit oder Branch | lokal `main`, Docker `56f4626d…` | Server | Fassung des Phasentext-Modells; jede Fassung bekommt im Volume einen eigenen Ordner |
| `FMT_PHASENTEXT_DIR` | Pfad oder `none` | `./models/phasentext/<repo>-<fassung>` | Server | Ordner des Phasentext-Modells; `none` schaltet es ab |
| `FMT_PHASENTEXT_TOKEN` | String | *(leer, sonst `HF_TOKEN`)* | Server | Nur für ein privates Repository |
| `FMT_PHASENTEXT_THREADS` | Integer | Laufzeit-Standard | Server | CPU-Threads je Phase (gemessen: 4 Threads, 1,7 s je Phase) |
| `FMT_M2V_MODEL_DIR` | Pfad oder `none` | `./models/m2v-qwen3-4b-256-edu` | Server + `download-m2v.mjs` | Speicherort für optionales Model2Vec-Modell |
| `FMT_DATA_DIR` | Pfad | `<repo>/dist-data` | Server + `mcp:stdio` | Pfad zu den gebauten Katalog-Artefakten |
| `FMT_WEB_DIR` | Pfad | `<repo>/apps/web/dist` | Server | Pfad zur gebauten Web-App |

---

## 7. Praxisbeispiele: REST-API & MCP

### REST-Endpunkte und Suche nach Lernhandlung (`POST /api/search`)

Alle Endpunkte stehen ohne Versionsnummer unter `/api`; `GET /api/openapi` beschreibt sie. Frühere Pfade unter `/api/v1` und `/api/v3` antworten weiter, mit `Deprecation: true` und `Link` auf den neuen Pfad (Tabelle: [docs/api/weiterleitungen.md](api/weiterleitungen.md)).

| Endpunkt | Zweck |
|---|---|
| `GET /api/stundenmerkmale` | Merkmalsblatt für Sprachmodelle: neun Kernmerkmale der Ablaufwahl und didaktischer Ansatz mit allen Werten |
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

Die Antwort der Suche nennt `ergebnis` (`liste` oder `rueckfrage`), je Methode `klasse`, `achsen`, `datengrundlage`, `offen` und Nachweise, dazu `naechste_frage`, `zusagegrenzen` und `katalogstand`. Alle Katalogaussagen sind ungeprüft; die Antwort sagt nichts über einzelne Lernende.

Beim Betrieb hinter einem Proxy: Das Bündel `/api/bundle?v=<sha256>` (gut 2 MB) trägt `Cache-Control: public, max-age=31536000, immutable`; `/api/bundle/version` und `/api/bundle` ohne `v` tragen `no-cache`. Ein vorgeschalteter Cache darf diese Header nicht überschreiben.

### Schnelle Zero-LLM-Vorfilterung inkl. `llmBriefing` (`POST /api/plan`)

```bash
curl -s -X POST http://localhost:8080/api/plan \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Kooperatives Lernen 2 x 45 Minuten in der 7. Klasse, mehrere DaZ-Kinder, Thema Nachhaltigkeit bei Lebensmitteln",
    "includeWloOer": false
  }'
```

Liefert in `< 5 ms` (mit Model2Vec ~30–45 ms):
- `erkannteKriterien` (`zeitMin: 90`, `bildungsstufe: "sek1"`, `ansatz: ["kooperativ"]`),
- `erkannteMatrixSignale` (DaZ → `sprachkompetenz-gering`),
- `pruefung` (`gueltig: true` über alle 13 Regeln),
- `thematischeTabelle` (deterministische Basistabelle),
- `llmBriefing` (`systemPrompt` + `userPrompt` inkl. vorselektierter FMT-Methodendaten & 4 Leitplanken für das Enduser-LLM).

### WLO-Inhalte je Phase (`wlo`)

Mit `"wlo": true` oder `"wlo": { "proPhase": n }` (Voreinstellung 1, höchstens 6; ohne Angabe aus) sucht `/plan` (ebenso `plan_scenario`) auf WirLernenOnline und hängt an jede Zeile von `methodenDetails` das Feld `wloTreffer` im Kachel-Format (`id`, `titel`, `beschreibung`, `vorschaubild`, `schlagworte`, `inhaltstyp`, `fach`, `bildungsstufe`, `lizenz`, `wwwurl`, `quelle`). `true` wählt je Phase kein, ein oder zwei Materialien aus und arbeitet sie in den Plan ein (leere Phasen nennen `wloGrund`), `proPhase` gibt für jede Phase bis zu n Treffer. Der Block `wlo` nennt `quelle`, `einordnung` und `suchangaben`. Der Server braucht dafür ausgehenden HTTPS-Zugang zu `redaktion.openeduhub.net`; ohne ihn (oder bei Zeitüberschreitung: 9 s je Suche, 15 s gesamt, höchstens acht Suchen gleichzeitig) kommt der Plan trotzdem, mit `wlo.fehler` statt Treffern. Die Antwort dauert mit `wlo` einige Sekunden statt Millisekunden. Das Schema steht in `GET /api/openapi` (`WloKachel`, `WloPlanBlock`).

```bash
curl -s -X POST http://localhost:8080/api/plan \
  -H "Content-Type: application/json" \
  -d '{"text":"Mathematik Klasse 6, Bruchrechnung, 45 Minuten","wlo":true}'
```

### Hybride Freitext-Klassifikation (`POST /api/classify`)

```bash
curl -s -X POST http://localhost:8080/api/classify \
  -H "Content-Type: application/json" \
  -d '{"text":"Doppelstunde 2 x 45 min, forschendes Lernen, wenig Vorwissen, ohne Internet, ADHS in der Klasse"}'
```

### Vorab gefiltertes Prompt-Paket für das eigene LLM (`POST /api/assistant/briefing`)

Unterstützte Werte für `task`: `translate`, `elaborate`, `differentiate`, `material`.

```bash
curl -s -X POST http://localhost:8080/api/assistant/briefing \
  -H "Content-Type: application/json" \
  -d '{
    "task": "material",
    "payload": {
      "baustein": "abrufquiz",
      "fach": "Physik",
      "thema": "Dichte von Stoffen",
      "materialTyp": "quiz"
    }
  }'
```

### Die MCP-Werkzeuge (`/mcp` & `stdio`)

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

Ressourcen: `fmt://catalog/summary`, `fmt://method/{kennung}`, `fmt://vocab/{id}`, `fmt://facets`, `fmt://differentiation/options`. Prompts: `design_learning_scenario`, `adapt_lesson_differentiation`, `audit_lesson_plan`.

Was die Planungswerkzeuge als Ablauf liefern (`plan_scenario`, `elaborate_plan`, `differentiate_plan`), ist eine ungeprüfte Ablaufvorlage (Regel K9, Feld `ablaufvorlage`, ebenso in den REST-Antworten von `/api/match` im Modus `ablauf`, `/api/plan`, `/api/assistant/elaborate` und `/api/adapt`).

**Fehler:** Ein unbekannter Wert in einem Codefeld ergibt `isError: true` mit `{ fehler, feld, eingabe, vorschlaege }` (höchstens drei Vorschläge). Eigene Fehler der Werkzeuge tragen denselben deutschen Text wie REST (HTTP 400 `{ fehler, erlaubt? }`). Fehler aus der Schemaprüfung des MCP-SDK (z. B. `plan_scenario { umfang: "lang" }`) kommen als englischer SDK-Text („MCP error -32602: Input validation error …“), ebenfalls mit `isError: true`.

Frühere Werkzeugnamen und ihre neuen Aufrufe: [docs/api/weiterleitungen.md](api/weiterleitungen.md).
