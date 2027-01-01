# Produkt der Stunde

Kennung: `stundenprodukt` · Datei: `dist-data/vocabs/stundenprodukt.ttl` · Abruf in der App: `/vocabs/stundenprodukt.ttl`

Was steht am Ende der Hauptarbeit? Szenario-Merkmal der Stunde (Anfragefeld, Kettenfix 2026-12-17): beschreibt die Hauptarbeit der geplanten Stunde, nicht Methoden. Ab drei gesetzten Stundenmerkmalen wählen sie mit Zielart und Lernhandlung die Ablaufkette über eine feste Gewichtstabelle (data/kettenwerte.json). Verwandte Methodenmerkmale stehen als skos:relatedMatch an den Werten.

| Notation | Bezeichnung | Definition | Abbildungen |
|---|---|---|---|
| `ergebnissicherung` | Ergebnissicherung | Gemeinsam gesicherte Ergebnisse (Tafelbild, Merksatz, Merkblatt, Plakat mit Ergebnissen). |  |
| `loesung` | Lösung | Gelöste Aufgaben oder ein gefundener Lösungsweg. |  |
| `eigenes-werk` | Eigenes Werk | Ein Text, Objekt, Medienprodukt je Person oder Team. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/nachweisform/produkt` |
| `gemeinsames-vorhaben` | Gemeinsames Vorhaben | Ein geplantes oder umgesetztes Projekt mit echtem Nutzen über die Stunde hinaus. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/nachweisform/produkt` |
| `urteil` | Urteil | Eine begründete Position oder Entscheidung. |  |
| `keines` | Kein Produkt | Weder etwas gesichert noch hergestellt (z. B. Training, Spiel, Gespräch ohne Sicherung). |  |

_Erzeugt mit `npm run build:vokabulare`; nicht von Hand ändern._
