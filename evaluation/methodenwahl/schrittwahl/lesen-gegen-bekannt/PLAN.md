# Bekannte gegen gelesene Merkmale (Plan vor der Rechnung, 1.1.2027)

Frage fürs Paper: Wie viel der Methodenwahl geht verloren, wenn die App die Merkmale selbst aus dem Text liest statt sie zu
kennen, und wie viel davon kommt von Merkmalen, die der Leser gar nicht liefert, und wie viel von falsch gelesenen?

## Fälle und Stand

- Prüffälle D2 in den Anbieterfalten (falten-a2), für die beide Lesungen vorliegen (Wortmuster-Leser W und GeistBERT-Dev).
  Erwartet etwa 303 Fälle. Die genaue Zahl und der Schnitt kommen in die Ergebnisdatei. Die 710 Testfälle und die 6.863
  zurückgehaltenen Abläufe spielen hier keine Rolle.
- Kern: main 1af99eba (PR 207 zusammengefasst; Inhalt wie 13f8b1f7: Namen, Geräte, Hinweisgewicht 4). Schrittwerte M1 wie
  ausgeliefert. Immer mit Anfragetext („Ziel (Anfrage)“). Dauer wie in allen Messungen (dauer3, sonst 45 Minuten). Werte und
  Elementgewichte je Falte ohne die Fälle der Falte.
- Bereiche: 2.000 Ziehungen über Anbieter, Seed 42, gepaart.

## Woher die „bekannten“ Merkmale stammen

Die bekannten Merkmale sind keine menschliche Wahrheit. Sie sind die Etiketten des Trainingspakets für die WLO-Stunden: die
Sonnet-Lesung der echten Stunde, alle Köpfe (docs/qualitaet/2026-12-29-vorhersage-elemente.md, „Daten und Maßstäbe“). Sie gehen
über einfluss/app/app-verwendet.jsonl in die Falten (plan_faelle.py, einfluss_nb.py). Kette, Bildungsstufe und Fachbereich des Falls
kommen aus denselben Etiketten. Vor der Rechnung prüfe ich die genaue Herkunft je Feld noch einmal und halte sie in der
Ergebnisdatei fest. Die Zielgrößen stammen ebenfalls von Sprachmodellen: „verwendet“ sind die Methoden der Stunde aus der
Auswertung der WLO-Beiträge, „passt gut“ sind die Phasenurteile der Nachbewertung (Sonnet). Im Paper heißt es deshalb „Merkmale, wie Sonnet sie
aus der ganzen Stunde liest“ gegen „Merkmale, wie der App-Leser sie aus der Kurzanfrage liest“.

## Gelesene Merkmale

- GeistBERT-Dev (evaluation/elementwahl/geistbert-d2-dev.jsonl, 400 Fälle, ohne D2 gelernt). Nicht Fassung 4: Sie hat D2 im
  Training gesehen.
- Nutzung wie im Server (apps/server/src/llm/textsignale.ts): Felder der Anfrage nur für die neun Felder des Stundenlesers
  (sieben Stundenfelder, zielart, handlung) mit p ≥ 0,5 und nicht „keine-angabe“. Alle Köpfe gehen als merkmalsverteilung mit.
  Der Server gibt alle Werte mit p ≥ 0,01 weiter. Die gespeicherte Lesung hat nur die ersten drei Werte, das ist eine kleine
  Abweichung und wird vermerkt. Der Kopf „kette“ setzt keine Kette.
- App-Eingänge und Betriebsprobe (Aufträge 1 und 2) nehmen wie bisher den Wortmuster-Leser W (ohne die 400 Dev-Fälle gelernt,
  lesungen/LIESMICH.md). Das ist die Lesung, die messen_leser.mts schon nutzt. Sie ist sauber. Dazu läuft dieselbe Probe mit
  GeistBERT-Dev.

## Varianten (je Fall gepaart)

| | Merkmale | Kette, Stufe, Fach |
|---|---|---|
| A | bekannt, alle (wie alle bisherigen Messungen: alle Felder der Anfrage und alle Elementmerkmale) | vorgegeben |
| A′ | bekannt, nur in der Form der Lesung: die neun Felder als Felder der Anfrage, die übrigen Köpfe des Lesers als Verteilung mit p = 1 | vorgegeben |
| B, B′ | wie A, A′ | nicht vorgegeben, die App wählt |
| C | gelesen (GeistBERT-Dev) | vorgegeben |
| D | gelesen = Betrieb | nicht vorgegeben |

Zerlegung: A − A′ ist der Verlust durch Merkmale, die der Leser nicht liefert (und durch die Form), A′ − C der Verlust durch
falsch gelesene Merkmale, C − D der Verlust durch die selbst gewählte Kette. Dasselbe für B′ − D.

## Maße

- Maß 1: Anteil der verwendeten Einzelmethoden im Plan.
- „passt gut“: Phasenurteil 2. Neue Paare (Fall, Methode) ohne Urteil beurteilt Sonnet 5.5 blind nach anweisung-urteil.md,
  nur die neuen Paare.
- Bei B, B′ und D der Anteil gleicher Kette wie die Kette des Falls, dazu Maß 1 getrennt nach gleicher und anderer Kette.
- Stummer Impuls und Vielfalt nur als Begleitzahlen.

## Ersatz je Merkmal (rechnerisch, ohne Modell)

Von C ausgehend je Merkmal genau ein gelesenes durch das bekannte ersetzen: die neun Felder der Anfrage einzeln, die übrigen
Köpfe einzeln, soweit sie in mindestens 30 Fällen vom bekannten Wert abweichen. Gemeldet werden die Änderung von Maß 1 gegen C
mit Bereich und die Rangfolge der Merkmale. Daneben je Merkmal die Lesegüte: Anteil der Fälle, in denen der erste gelesene Wert
dem bekannten gleicht, und der Anteil mit p ≥ 0,5. Ist der Bereich eines Merkmals breiter als ±2 Punkte, steht dort „zu wenige
Fälle“. Bei 303 Fällen trifft das für die meisten Einzelmerkmale zu. Die Rangfolge ist dann nur ein Hinweis. An dieser Probe wird
nichts gewählt.

## Zusatz: App-Eingänge und Betriebsprobe (Aufträge 1 und 2)

- 1) App-Eingänge mit Text (Lesung W, Kette, Stufe und Fach vorgegeben): 41dae0db gegen 1af99eba mit Hinweisgewicht 0 gegen
  1af99eba mit 4. Maß 1 und „passt gut“, gepaart.
- 2) Betriebsprobe: wie 1), aber ohne Kette, Stufe und Fach. Gemeldet werden der Anteil gleicher Kette und Maß 1 nach gleicher
  und anderer Kette. Die Probe ist eine Abschlusskontrolle und kommt für die beste Fassung aus G noch einmal. Gewählt wird an ihr
  nichts.

Ins Repo kommen nur Zählungen und Kennzahlen, keine Texte, Lesungen oder Urteile je Fall.
