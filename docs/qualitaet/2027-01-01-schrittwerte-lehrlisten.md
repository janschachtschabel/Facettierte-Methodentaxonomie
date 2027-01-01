# Gelernte Schrittwerte der Methodenwahl (Stand 1.1.2027)

**Frage:** Wie gut passen die Methoden eines Plans zur Anfrage, wie viel besser könnte ein Plan sein, und hilft eine Tabelle, die an Vorschlagslisten eines Sprachmodells gelernt ist?

**Quellen**
- Messpläne: `evaluation/methodenwahl/schrittwahl/leitmethode/PLAN.md`, `evaluation/methodenwahl/schrittwahl/lehrdaten/PLAN.md`
- Rechenweise: `evaluation/methodenwahl/schrittwahl/lehrdaten/RECHENWEISE.md`
- Summenwerte: `evaluation/methodenwahl/schrittwahl/{dauer,leitmethode,lehrdaten/messung}/`
- Hier stehen nur Anteile und Zählungen, keine Texte und keine Urteile einzelner Fälle.

Datensätze, Maße und Bootstrap wie in [Wahl der Methode je Schritt](2027-01-01-schrittwahl-messungen.md). Unterschiede sind gepaart, in Punkten, mit 95-%-Bereich. Wiederholungen in Folgestunden zählen nicht als Planschritt.

## Entscheidungen

| Bestandteil | Entscheidung | Grundlage |
|---|---|---|
| Schrittwerte als kleiner Zusatz zum heutigen Wert (`data/schrittwerte.json`) | übernommen | „passt gut“ +1,7 (0,9 bis 2,5), verwendete Methode nirgends gesichert schlechter |
| Schrittwerte anstelle des heutigen Werts | nicht übernommen | verwendete Methode an WLO und D2 gesichert schlechter |
| Hauptmethode zuerst wählen (`FMT_LEITMETHODE`) | aus | kleiner Gewinn, p95 der Rechenzeit 0,3 → 1,9 s |

## Passung zur Anfrage

300 Fälle (WLO und zurückgehaltene Abläufe, je zur Hälfte). Sonnet 5.5 beurteilt jede Methode des Plans blind, gemischt und für jeden Schritt. Wiederholte Urteile stimmen mit κ 0,79 überein.

| „passt gut“, Anteil der Schritte | App | Plan von Opus 5.6 | Zufall |
|---|---|---|---|
| WLO | 44,7 % | 90,0 % | 3,5 % |
| zurückgehaltene Abläufe | 55,2 % | 89,4 % | 2,8 % |

- **Der Abstand zwischen App und Opus-Plan bleibt auch mit gleichen Eingaben.** In der ersten Messung bekam die App nur die Merkmale der Anfrage, der Opus-Plan und das Urteil auch ihren Wortlaut. Mit Wortlaut erreicht die App an denselben 300 Fällen 52,3 statt 52,0 % „passt gut“ (Unterschied +0,3; −0,8 bis 1,4), der Opus-Plan 89,7 %. Der Wortlaut hilft bei der verwendeten Methode: an WLO-Stunden mit bekannter Dauer 16,0 → 17,3 % (+1,3; 0,2 bis 2,4), fast nur dort, wo die Anfrage eine verwendete Methode nennt (8,8 → 33,0 %, 63 Fälle). Mit Wortlaut liegen die Schrittwerte weiter vorn: „passt gut“ +1,3 (0,5 bis 2,1), WLO +0,2 (−0,2 bis 0,7), Prüffälle +0,6 (−0,7 bis 1,8). An den 6.863 zurückgehaltenen Abläufen ebenso: Methode im Ablauf +0,1 (0,0 bis 0,2), „passt gut“ +0,3 (0,0 bis 0,5). Dort hat der Wortlaut zwei Seiten: „passt gut“ je Fall +1,1 (0,7 bis 1,5), die Methode des Ablaufs steht aber etwas seltener im Plan (17,5 → 17,3 %, −0,2; −0,4 bis −0,0), und zwar nur, wo die Anfrage keine verwendete Methode nennt (−0,4; −0,5 bis −0,2). Welche Angabe aus dem Wortlaut das bewirkt, ist nicht untersucht.
- „Gut oder mit Anpassung“ erreicht die App bei 90,5 %, der Opus-Plan bei 99,9 %.
- Gegenprobe ohne Urteil: Die tatsächlich verwendete Methode steht an WLO in 17,2 % der App-Pläne und in 40,1 % der Opus-Pläne. Auch hier kannte nur Opus den Wortlaut.
- Am Maß „Methode kommt im zurückgehaltenen Ablauf vor“ liegen beide gleich (18,9 und 18,6 %). Dieses Maß trennt gute Pläne dort nicht.

## Lernen

Opus 5.6 nannte einmalig für jeden Schritt von 3.000 künstlichen Trainingsabläufen bis zu fünf passende Methoden aus dem ganzen Katalog. Daraus sind Gewichte „Merkmal des Schritts × Merkmal der Methode“ gelernt. Im Betrieb der App rechnet nur die fertige Tabelle, kein Sprachmodell.

| Anteil der Schritte, deren erster freier Kandidat in der Liste steht (fünf Falten) | |
|---|---|
| heutiger Wert | 55,5 % |
| häufigste Methoden je Lernfunktion | 52,8 % |
| T1: Merkmale des Schritts | 76,4 % |
| T2: dazu Merkmale der Stunde | 79,6 % |

Die Lernkurve ist bei T1 flach (74,9 / 75,6 / 76,5 / 76,4 bei 500, 1.000, 2.000, 3.000 Abläufen), bei T2 steigt sie noch.

## Messung im fertigen Plan

| | heute | T1 allein | T2 allein | T1 als Zusatz |
|---|---|---|---|---|
| „passt gut“ zur Anfrage, 300 Fälle | 50,3 % | +11,4 (8,5; 13,7) | +12,8 (9,8; 15,4) | **+1,7 (0,9; 2,5)** |
| verwendete Methode, WLO | 15,3 % | −3,4 (−4,2; −2,1) | −3,1 (−4,5; −1,4) | +0,5 (0,1; 1,0) |
| verwendete Methode, D2 | 16,7 % | −3,6 (−5,8; −2,0) | −3,4 (−5,7; −1,4) | +1,1 (−0,4; 2,6) |
| Methode im zurückgehaltenen Ablauf | 19,7 % | −3,3 (−3,6; −2,9) | −2,9 (−3,2; −2,5) | +0,1 (0,0; 0,3) |
| Pläne mit stummem Impuls, WLO | 16 % | +20,7 | +40,0 | +1,5 |

- **Zusatz:** Wert = heutiger Wert + 0,1 · angeglichene Zeilensumme von T1. Das Gewicht ist an 2.000 anderen Trainingsabläufen gewählt und vor der Messung festgelegt. Etwa 81 % der Pläne bleiben gleich, die Rechenzeit auch (Median 164 ms).
- T2 als Zusatz wirkt gleich stark (+1,6), T1 ist die einfachere Tabelle.
- An den Eingängen des Stundenlesers (303 D2-Fälle) bleibt der Zusatz offen (−0,3; −1,7 bis 0,6).
- Die Vielfalt sinkt leicht: 169 statt 174 verschiedene Methoden an WLO, 206 statt 215 an den zurückgehaltenen Abläufen.

**Deutung:** Die Tabelle allein macht die Pläne im Urteil deutlich passender, entfernt sie aber von dem, was Lehrkräfte einsetzen. Verloren gehen vor allem Think-Pair-Share, Lückentext, Ergebnissicherung im Plenum und Lehrfilm. Der stumme Impuls erklärt nur 10 % der Verluste. Ein Gewinn je Schritt ist kein Beleg für einen besseren Plan.

## Dauer der Stunde

Keiner der früheren Messfälle enthielt eine Dauer, die App rechnete überall mit 45 Minuten. Bekannt ist sie bei 521 WLO-Beiträgen, 88 Prüffällen und 6.836 zurückgehaltenen Abläufen. Mit der echten Dauer trifft die App bei 46 bis 90 Minuten die verwendete Methode öfter (+8,4), bei höchstens 45 Minuten seltener (−11,8, überwiegend ein Anbieter mit 40-Minuten-Stunden). Insgesamt hebt sich das auf (18,9 → 18,1, nicht gesichert).

## Grenzen

- Alle Messungen dieses Berichts geben der App nur Merkmale, nicht den Wortlaut der Anfrage. Sie zeigen die Wahl bei bekannten Merkmalen, nicht die App im Betrieb.
- Lehrlisten (Opus) und Urteile (Sonnet) stammen von Modellen desselben Herstellers. Dass sie zusammenpassen, ist kein unabhängiger Beleg. Unabhängig ist nur die verwendete Methode in den WLO-Beiträgen.
- Die verwendete Methode ist eine von mehreren guten Möglichkeiten. Der Anteil misst Nähe zur Praxis, nicht Richtigkeit.
- Die Lehrbeispiele sind künstlich. Kein Mensch hat Listen oder Urteile geprüft.
- Frühere Verlustanalysen und die Gewichte des Phasenteils stützen sich auf die ersten Trainingsabläufe. Die ersten 2.000 gehören alle zum Elementarbereich.
- Es wurden viele Varianten verglichen. Einzelne knapp gesicherte Werte können Zufall sein. Die Regel (Hauptmaß gesichert besser, verwendete Methode an WLO und D2 nicht gesichert schlechter) stand vor der Messung fest.

## Pflege

Nach Änderungen an Methoden oder ihren Merkmalen die Tabelle neu bauen, neue Methoden erhalten ihre Werte dann aus ihren Merkmalen:

`npx tsx scripts/methodenwahl/schrittwahl/schrittwerte_bauen.mts evaluation/methodenwahl/schrittwahl/lehrdaten/messung/gewichte-mischung-T1-mu0.1.json`

Ein Kerntest schlägt an, wenn eine Methode in der Tabelle fehlt. `FMT_SCHRITTWERTE=aus` stellt die Ordnung ohne Schrittwerte her.
