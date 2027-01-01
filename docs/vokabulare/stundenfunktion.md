# Funktion der Stunde im Lernweg

Kennung: `stundenfunktion` · Datei: `dist-data/vocabs/stundenfunktion.ttl` · Abruf in der App: `/vocabs/stundenfunktion.ttl`

An welcher Stelle des Lernwegs steht die Stunde? Szenario-Merkmal der Stunde (Anfragefeld, Kettenfix 2026-12-17): beschreibt die Hauptarbeit der geplanten Stunde, nicht Methoden. Ab drei gesetzten Stundenmerkmalen wählen sie mit Zielart und Lernhandlung die Ablaufkette über eine feste Gewichtstabelle (data/kettenwerte.json). Verwandte Methodenmerkmale stehen als skos:relatedMatch an den Werten.

| Notation | Bezeichnung | Definition | Abbildungen |
|---|---|---|---|
| `einfuehrung` | Einführung | Die Stunde führt hin, weckt Interesse und klärt Vorwissen; der neue Inhalt selbst wird noch nicht erarbeitet. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/lernfunktion/orientierung` |
| `erarbeitung` | Erarbeitung | Neuer Inhalt wird in dieser Stunde erarbeitet, auch wenn es die erste Stunde zum Thema ist. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/lernfunktion/erwerb`<br>`relatedMatch https://w3id.org/szenariobaukasten/vocab/lernfunktion/verstehen` |
| `ueben` | Üben | Bekanntes wird geübt und gefestigt. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/lernfunktion/konsolidierung` |
| `vertiefung` | Vertiefung | Bekanntes wird vertieft, erweitert, überarbeitet oder verbessert. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/lernfunktion/verstehen` |
| `transfer` | Transfer | Bekanntes wird auf eine neue Situation übertragen. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/lernfunktion/problemloesen`<br>`relatedMatch https://w3id.org/szenariobaukasten/vocab/lernfunktion/anwendung` |
| `pruefungsvorbereitung` | Prüfungsvorbereitung | Gezielte Vorbereitung auf eine Prüfung, Klausur oder einen Test. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/lernfunktion/konsolidierung` |
| `diagnose` | Diagnose | Lernstand erheben und daraus Förderung ableiten. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/lernfunktion/diagnose` |

_Erzeugt mit `npm run build:vokabulare`; nicht von Hand ändern._
