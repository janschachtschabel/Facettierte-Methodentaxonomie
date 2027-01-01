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

## Nachtrag 1.1.2027: Familie „Mischung“ (vor der Messung festgelegt)

Anlass: T1 ist an WLO und D2 bei Maß 1 gesichert schlechter als heute (−3,4 und −3,6 Punkte) und an den zurückgehaltenen
Abläufen bei Maß 4 (−3,3). Dabei wählt es den stummen Impuls in 37 statt 16 % der WLO-Pläne, und die Zahl verschiedener
Methoden sinkt von 180 auf 161. Die Mischung behält den heutigen Wert und nimmt nur einen Teil der gelernten Zeilen dazu.

- Wert = Stundenwert + Phasenwert + μ·c·(Σ Zeilen + ν·grund) (+ Ausgleich), Zeilen aus T1 bzw. T2 (λ 3·10⁻²), c gleicht die
  Streuung der Zeilensumme unter den freien Kandidaten der Streuung des heutigen Werts an (T1: 1,22; T2: 1,37).
  Rechnung: `scripts/methodenwahl/schrittwahl/lehrdaten/l7_mischung.py`. Der Kern bleibt unverändert (beta = gamma = 1).
- μ ∈ {0,1; 0,2; 0,35; 0,5; 0,7; 1,0}, ν ∈ {0; 0,5}. Häufigkeitsausgleich: grund[m] −= κ·σ·max(0, log(Anteil erster Plätze /
  Anteil in den gewichteten Lehrlisten)), κ = 0,5, drei Runden (Fassungen „-a“). Zusätzlich mit dem heutigen Anteil erster
  Plätze als Bezug (Fassungen „-h“).
- Wahl nur an Trainingsabläufen: 2.000 zufällige (Seed 42) mit bekannter Dauer, nicht unter den 3.000 Lehrfällen
  (`l7_stichprobe.py`), im fertigen Plan gegen „aus“. Zielgröße Maß 4 (neue Zählweise, Wiederkehr außerhalb des Budgets zählt
  nicht). Nebenbedingungen: stummer Impuls höchstens +2 Punkte gegen „aus“, Zahl verschiedener Methoden höchstens 3 % kleiner.
  Zweite Zahl: Treffer 1 in den Lehrlisten (in der Stichprobe, die Tabellen sind aus allen 3.000 Lehrfällen gelernt).
  Höchstens zwei Fassungen werden gewählt und danach einmal an WLO, D2, den zurückgehaltenen Abläufen, den App-Eingängen und
  im L3-Urteil gemessen.

Probe an den ersten 200 der 2.000 (gepaart, Maß 4 gegen „aus“, Punkte, 95-%-Bereich; stummer Impuls in Punkten der Pläne):

| Fassung | Maß 4 | stummer Impuls | verschiedene (aus 97) |
|---|---|---|---|
| T1 μ 0,1 | +0,5 (−0,3; 1,4) | +2,0 | 94 |
| T1 μ 0,2 | +0,2 (−0,7; 1,2) | +2,5 | 92 |
| T1 μ 0,35 | +0,6 (−0,7; 1,9) | +4,5 (2,0; 7,5) | 92 |
| T1 μ 0,5 / 0,7 / 1,0 | +1,1 / +0,5 / −1,1 | +7,5 / +12,0 / +17,5 | 89 / 88 / 91 |
| T1 mit Ausgleich „-a“, μ 0,1 bis 1,0 | −3,5 bis −5,3, gesichert | +8,0 bis +10,0 | 105 bis 117 |
| T1 mit Ausgleich „-h“, μ 0,35 bis 1,0 | +0,1 bis +1,1 | +0,5 bis +1,0 | 86 |
| T2 μ 0,1 | +0,7 (0,0; 1,6) | +1,5 | 93 |
| T2 μ 0,2 | +0,7 (−0,2; 1,8) | +2,5 | 91 |
| T2 μ 0,35 / 0,5 / 0,7 / 1,0 | +1,3 / +1,0 / +0,8 / −1,1 | +6,5 / +7,5 / +8,0 / +10,5 | 92 / 94 / 95 / 100 |

ν ändert nichts Messbares (Treffer 1 in den Lehrlisten unterscheidet sich um höchstens 0,03 Punkte), daher nur ν = 0.
Aussichtslos und nicht weiter verfolgt: μ ≥ 0,35 (stummer Impuls gesichert über +2), beide Ausgleiche (-a: Maß 4 gesichert
schlechter; -h: 11 % weniger verschiedene Methoden). An den 2.000 gemessen werden T1 und T2 mit μ 0,1 und 0,2.

### Wahl an den 2.000 Trainingsabläufen (vor der Messung an WLO, D2 und den zurückgehaltenen Abläufen)

Gepaart gegen „aus“ (Maß 4 heute 19,6 %, stummer Impuls in 15,4 % der Pläne, 172 verschiedene Methoden); Treffer 1 in den
Lehrlisten in der Stichprobe (heute 55,4 %). Datei: `messung/mischung/a-wahl-2000.json`.

| Fassung | Maß 4 | stummer Impuls | verschiedene | Treffer 1 Lehrlisten | Nebenbedingungen |
|---|---|---|---|---|---|
| T1 μ 0,1 | +0,3 (0,1; 0,5) | +1,0 (0,5; 1,5) | 169 | 59,2 | erfüllt |
| T1 μ 0,2 | +0,4 (0,1; 0,7) | +2,2 (1,5; 3,0) | 171 | 62,3 | stummer Impuls über +2 |
| T2 μ 0,1 | +0,7 (0,5; 1,0) | +1,1 (0,5; 1,6) | 171 | 59,9 | erfüllt |
| T2 μ 0,2 | +1,0 (0,7; 1,3) | +2,2 (1,4; 3,0) | 173 | 63,8 | stummer Impuls über +2 |

**Gewählt:** T2 μ 0,1 (größtes Maß 4 unter den zulässigen) und T1 μ 0,1 (die einfachere Familie). Beide ν = 0, ohne Ausgleich.
Sie werden je einmal gemessen: WLO und D2 (Maß 1, mit und ohne Dauer), zurückgehaltene Abläufe (Maß 2 und 4), App-Eingänge,
Vielfalt, stummer Impuls, Rechenzeit und das L3-Urteil. Die Entscheidungsregel oben bleibt unverändert.
