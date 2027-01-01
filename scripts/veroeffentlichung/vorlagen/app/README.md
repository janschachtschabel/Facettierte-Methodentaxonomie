# Szenariobaukasten

**Deutsch** · [English](README.en.md)

**Lehr- und Lernszenarien planen, didaktisch begründet.** Der Szenariobaukasten setzt aus einer kurzen Beschreibung
einer Stunde einen Ablauf mit passenden Methoden zusammen, passt ihn an Teilgruppen an und schlägt Material vor.
Grundlage ist ein offener, maschinenlesbarer Methodenkatalog.

- App: https://szenariobaukasten.de/
- Vokabulare (SKOS, Deutsch und Englisch): https://vocabs.szenariobaukasten.de/, Dateien: https://github.com/janschachtschabel/Szenariobaukasten-Vokabulare,
  dauerhafte Adressen unter `https://w3id.org/szenariobaukasten/`
- Autor: Jan Schachtschabel

## Was die App kann

- **Baukasten in fünf Schritten:** Vorhaben beschreiben, Ablauf wählen, Teilgruppen berücksichtigen, Material
  zuordnen, Plan ausarbeiten und exportieren.
- **Ohne Sprachmodell nutzbar:** Merkmale der Stunde, Ablauf, Ansatz und Methoden werden aus Regeln, gewichteten
  Merkmalen und kleinen lokalen Modellen bestimmt. Ein Sprachmodell (OpenAI-kompatibel, auch lokal) ist optional.
- **Katalog:** Methoden, Großformen, didaktische Ansätze, Ablaufmuster, Hilfen und Teilgruppen, jeweils mit ihren
  Merkmalen.
- **Schnittstellen:** REST-API unter `/api`, Linked Data (SKOS, JSON-LD) und ein MCP-Server für KI-Werkzeuge.
- **Material:** Vorschläge aus [WirLernenOnline](https://wirlernenonline.de/) je Phase.

## Schnellstart mit Docker

```bash
docker compose up -d
# danach: http://localhost:8120
```

Die App startet ohne Umgebungsvariablen. Modelle werden beim ersten Start nachgeladen, nicht ins Image gebaut.
Alle Einstellungen stehen in [.env.example](.env.example) und in
[docs/DEPLOYMENT-UND-KONFIGURATION.md](docs/DEPLOYMENT-UND-KONFIGURATION.md).

## Ohne Docker (Node.js 22)

```bash
npm ci
npm run build
npm start          # http://localhost:8080
npm test           # Testsuite
```

## Aufbau

| Ordner | Inhalt |
|---|---|
| `data/` | Taxonomie, Katalog, Gewichte und Abbildungen (Quelle aller Daten) |
| `packages/fmt-core/` | Kern: Laden, Suche, Wahl von Ablauf, Ansatz und Methoden, Planung |
| `apps/server/` | Server mit REST-API, Linked Data und MCP |
| `apps/web/` | Oberfläche |
| `docs/vokabulare/` | Übersicht aller Vokabulare |
| `scripts/` | Bau- und Prüfskripte |

## Lizenzen

- Quellcode: [Apache License 2.0](LICENSE)
- Inhalte, Daten, Vokabulare und Grafiken: [CC BY 4.0](LICENSE-CONTENT.md), Rechteinhaber Jan Schachtschabel
- Übernommene OpenEduHub-Vokabulare: CC0 1.0
- Schriften: SIL Open Font License 1.1 (über `@fontsource`)

Bitte so nennen: „Szenariobaukasten, Jan Schachtschabel, https://szenariobaukasten.de/“. Zitierangabe siehe
[CITATION.cff](CITATION.cff).

## Einsatz von KI

Teile des Quellcodes, der Datenpflege und die englischen Übersetzungen sind mit Hilfe von KI-Sprachmodellen
entstanden und wurden geprüft, aber nicht jede Angabe wurde von Menschen einzeln kontrolliert. Maßgeblich ist die
deutsche Fassung.

## Entwicklung

Dieses Repository wird aus dem Entwicklungs-Repository erzeugt. Fehler und Vorschläge bitte als Issue melden.
