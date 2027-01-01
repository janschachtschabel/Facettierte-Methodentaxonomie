# Sozialform der Hauptarbeit

Kennung: `sozialform` · Datei: `dist-data/vocabs/sozialform.ttl` · Abruf in der App: `/vocabs/sozialform.ttl`

In welcher Sozialform läuft die Hauptarbeit in der Stunde? Szenario-Merkmal der Stunde (Anfragefeld, Kettenfix 2026-12-17): beschreibt die Hauptarbeit der geplanten Stunde, nicht Methoden. Ab drei gesetzten Stundenmerkmalen wählen sie mit Zielart und Lernhandlung die Ablaufkette über eine feste Gewichtstabelle (data/kettenwerte.json). Verwandte Methodenmerkmale stehen als skos:relatedMatch an den Werten.

| Notation | Bezeichnung | Definition | Abbildungen |
|---|---|---|---|
| `plenum` | Plenum | Die ganze Lerngruppe arbeitet gemeinsam. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/interaktion/plenum-lehrergeleitet`<br>`relatedMatch https://w3id.org/szenariobaukasten/vocab/interaktion/plenum-lernendengeleitet` |
| `einzeln` | Einzelarbeit | Jede Person arbeitet für sich. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/interaktion/einzel` |
| `partner` | Partnerarbeit | Zu zweit. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/interaktion/partner` |
| `gruppen-gleich` | Gruppenarbeit, gleiche Aufgabe | Alle Gruppen bearbeiten dieselbe Aufgabe. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/interaktion/kleingruppe-unstrukturiert`<br>`relatedMatch https://w3id.org/szenariobaukasten/vocab/interaktion/kleingruppe-kooperativ` |
| `gruppen-arbeitsteilig` | Gruppenarbeit, arbeitsteilig | Gruppen bearbeiten Teilbereiche oder werden zu Expertengruppen. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/interaktion/kleingruppe-kooperativ` |
| `stationen` | Stationen | Arbeit an Stationen oder im Lernzirkel. |  |

_Erzeugt mit `npm run build:vokabulare`; nicht von Hand ändern._
