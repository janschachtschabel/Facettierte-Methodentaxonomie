# Hauptarbeitsform der Stunde

Kennung: `hauptarbeitsform` · Datei: `dist-data/vocabs/hauptarbeitsform.ttl` · Abruf in der App: `/vocabs/hauptarbeitsform.ttl`

Was tun die Lernenden die meiste Zeit? Szenario-Merkmal der Stunde (Anfragefeld, Kettenfix 2026-12-17): beschreibt die Hauptarbeit der geplanten Stunde, nicht Methoden. Ab drei gesetzten Stundenmerkmalen wählen sie mit Zielart und Lernhandlung die Ablaufkette über eine feste Gewichtstabelle (data/kettenwerte.json). Verwandte Methodenmerkmale stehen als skos:relatedMatch an den Werten.

| Notation | Bezeichnung | Definition | Abbildungen |
|---|---|---|---|
| `zuhoeren-erarbeiten` | Zuhören und erarbeiten | Lehrkraft oder Medium bietet Inhalt dar; die Lernenden nehmen auf und erarbeiten ihn im gelenkten Gespräch oder mit Arbeitsblatt, auch fragend-entwickelnd. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/actions/act.listen_watch` |
| `lesen-deuten` | Lesen und deuten | Die Lernenden lesen, analysieren oder interpretieren selbst einen Text, ein Werk oder eine Quelle. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/actions/act.read`<br>`relatedMatch https://w3id.org/szenariobaukasten/vocab/actions/act.analyse` |
| `diskutieren-abwaegen` | Diskutieren und abwägen | Positionen werden ausgetauscht und begründet abgewogen; nicht jedes Unterrichtsgespräch. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/actions/act.justify`<br>`relatedMatch https://w3id.org/szenariobaukasten/vocab/actions/act.judge` |
| `experimentieren` | Experimentieren | Eigene Versuche planen, durchführen, auswerten. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/actions/act.investigate` |
| `erkunden` | Erkunden | Etwas selbst entdecken, beobachten, vor Ort oder am Material erkunden, ohne festen Versuchsplan. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/actions/act.explore`<br>`relatedMatch https://w3id.org/szenariobaukasten/vocab/actions/act.observe` |
| `ueben-anwenden` | Üben und anwenden | Aufgaben bearbeiten, ein Verfahren anwenden und festigen. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/actions/act.execute_procedure` |
| `trainieren` | Trainieren | Körperliches oder sportliches Training, Belastung und Erholung. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/actions/act.perform_movement` |
| `sprechen-ueben` | Sprechen üben | Sprechen in einer (Fremd-)Sprache üben. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/actions/act.communicate` |
| `gestalten-bauen` | Gestalten und bauen | Etwas herstellen, schreiben, gestalten, bauen, programmieren. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/actions/act.create` |
| `spielen-regeln` | Lernspiel | Ein Lernspiel mit Regeln. |  |
| `rollenspiel-planspiel` | Rollenspiel oder Planspiel | Rollen übernehmen, simulieren, Planspiel. |  |
| `recherchieren-praesentieren` | Recherchieren und präsentieren | Selbst recherchieren und die Ergebnisse vorstellen. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/actions/act.present` |
| `austauschen-reflektieren` | Austauschen und reflektieren | Über Erfahrungen, Gefühle oder das eigene Lernen sprechen. | `relatedMatch https://w3id.org/szenariobaukasten/vocab/actions/act.monitor_adjust` |

_Erzeugt mit `npm run build:vokabulare`; nicht von Hand ändern._
