# Liest ein einziger Auftrag so gut wie die getrennten? (26.12.2026, Messplan)

Bisher gemessen sind getrennte Leseaufträge: einer für die neun Merkmale (`D2.jsonl`), einer für den Ansatz (`AH.jsonl`). Die App stellt beides in einem Auftrag, zusammen mit den
übrigen Angaben der Anfrage. Hier wird geprüft, was dabei verloren geht.

- `alt.txt`: Auftrag der App bis PR 133. Er verlangt nur die Zielart und lässt die übrigen Merkmale weg, wenn der Text sie nicht nennt.
- `neu.txt`: Auftrag mit Merkmalsblatt.
- **Fälle:** 200 der 400 Entwicklungsfälle (WLO), Zufallsauswahl mit Seed 741. Keine Testfälle.
- **Leser:** Haiku 5.5, ein Text je Aufruf wie in der App, Antwort als JSON-Objekt.
- **Verglichen wird, vorab festgelegt:** Anteil passender Ketten und passender Ansätze (einer von zweien) mit GeistBERT je zur Hälfte, gegen Opus als Maßstab, für `alt`, `neu` und
  die getrennten Aufträge an denselben Fällen; dazu der Anteil ungültiger Werte und wie viele der neun Merkmale gesetzt sind.
- **Auswertung:** `scripts/kettenfix/vergleich/ein_auftrag.py`, geschrieben und mit umgeformten getrennten Lesungen geprüft, bevor die Antworten vorlagen. Einschränkung: Die getrennten
  Aufträge lasen 20 Texte je Aufruf, die App-Aufträge einen.
- **Regel:** Liegt `neu` bei den Ketten gesichert unter den getrennten Aufträgen, teilt die App den Auftrag in zwei Aufrufe. Sonst bleibt es bei einem.

## Ergebnis (26.12.2026, 200 Fälle)

| Leser, je zur Hälfte mit GeistBERT | passende Kette, % | einer von zwei Ansätzen passt, % | gesetzte der neun Merkmale |
|---|---:|---:|---:|
| nur GeistBERT | 86,0 (81,0 bis 90,5) | 85,0 (80,0 bis 89,5) | alle |
| ein Auftrag, alt | 89,0 (84,5 bis 93,5) | 82,5 (77,0 bis 87,5) | 6,38 |
| ein Auftrag, neu | 87,5 (83,0 bis 92,0) | 89,0 (84,5 bis 93,0) | 8,41 |
| zwei getrennte Aufträge | 86,5 (81,5 bis 91,0) | 91,5 (87,5 bis 95,5) | 9,0 |

- **Es bleibt bei einem Auftrag.** Bei den Ketten liegt `neu` nicht unter den getrennten Aufträgen: Unterschied 1,0 (−3,5 bis 6,0) Punkte, beim Ansatz −2,5 (−6,5 bis 1,5), beides nicht gesichert.
- Gegen `alt` gewinnt `neu` beim Ansatz 6,5 (1,0 bis 12,0) Punkte. Bei den Ketten ist kein Unterschied gesichert: −1,5 (−5,0 bis 2,0).
- Mindestens ein ungültiger Wert steht in 13,5 (9,0 bis 18,5) % der Antworten auf `alt` und 16,0 (11,5 bis 21,0) % auf `neu`. Unbekannte Felder sind darin nicht enthalten. Kein Wert davon kostet die ganze Antwort.

## Dabei gefunden: Das Modell legte die Kette selbst fest

Der Auftrag erlaubt `zieltyp` nur, wenn der Text ausdrücklich eine Kette wünscht. Haiku setzte das Feld in 61 (`alt`) und 70 (`neu`) von 200 Fällen. Die App nahm es als Wahl,
und die Merkmale zählten nicht mehr. Diese Auswertung war nicht vorab geplant. In keinem dieser 131 Fälle nennt der Text die Kette
(`kette_genannt.mts`, Ergebnis in `KG-TA.jsonl` und `KG-TN.jsonl`).

| Auftrag | Kette aus den Merkmalen, % | mit Vorrang der genannten Kette, % | Unterschied |
|---|---:|---:|---:|
| alt | 89,0 (84,5 bis 93,5) | 82,0 (76,5 bis 87,5) | −7,0 (−11,5 bis −3,0) |
| neu | 87,5 (83,0 bis 92,0) | 74,5 (68,5 bis 80,0) | −13,0 (−18,0 bis −8,5) |

Wo Haiku eine Kette nannte, passte sie bei `neu` in 58,6 (47,1 bis 70,0) % der Fälle, die aus den Merkmalen in 95,7 (90,0 bis 100,0) %.

**Folge in der App:** Eine Kette des Sprachmodells zählt nur noch, wenn der Text sie selbst nennt (Modellname wie 5E oder Siebensprung, oder „Ablauf“ beziehungsweise „Kette“ mit dem Namen,
`nenntAblauf` in `packages/fmt-core/src/zielart.ts`). Sonst wählen die Merkmale. Über API und MCP bleibt `zieltyp` eine Wahl der Nutzenden; die Feldbeschreibung warnt davor, und
`weitereKetten` nennt dann zuerst den Ablauf, der nach den Merkmalen besser passt.

**Nicht betroffen** sind die früheren Messungen der Kettenwahl: Sie rechneten nur mit den Merkmalen. In der App lag der Weg mit Sprachmodell deshalb unter diesen Zahlen.

## Nachtrag: ein Auftrag mit direkter Kettennennung (26.12.2026, Messplan vor den Antworten)

Jan hat entschieden (26.12.2026, 23:06): Die Merkmale wählen den Ablauf, eine abweichende direkte Nennung des Sprachmodells steht als zweiter Ablauf daneben. Gemessen war die
direkte Nennung bisher mit einem eigenen Auftrag (`../../kettenfix/parameterlisten/DIREKTE-KETTE.md`). Die App fragt sie im selben Auftrag ab.

- `kette.txt`: Auftrag der App mit dem Feld `kettennennung` und der Schrittfolge jeder Kette, rund ein Fünftel länger als `neu.txt`.
- **Fälle und Leser:** dieselben 200 Entwicklungsfälle, Haiku 5.5, Aufwand low, ein Text je Aufruf, wie TA und TN. Antworten in `TKN.jsonl`.
- **Vorab festgelegt:** Anteil passender Ketten aus den Merkmalen und passender Ansätze, `kette` gegen `neu`; dazu der Anteil der Fälle, in denen einer der beiden angebotenen Abläufe
  passt (Merkmale zuerst, abweichende Nennung an zweiter Stelle), gegen die zwei besten der Tabelle. Maßstab ist Opus (`K.jsonl`).
- **Regel:** Liest der Auftrag die Kette aus den Merkmalen oder den Ansatz gesichert schlechter als `neu`, fragt die App die Nennung in einem eigenen Aufruf ab. Liegt einer von
  beiden Abläufen mit der Nennung gesichert unter den zwei besten der Tabelle, bietet die App bei Haiku weiter die zweitbeste Kette der Tabelle an. Sonst bleibt es beim Einbau.
- **Auswertung:** `scripts/kettenfix/vergleich/ein_auftrag.py`, liest `TKN.jsonl` mit, wenn die Datei da ist.

### Ergebnis (26.12.2026, 200 Fälle)

| je zur Hälfte mit GeistBERT | `neu` | `kette` | Unterschied |
|---|---:|---:|---:|
| Kette aus den Merkmalen passt, % | 87,5 | 86,5 | −1,0 (−5,5 bis 3,5) |
| einer von zwei Ansätzen passt, % | 89,0 | 87,0 | −2,0 (−6,5 bis 2,5) |
| gesetzte der neun Merkmale | 8,41 | 8,46 | |

- **Es bleibt beim Einbau in einem Auftrag.** Kein Unterschied ist gesichert. Ein Verlust von wenigen Punkten ist mit 200 Fällen aber auch nicht ausgeschlossen.
- **Der zweite Ablauf ist mit Haiku so gut wie die zweitbeste Kette der Tabelle, nicht besser:** Einer von beiden passt in 95,0 % statt 95,5 % (−0,5; −2,5 bis 1,5). Haiku nannte in 189 Fällen
  eine Kette, 82-mal eine andere als die Merkmale. Die genannte allein passt in 77,0 %. Einen Gewinn verspricht die Nennung nur mit stärkeren Modellen (Sonnet mit eigenem Auftrag 98,0 %).
- Haiku setzt `zieltyp` seltener ungefragt, 43- statt 70-mal. Das ändert in der App nichts, weil eine solche Angabe seit PR 135 nur zählt, wenn der Text die Kette nennt.
