# Einflussanalyse: Messplan (festgelegt vor der Rechnung, 2026-12-25)

**Ziel:** Für jeden Anfrageparameter angeben, wie stark er die Wahl der Kette und der Methoden bestimmt, getrennt für synthetische und echte Fälle, nachrechenbar für das Taxonomie-Paper.

**Rahmen:** Nur vorhandene Daten, keine neue Beschriftung. Keine Texte, keine Fallzeilen der Abläufe im Repo, nur Summenwerte und Prüfsummen. Ergebnisse in `evaluation/einfluss/`, Bericht in `docs/qualitaet/`.

## Fragen
1. Was sagt ein Parameter über die Kette und über die Methoden aus (Zusammenhang in den Daten)?
2. Was bewirkt er in der App (Eingriff: weglassen, vertauschen)?
3. Hält die Rangfolge, wenn Kette und Merkmale nicht vom selben Modell stammen?

## Daten
| Satz | Fälle | Merkmale von | Kette von |
|---|---|---|---|
| synth | Abläufe ohne Kita (u-B2 bis u-B7), Training und zurückgehaltene getrennt | Sonnet | Sonnet |
| wlo-praxis | 2.028 echte Einträge (x-) | Sonnet | Sonnet |
| wlo-gold | 470 echte Pläne (w, p, f) | Haiku (Rahmen: Fable) | Fable, unabhängig |

Kita (4.977) ist nicht im Hauptsatz, weil Stufe und Profil dort leer sind; Gegenrechnung mit Kita.
Methoden: Vereinigung aus `ablaeufe-stellen` (Passung ab 6) und `sichere-zuordnungen`; echt: `wlo-stellen` (Passung ab 6). Fälle ohne Methode entfallen. Unabhängige Methodenurteile gibt es nur im Methoden-Gold (60 Szenarien).

## Parameter
Ziel: zielart, handlung. Verlauf: ausgangspunkt, arbeitsgegenstand, hauptarbeitsform, stundenprodukt, stundenfunktion, sozialform, vorlauf. Rahmen: bildungsstufe, fachbereich, planungsprofil. Die sechs Merkmale aus der Nacht zum 26.12. kommen mit demselben Skript dazu.

## Maße
- **Erklärter Anteil:** Anteil der Streuung (Brier-Maß) der Zielgröße, den ein lineares Modell auf nicht gelernten Fällen erklärt. Lineares Modell mit Ridge (λ = 5), geschlossen lösbar, deshalb sind alle 4.096 Merkmalskombinationen exakt berechenbar. Gegenrechnung mit λ = 1 und 20.
- **Anteil je Parameter:** Shapley-Wert über alle Kombinationen (teilt Überlappung gerecht auf), dazu „allein“ und „zuletzt hinzu“ (Verlust beim Weglassen).
- **Trefferquote:** passende Kette (beste oder ebenfalls passende) einer logistischen Regression: allein, weggelassen, je Gruppe.
- **Unsicherheit:** 95-%-Bereich aus 200 Bootstrap-Ziehungen über Fälle (synthetisch 100).
- synth: gelernt auf Training, gemessen auf zurückgehaltenen Abläufen. Echte Sätze: 5-fach-Kreuzvalidierung.
- **Eingriff in der App (wlo-gold):** alle bekannten Felder gesetzt, je Feld (a) weglassen, (b) durch den Wert eines zufälligen anderen Falls ersetzen. Gezählt: andere Kette, andere Methoden je Schritt, zusätzlich mit fester Kette (direkter Einfluss auf die Methoden).

## Regeln
- Hauptaussage ist die Shapley-Rangfolge mit λ = 5. Ein Parameter gilt nur dann als wichtiger als ein anderer, wenn der Bereich der Differenz die Null ausschließt.
- „Gestützt“ heißt ein Einfluss, wenn er in synth und wlo-gold über null liegt. Unterschiede zwischen den Sätzen werden berichtet, nicht geglättet.
- **Prüfung auf gemeinsamen Blick:** Auf denselben Gold-Fällen Merkmale von Haiku einmal gegen die Kette von Haiku, einmal gegen die von Fable. Der Abstand schätzt, wie viel Zusammenhang nur daher rührt, dass ein Modell beides vergibt.
- Kein nachträgliches Ändern von Schwellen; Zusatzrechnungen heißen so.

## Bekannte Grenzen
- Zielart steht in der Kettendefinition (`data/ketten.json`), der Zusammenhang ist teils Definition. Ebenso Sozialform und Methoden wie Partnerarbeit.
- Stufen sind in synth gleich verteilt erzeugt, das entspricht keiner echten Häufigkeit.
- Unsicher gelesene Merkmale wirken schwächer, als sie sind; Kappa steht deshalb neben jedem Wert.
- Zusammenhang ist keine Ursache. Nur der Eingriff in der App misst Wirkung, und zwar die der App.
- Eine fehlende Methode in den Abläufen heißt nicht, dass sie nicht vorkommt.

## Schritte
- [x] `scripts/einfluss/shapley.py` mit Tests (bekannte Lösung, Summe der Anteile, Rauschmerkmal nahe null)
- [x] `scripts/einfluss/daten.py` und `zusammenhang.py` (Kette und Methoden)
- [x] `scripts/einfluss/eingriff.mts` und `eingriff.py`
- [x] Bericht, Prüfsummen, Aufruf zum Nachrechnen; CI führt die Tests aus

## Änderungen nach Beginn der Rechnung
- **Bereiche (25.12., nach dem ersten Lauf):** Die reinen Bootstrap-Quantile lagen systematisch unter den Punktwerten, weil jede Ziehung nur rund 63 % verschiedene Fälle zum Lernen enthält. Verwendet wird die Streuung der Ziehungen um ihren Mittelwert, angelegt am Punktwert. Punktwerte und Rangfolge ändern sich dadurch nicht.
- **Verteilungen (25.12., Wunsch von Jan):** beschreibender Teil über Ketten, Methoden, Phasenzahl, Stufen, Fächer, Handlungen, Hilfen, Ansätze und Passung (`scripts/einfluss/verteilung.py`).

## Ergänzung: sechs weitere Merkmale (festgelegt vor dieser Rechnung, 25.12.)
- **Merkmale:** lernzielniveau, weltbezug, repraesentation, vorwissen, ansatz, anleitung, von Sonnet 5.6 aus den Kurzanfragen aller 34.689 Abläufe gelesen (Auftrag und Protokoll: PR 114). Weltbezug, Repräsentation und Ansatz tragen mehrere Werte, je Wert eine Spalte. Ohne Angabe keine Spalte, wie bisher.
- **Fragen:** (1) Shapley-Werte aller 18 Parameter für Kette und Methoden (synth, ohne Kita). (2) Was bringen die sechs zusammen und einzeln, wenn die zwölf schon bekannt sind, bei den Methoden auch, wenn dazu die Kette bekannt ist?
- **Rechenweg:** 2^18 Kombinationen sind zu viele. Shapley über zufällige Reihenfolgen, je Reihenfolge auch ihre Umkehrung: 600 für den Punktwert, 100 je Bootstrap-Ziehung (60 Ziehungen). Der Fehler aus der Ziehung der Reihenfolgen wird mit angegeben. Aufteilung, Ridge und Bereiche wie oben.
- **Gegenprobe an echten Fällen:** In WLO-Gold liegen fünf der sechs (nicht Anleitungsgrad) aus dem Parameter-Gold vor (Fable, andere Anweisung, teils lückenhaft). Nur Kette, 17 Parameter, 200 Ziehungen.
- **Regel:** „Gestützt“ wie oben (synth und WLO-Gold über null). Anleitungsgrad kann nicht gestützt werden.
- **Bekannte Grenze:** Sonnet hat Kurzanfrage, Kette und Stundenmerkmale im selben Aufruf geschrieben; die sechs Merkmale wurden später nur aus der Kurzanfrage gelesen. Zusammenhänge in synth können zu stark aussehen.
