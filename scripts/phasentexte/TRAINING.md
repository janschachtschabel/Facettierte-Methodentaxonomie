# Übergabe: Phasentexte als Aufgabe in einem Text-zu-Text-Modell

Das Modell bekommt die Angaben zu einer Unterrichtsphase und schreibt daraus einen Text von 50 bis 90 Wörtern. Es passt nur an, was in der Eingabe steht, und ergänzt kein Fachwissen. Trainiert ist noch nichts (Stand 27.12.2026).

## Zuerst klären: Erlaubnis von Anthropic

Die Zieltexte stammen von Claude Haiku und wären die Trainingsziele. Die [Hilfeseite von Anthropic](https://support.claude.com/en/articles/12326764-can-i-use-my-outputs-to-train-an-ai-model) erlaubt spezialisierte Werkzeuge, die nicht mit den eigenen Modellen konkurrieren, etwa für Zusammenfassungen. Als verboten nennt sie Modelle für offene Texterzeugung und Ausgaben als Trainingsziele, und sie verlangt allgemein eine schriftliche Erlaubnis (gelesen am 27.12.2026). Ob das ein kleines Modell nur für Phasentexte trifft, bleibt dort offen. Ein allgemeines Text-zu-Text-Modell liegt näher am Verbotenen.

Deshalb erst trainieren, wenn Anthropic schriftlich zugestimmt hat. Sonst die Zieltexte mit einem Modell neu schreiben, dessen Lizenz das Training erlaubt. Anweisungen, Prüfungen und Eingaben bleiben dabei nutzbar.

## Daten

Privater Hugging-Face-Datensatz `JanSchachtschabel/phasentexte-eingaben`, Konfiguration `phasen`. Er bleibt privat: Die Materialtitel und -beschreibungen stammen aus WirLernenOnline.

| Teil | alle | `fuersTraining` | davon mit Material |
|---|---|---|---|
| Training | 108.728 | 80.597 | 3.877 |
| Auswahl | 6.117 | 4.536 | 231 |
| Test | 5.895 | 4.344 | 197 |

- Eingabe ist `eingabe`, Ziel ist `zieltext`, Filter ist `fuersTraining`. Die Spalte ist nur wahr, wenn die Phase Lernziele hat, die automatische Prüfung nichts fand und der Text das Material nennt, das in der Eingabe steht.
- Die Teile haben keinen stärksten Themenbegriff gemeinsam. Bitte nicht neu mischen und auf dem Testteil nichts auswählen.
- Die Konfiguration `versuch` ist eine Teilmenge von `phasen` und kommt nicht dazu. Ihre Testzeilen mit `neueMethode` prüfen Methoden, die im Training des kleinen Versuchs fehlen, in `phasen` aber nicht unbedingt.
- Die 6.863 zurückgehaltenen Abläufe sind nicht enthalten und bleiben tabu.

## Eingabeformat

Eine Angabe je Zeile, in dieser Reihenfolge. `Ziele`, `Davor` und `Danach` können fehlen, `Material` steht immer da. Das Beispiel ist erfunden:

```
Thema: Brüche erweitern
Fach: Mathematik
Stufe: Klasse 5–6
Ziele: Brüche als Anteile deuten; Zähler und Nenner am Rechteck erklären
Phase 2 von 4: Erarbeiten, 15 Minuten, Partner
Methode: Partnerarbeit. Zwei Lernende bearbeiten eine Aufgabe gemeinsam.
Schritte: 1. Auftrag klären 2. Zu zweit bearbeiten 3. Lösungen vergleichen
Lehrkraft: Gibt den Auftrag und beobachtet die Paare.
Lernende: Bearbeiten die Aufgabe zu zweit und vergleichen ihre Lösungen.
Material: Brüche am Rechteck (Arbeitsblatt): Aufgaben zum Einfärben von Anteilen.
Davor: Einstieg mit Stummer Impuls. …
Danach: Üben mit Abrufquiz. …
```

- Ohne Material heißt die Zeile `Material: keines`. Bei zwei Materialien muss der Text nur eines nennen.
- Als Befehl davor eignet sich ein festes Präfix, zum Beispiel `phasentext: `. Es muss im Training und in der App gleich sein und darf bei keiner anderen Aufgabe vorkommen.
- Länge: im Median 1.747 Zeichen, 99 % unter 2.500, höchstens 3.307. Nicht hinten abschneiden, ohne die Länge mit dem Tokenizer des Modells zu prüfen, denn die Materialzeile steht weit hinten.
- Zeilenumbrüche: Der Tokenizer von T5 macht daraus meist Leerzeichen. Entweder ein eigenes Zeichen ergänzen oder das in Training und App gleich hinnehmen.
- Gebaut wird die Eingabe in `bausteine.mts`. Die App muss später genau dasselbe Format erzeugen.

## Material stärker gewichten

Nur knapp 5 % der Trainingszeilen haben Material. Fünffach gezogen sind es rund 20 %:

```python
from datasets import concatenate_datasets, load_dataset
train = load_dataset("JanSchachtschabel/phasentexte-eingaben", "phasen", split="train").filter(lambda z: z["fuersTraining"])
mit = train.filter(lambda z: "\nMaterial: keines" not in z["eingabe"])
train = concatenate_datasets([train] + [mit] * 4).shuffle(seed=1)
```

Der Faktor 5 ist ein Vorschlag, nicht gemessen. In einem Modell für mehrere Aufgaben sollten außerdem die übrigen Aufgaben nicht untergehen: Rund 80.000 Phasen können kleinere Aufgaben verdrängen. Für einen ersten Test reichen 5.000 bis 20.000 Phasen, darunter alle mit Material.

## Prüfmaße

Gemessen an 300 Testphasen aus `fuersTraining`, dazu gesondert mindestens 100 mit Material. Die Schwellen standen vor dem Training fest.

| Maß | Erfolg, wenn | Zieltexte selbst (217 Phasen) |
|---|---|---|
| Themenbezug, 1 bis 5 | mindestens 1 Punkt über der Ausarbeitung ohne Sprachmodell (1,02) | 3,78 |
| Erfundenes | in höchstens 5 % der Texte | 5 % |
| Material, wo welches da ist | mindestens 90 % richtig, nie erfunden | 9 von 9, einmal erfunden |
| Methode stimmt | mindestens 95 % | 95 % |
| Deutsch, 1 bis 5 | im Mittel mindestens 4,5 | 4,92 |
| Rechenzeit auf 4 CPU-Kernen | fünf Phasen in höchstens 10 s | |

Die Zieltexte liegen beim Erfundenen und bei der Methode genau an der Schwelle. Das Modell wird sie dort vermutlich nicht übertreffen.

- `python zieltexte.py pruefen <phasen.jsonl> <texte.jsonl>` prüft ohne Modell: Länge, Zahlen, Zitate, Links, Material und Themenbegriffe.
- `python zieltexte.py pakete` und `auswerten` erzeugen und lesen blinde Urteile. Der Maßstab steht in `anweisungen/bewertung.md`.
- `phasen.jsonl` braucht `id`, `bereich`, `eingabe`, `material` (Titel) und für die Urteile `heute`. Die fertige Datei mit allen Phasen liegt auf Jans Laptop unter `fmt-phasentexte-daten\alle`, nicht im Datensatz.
- Alle Urteile stammen von einem Sprachmodell. Für das Paper sollten Menschen wenigstens 50 Phasen gegenlesen.

## Hinweise zum Training

- Mit den Phasentexten trainierte Gewichte können Materialbeschreibungen aus WirLernenOnline wiedergeben. Das vor einer Veröffentlichung prüfen.
- T5-Modelle mit bf16 oder fp32 trainieren, nicht mit fp16.
