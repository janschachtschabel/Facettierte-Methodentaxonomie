# Schrittwerte aus Lehrlisten: Messplan (1.1.2027, vor dem Lernen festgelegt)

## Anlass

- An 300 voll beurteilten Stunden sind 50 % der Planmethoden „passt gut“, in einem Vergleichsplan von Opus aus demselben Katalog 90 % (`../leitmethode/l3-urteil.json`).
- Gegenprobe ohne Urteil: Bei WLO trifft der Vergleichsplan die wirklich verwendete Methode in 40,1 % der Fälle, die App in 17,2 % (`../leitmethode/l5a-treffer.json`).
- 45 % der verlorenen guten Methoden standen in der Kandidatenliste des Schritts und lagen nur nach dem Wert zurück (`../leitmethode/l5b-verbleib.json`).
- Die heutige Wertetabelle lernte an Urteilen über die ersten acht Kandidaten der App. Was die App nicht vorschlug, konnte sie nicht lernen.

## Lehrlisten

- Opus 5.6 nennt einmalig je Schritt bis zu fünf gut passende Methoden aus dem ganzen Katalog, beste zuerst.
- Fälle: 3.000 Trainingsabläufe, gleichmäßig über sieben Bildungsstufen, Seed 42. Keine zurückgehaltenen Abläufe, keine Prüffälle, keine Testfälle.
- Im Betrieb läuft kein Sprachmodell. Die App nutzt nur die gelernte Tabelle.

## Modell

Wert einer Methode m am Schritt s einer Stunde:

`β · Stundenwert + γ · Phasenwert + Σ G[x, f] + b[m]`

- x: Merkmale der Stunde (alle Köpfe, gewichtet) und des Schritts: Lernfunktion, Ziel, Rolle, Aufgabentyp, Wissensart, Stelle, Dauerband des Schritts, Kette
- f: Merkmale der Methode aus `methodenmerkmaleFuerWerte`, dazu die Elementmerkmale
- b[m]: Grundgewicht der Methode, ebenfalls mit L2
- Lernen: Softmax über alle wählbaren Methoden ohne Großformen, die Bildungsstufe und Rahmen zulassen. Gewicht der genannten Methoden 1/Platz, je Schritt auf 1 normiert.

| Variante | Zusatz |
|---|---|
| T0 | heutige Tabelle |
| T1 | Modell oben, nur Schrittmerkmale × Methodenmerkmale |
| T2 | T1 und Stundenmerkmale × Methodenmerkmale neu |
| T3 | T2 und Ähnlichkeit von Anfrage und Methodenbeschreibung (Embedding der App), ein Gewicht je Lernfunktion |
| T4 | T3 und gelernte Abbildung Textvektor × Methodenvektor, niedriger Rang |

T1 bis T3 bleiben aus Merkmalen erklärbar. T4 ist ein Vergleich und wird nicht ohne Rückfrage eingebaut.

## Wahl

- Fünf Falten über die Abläufe. L2 je Variante aus dem Gitter 10⁻⁵ bis 10⁻¹, liegt das Beste am Rand, wird das Gitter erweitert.
- Kennzahl: Anteil der Schritte, deren erster Kandidat in der Lehrliste steht. Gerechnet wird mit den Kandidaten der App am Schritt, dazu Anteil unter den ersten vier.
- Lernkurve mit 500, 1.000, 2.000 und 3.000 Abläufen. Sie zeigt, ob mehr Lehrlisten lohnen.
- Gegen schlichte Häufigkeit: Anteil mit „immer die häufigsten Methoden je Lernfunktion“.

## Messung im Plan

Gegen den heutigen Stand, gepaart, mit Dauer:

1. 300 Stunden aus L3: voll beurteilte Passung je Schritt (Sonnet 5.5, blind, gemischt mit heute). **Hauptmaß.**
2. WLO und D2: Maß 1. App-Eingänge (D2): Maß 1.
3. Zurückgehaltene Abläufe: Maß 2 und Maß 4.
4. Vielfalt, stummer Impuls, häufigste zehn Methoden und ihr Anteil.
5. Testsuite der App.

**Regel:** Übernommen wird die einfachste Variante, die beim Hauptmaß gesichert besser ist als heute, bei Maß 1 an WLO und D2 nicht gesichert schlechter, und mit der die Testsuite hält. Eine weitere Stufe (T2 gegen T1, T3 gegen T2) kommt nur dazu, wenn sie beim Hauptmaß gesichert mehr bringt.

Maß 2 und Maß 4 an den zurückgehaltenen Abläufen werden berichtet, entscheiden aber nicht allein: Maß 4 unterscheidet dort die App nicht vom Vergleichsplan (18,9 gegen 18,6 %), und die Urteile für Maß 2 decken nur, was die App vorschlug.

## Grenzen

- Lehrlisten, Merkmale und Urteile stammen von Claude-Modellen. Maß 1 an WLO ist die einzige Kennzahl, die auf tatsächlich gehaltenem oder veröffentlichtem Unterricht beruht.
- Die Trainingsabläufe sind künstlich. Ob das Gelernte auf echte Beiträge übertragbar ist, entscheidet sich an WLO.
