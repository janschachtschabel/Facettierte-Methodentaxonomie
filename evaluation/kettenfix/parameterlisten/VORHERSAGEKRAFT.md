# Vorhersagekraft und Erkennung getrennt (26.12.2026)

Vorgabe von Jan (26.12.2026, 16:05): Je Merkmal steht immer beides da, was es bei bekanntem Wert vorhersagt und wie gut die Technik es liest. Daran sieht
man, ob Lesen oder Gewichten der nächste Schritt ist. Das gilt später auch für Ansätze, Methoden und Binnendifferenzierung.

Bekannte Werte sind Sonnets getrennte Lesungen (N, P1 bis P3), die Kette hat Opus 5.6 in einem eigenen Aufruf gelesen (K). Merkmal und Kette stammen
also nie aus derselben Antwort. Der Testsatz ist nicht beteiligt. Skripte in `scripts/kettenfix/vergleich/`, Zahlen in `endgueltig/`. Die ersten Zahlen mit
gemeinsam gelesenen Werten liegen in `vorlaeufig/`. Bereiche in Klammern sind 95-%-Bereiche.

## Wo geht etwas verloren? (399 WLO-Stunden)

| Stufe | passende Kette |
|---|---|
| Tabelle mit Ansatz, GeistBERT liest | 86,5 % |
| dieselbe Tabelle, alle zehn Merkmale bekannt | 85,5 % |
| zweiter Leser der ganzen Stunde (Sonnet, getrennt) | 96,5 % |

Bekannte Werte sind nicht besser als gelesene (Unterschied −1,0, −4,9 bis 2,9). Der Abstand zum zweiten Leser liegt also nicht am Lesen der heutigen Merkmale,
sondern an dem, was sie nicht erfassen. Auch der bekannte Wert ist nur eine Lesung: Opus und Sonnet geben je Merkmal in 79 bis 95 % der Fälle denselben Wert an (beim Vorlauf in 99,5 %).

## Je Merkmal

Allein: Anteil passender Ketten, wenn nur dieses Merkmal bekannt ist (2.518 Fälle, die häufigste Kette allein: 15,2 %). Zusätzlich: Gewinn zu den übrigen
Merkmalen des alten Satzes. Fehlerfrei gelesen: Gewinn, wenn nur dieses Merkmal bekannt ist und GeistBERT den Rest liest (399 WLO-Stunden).

| Merkmal | allein | zusätzlich | GeistBERT liest richtig | fehlerfrei gelesen |
|---|---|---|---|---|
| Hauptarbeitsform | 71,1 % | +2,3 (1,6 bis 3,1) | 78 % | −0,8 (−2,8 bis 1,3) |
| Arbeitsgegenstand | 69,0 % | +2,1 (1,3 bis 2,9) | 80 % | +1,5 (−0,5 bis 3,5) |
| Zielart | 65,8 % | +1,2 (0,5 bis 1,8) | 79 % | +0,3 (−2,2 bis 2,7) |
| Lernhandlung | 61,1 % | +0,3 (−0,3 bis 1,0) | 64 % | −0,5 (−2,7 bis 1,7) |
| Ansatz | 56,9 % | +1,2 (0,6 bis 1,9) | 89 % | −1,0 (−3,0 bis 1,0) |
| Ausgangspunkt | 55,4 % | −0,4 (−0,9 bis 0,1) | 82 % | −0,8 (−2,7 bis 1,2) |
| Produkt | 43,7 % | +0,7 (0,2 bis 1,3) | 75 % | +1,8 (−0,1 bis 3,7) |
| Funktion | 29,4 % | +0,1 (−0,3 bis 0,6) | 83 % | 0,0 (−1,0 bis 1,0) |
| Sozialform | 27,7 % | −0,2 (−0,9 bis 0,4) | 83 % | −0,3 (−0,7 bis 0,2) |
| Vorlauf | 16,0 % | +0,3 (0,1 bis 0,6) | 100 % | nicht nötig |

Kein einzelner Gewinn durch fehlerfreies Lesen ist gesichert.

## Didaktischer Ansatz

| Der Text | Fälle | Ansatz allein | zusätzlich zu den neun |
|---|---|---|---|
| nennt ihn | 623 | 78,0 % | +1,2 (0,1 bis 2,3) |
| legt ihn nahe | 1.167 | 58,0 % | +1,4 (0,3 bis 2,5) |
| sagt nichts dazu | 728 | 37,1 % | +1,1 (0,0 bis 2,1) |
| zusammen | 2.518 | 56,9 % | +1,2 (0,6 bis 1,9) |

Für sich sagt ein genannter Ansatz die Kette fast so gut voraus wie die ganze Stunde. Zu den neun Merkmalen kommt wenig hinzu, weil sie dasselbe großenteils
schon sagen. Trotzdem ist der Zusatz gesichert, und jede beste Kombination ab zwei Merkmalen enthält den Ansatz.

## Kombinationen bei bekannten Werten (alle 4.095 Teilmengen aus zwölf Merkmalen)

Gesucht an zwei Dritteln, geprüft am festen übrigen Drittel gegen die neun heutigen Merkmale.

| Größe | beste Kombination | Bestätigungsdrittel | gegen die neun |
|---|---|---|---|
| 1 | Hauptarbeitsform | 73,1 % | −14,1 (−17,3 bis −11,0) |
| 2 | Arbeitsgegenstand, Ansatz | 78,7 % | −8,5 (−11,3 bis −5,7) |
| 3 | dazu Zielart | 84,1 % | −3,1 (−5,4 bis −0,8) |
| 4 | dazu Hauptarbeitsform | 88,0 % | +0,8 (−1,2 bis 2,9) |
| 6 | dazu Ausgangspunkt, Facharbeitsweise | 89,9 % | +2,6 (0,7 bis 4,6) |
| 12 | alle zwölf (mit Lernprozess) | 90,0 % | +2,8 (1,3 bis 4,2) |

Mit allen acht neuen Merkmalen und dem Ansatz sind es im selben Drittel 91,1 statt 87,2 % (`auswahl-bestaetigung.json`).

## Gewichtung

Ein Faktor je Merkmal (0 bis 2), an zwei Dritteln der 399 Stunden gesucht, bringt im Rest nichts (gelesen 0,0, −1,8 bis 1,8; bekannt −1,3, −5,0 bis 2,4).
Typische Werte je Kette, die Opus ohne Kenntnis der Fälle nennt, treffen allein schon 77,6 % (74,8 bis 80,4). Zur gelernten Tabelle mit neun Merkmalen dazugerechnet
bringen sie +1,3 Punkte (0,5 bis 2,0), bei seltenen Ketten ist nichts gesichert (`kettenprofile.json`). Das ist kleiner als der Gewinn durch neue Merkmale und
bleibt vorerst außen vor.

## Wer liest ein Merkmal am besten? (400 WLO-Stunden, Maßstab eigene Lesung von Opus)

| Merkmal | GeistBERT | Haiku | Sonnet | GeistBERT und Haiku | GeistBERT und Sonnet | Wortmuster | GeistBERT und Wortmuster |
|---|---|---|---|---|---|---|---|
| Ausgangspunkt | 82,5 | 81,0 | 87,8 | 83,8 | 87,8 | 73,2 | 83,0 |
| Arbeitsgegenstand | 81,2 | 83,8 | 91,8 | 83,8 | 91,8 | 69,2 | 81,5 |
| Hauptarbeitsform | 81,5 | 83,0 | 91,2 | 83,2 | 91,2 | 67,8 | 81,5 |
| Produkt | 79,0 | 76,5 | 91,0 | 78,0 | 91,0 | 71,8 | 78,8 |
| Funktion | 84,0 | 89,8 | 95,2 | 89,8 | 95,2 | 81,0 | 83,5 |
| Sozialform | 80,2 | 85,5 | 92,2 | 85,5 | 92,2 | 77,8 | 80,2 |
| Vorlauf | 99,5 | 99,8 | 99,5 | 99,8 | 99,5 | 99,5 | 99,5 |
| Zielart | 80,5 | 82,0 | 91,5 | 82,0 | 91,5 | 69,0 | 80,0 |
| Lernhandlung | 62,7 | 72,5 | 79,2 | 72,5 | 79,2 | 52,5 | 62,3 |
| **passende Kette** | **86,0** | **82,8** | **85,2** | **86,5** | **87,8** | **73,2** | **85,8** |
| Kette, je zur Hälfte gemischt | | | | **87,5** | **88,8** | | **84,0** |

Gleich wie Opus in Prozent, Mischgewichte je Merkmal gewählt und fünffach geprüft. Zwei Befunde: Sonnet liest fast jedes Merkmal klar besser als GeistBERT, die
Kette wird dadurch aber kaum besser, weil GeistBERT seine Unsicherheit mitliefert. Und die heutige Regel, je zur Hälfte, ist an der Kette mindestens so gut wie eigene
Gewichte je Merkmal. Sie bleibt.

Die Wortmuster (an 8.312 Trainingsfällen gelernt, ohne die 400) lesen jedes Merkmal außer dem Vorlauf schlechter als GeistBERT und verbessern die Kette neben GeistBERT
nicht. In die Kettenwahl kommen sie deshalb nicht. Alle Mischungen stehen in `endgueltig/leser-mischen-mit-wortmuster.json`.

## Folgerung

Besseres Lesen der neun Merkmale oder ein Nachstellen ihrer Gewichte bringt wenig. Bei bekannten Werten bringen der Ansatz und die acht neuen Merkmale zusammen +3,9 Punkte.
Am Testsatz mit wirklich gelesenen Werten bleibt davon am Gold-Etikett nichts Gesichertes übrig: GeistBERT 0,0, Sonnet und GeistBERT +1,0 (−0,9 bis 3,0), Haiku und GeistBERT
−2,6 (−4,8 bis −0,4). Gegen Opus' Ketten sind es mit Sonnet +4,3 (2,3 bis 6,2). Vorhersagekraft und Lesbarkeit fallen hier also auseinander, und die zwei Etiketten
urteilen verschieden streng: Opus' eigene erste Wahl passt nur in 83 % zum Gold. Einzelheiten im Plan `docs/superpowers/plans/2026-12-26-parameterlisten.md`.

Mögliche Erklärung für das Minus mit Haiku (Hinweis der unabhängigen Prüfung, an `lesungen/TZ.jsonl` und `TZH.jsonl` nachgezählt, nicht als Ursache gemessen): Der Aufsatz
ist an Sonnets Lesungen gelernt, und Haiku liest anders. Ein Verfahren nennt Haiku in 473 von 710 Fällen, Sonnet in 708 (meist „keines“), eine Strittigkeit in 360 gegen 603.
Bei Facharbeitsweise und Kompetenzbereich nennt umgekehrt Haiku öfter etwas. Wo beide einen Wert nennen, stimmen sie je Merkmal in 72 bis 87 % überein. Spätere Fassungen
sollten an mehreren Lesern lernen und „keines“ wie eine fehlende Angabe behandeln, geprüft außerhalb des Testsatzes.

## Nachtrag: Wer hat recht, wenn Musterlösung und Opus sich widersprechen?

In 119 von 704 Testfällen nennt Opus eine Kette, die die Musterlösung nicht führt. Blind verglichen geben Fable 5.2 in 25 und Sonnet 5.6 in 23 von 40 Fällen Opus den Vorzug
(`../widerspruch/ERGEBNIS.md`). Der Vorsprung ist nicht gesichert, aber die Musterlösung ist in diesen Fällen nicht der bessere Maßstab. Kein menschliches Urteil.

## Nachtrag: Fach, Schulform, Jahrgang und Zeit; Material, Problemstruktur und Aktivitätsmodus

Diese Punkte aus Jans Listen fehlten in der ersten Messung. Fach und Fachbereich kommen aus den Metadaten der Quelle, die Bildungsstufe aus der Lesung der WLO-Fälle,
Schulform, Jahrgang und Zeit aus festen Mustern im Text (`rahmen_lesen.py`; Stichprobe von 30 Fällen: Schulform und Jahrgang ohne Fehler, Zeit einmal falsch, einmal übersehen).
Gleiches Verfahren wie zuvor, gemessen an den Fällen mit Quelle (`rahmen_messen.py`, `endgueltig/rahmen.json`). „Allein“ und „zusätzlich“ stammen aus dem Auswahlteil.
Ohne jede Angabe passt die häufigste Kette in 21 % (Fälle mit Fach: 23 %).

| Merkmal | bekannt in | allein | zusätzlich zu den neun |
|---|---|---|---|
| Fach | 82 % | 45,5 % | +0,1 (−0,7 bis 1,0) |
| Fachbereich | 82 % | 33,6 % | +0,4 (−0,3 bis 1,2) |
| Bildungsstufe | 85 % der WLO-Fälle | 18,3 % | +0,3 (−0,2 bis 0,9) |
| Jahrgang | 31 % | 19,7 % | −0,1 (−0,5 bis 0,3) |
| Schulform | 16 % | 16,3 % | −0,2 (−0,6 bis 0,2) |
| Zeitbudget | 48 % | 18,4 % | +0,2 (−0,3 bis 0,7) |
| Material | 81 % | 32,0 % | +0,8 (0,0 bis 1,5) |
| Problemstruktur | 96 % | 28,8 % | +0,4 (−0,1 bis 1,0) |
| Aktivitätsmodus | 91 % | 27,1 % | +0,3 (−0,2 bis 0,8) |

Der Rahmen einer Stunde sagt die Kette kaum voraus. Das Fach sagt für sich viel, aber nichts, was die neun Merkmale nicht schon sagen. Material, Problemstruktur und
Aktivitätsmodus bringen zusammen über alle 2.518 Fälle +0,8 Punkte (0,2 bis 1,5) zu den neun. Sind die neun bestätigten neuen Merkmale schon dabei, bleibt davon nichts:
+0,1 (−0,3 bis 0,6). Die drei gehören trotzdem zur Merkmalsliste: Jan hat sie am 26.12.2026 gesetzt, weil andere Elemente sie brauchen, und der nächste Abschnitt zeigt,
dass zusätzliche Merkmale Lesefehler auffangen. Fach, Stufe und Zeit wirken in der App weiter bei der Auswahl der Methoden und den Zeitgrenzen.

## Nachtrag: Alle Merkmale mit Schrumpfung statt einer Auswahl

Schwache Merkmale fallen nicht heraus, sondern zählen über die Strafe der Regression weniger. Die Stärke der Strafe ist je Satz am Auswahlteil gewählt (`voller_satz.py`,
`endgueltig/voller-satz.json`). Bekannte Werte, passende Kette in %:

| Satz | Merkmale | Bestätigungsteil (870) | alle 2.518, fünffach geprüft |
|---|---|---|---|
| die neun heutigen | 9 | 87,2 | 88,1 |
| dazu die neun bestätigten | 18 | 91,1 | 91,0 |
| dazu die zwölf gesetzten | 21 | 91,5 | 91,2 |
| alle | 73 | 93,1 | 91,7 |
| alle, dazu Fach, Stufe, Schulform, Jahrgang, Zeit | 79 | 92,8 | 92,2 |

Alle gegen die neun heutigen: +5,9 (3,8 bis 7,9) im Bestätigungsteil, +3,6 (2,6 bis 4,6) über alle Fälle. Alle gegen die 18: +2,0 (0,3 bis 3,6) und +0,7 (−0,1 bis 1,4).
Bei richtigen Werten ist der Vorteil über die 18 hinaus also klein. Der Bestätigungsteil war schon einmal in Gebrauch, die Fünffachprüfung über alle Fälle ist die
vorsichtigere Zahl.

## Nachtrag: Fangen mehr Merkmale Lesefehler auf?

**Korrektur (26.12.2026, 20:05): Mit echten Lesungen bestätigt sich das nicht.** Liest Haiku zusammen mit GeistBERT, sind alle 73 Merkmale um 4,2 Punkte schlechter als neun, wenn die
Gewichte nur an Sonnet gelernt sind, und mit lückenfestem Lernen gleichauf (−0,8; −3,5 bis 2,0). Einzelheiten: `MEHRERE-LESER.md`. Die folgenden Zahlen gelten nur für künstliche,
zufällige Fehler.

Jans Vermutung (26.12.2026): Die Gewichtung mindert Zufallstreffer, und mehr Merkmale mindern den Schaden einzelner Fehler. Geprüft mit absichtlich falschen Werten
(`stoerung.py`, `endgueltig/stoerung.json`). „Einzeln“: jedes Merkmal irrt für sich. „Gemeinsam“: gleich viele Fehler, aber gehäuft in denselben Stunden und alle aus derselben
fremden Stunde. Passende Kette in %, in Klammern an ebenso gestörten Lesungen gelernt:

| falsche Werte | Art | neun heutige | dazu die zwölf | alle 73 | alle gegen neun |
|---|---|---|---|---|---|
| 0 % | | 88,1 | 91,2 | 91,7 | +3,6 (2,6 bis 4,6) |
| 10 % | einzeln | 81,6 (83,3) | 87,1 (88,1) | 89,4 (90,1) | +7,7 (6,6 bis 8,8) |
| 10 % | gemeinsam | 80,3 (80,3) | 83,9 (83,5) | 85,4 (85,3) | +5,1 (3,9 bis 6,3) |
| 20 % | einzeln | 72,8 (78,0) | 81,9 (84,7) | 84,5 (86,8) | +11,7 (10,5 bis 13,0) |
| 20 % | gemeinsam | 72,4 (72,1) | 76,6 (75,9) | 79,4 (80,7) | +7,1 (5,7 bis 8,4) |
| 30 % | einzeln | 62,8 (70,3) | 72,6 (79,5) | 78,7 (82,4) | +16,0 (14,6 bis 17,3) |
| 30 % | gemeinsam | 63,9 (63,1) | 67,7 (67,3) | 72,3 (75,4) | +8,4 (6,9 bis 9,9) |

Beides trifft zu. Der volle Satz verliert durch dieselben Fehler weniger als die neun, auch bei gemeinsamen Fehlern (bei 20 %: 3,5 Punkte weniger, 2,3 bis 4,6). Ist genau ein
heutiges Merkmal in jeder Stunde falsch, verlieren die neun bis zu 9,7 Punkte (Arbeitsgegenstand), der volle Satz höchstens 1,1. Hängen die Fehler zusammen, bringen die zwölf
allein kaum zusätzlichen Schutz (bei 20 %: 1,2 Punkte, −0,1 bis 2,4), der volle Satz schon. Lernen an fehlerhaften Lesungen hilft bei unabhängigen Fehlern allen Sätzen, bei
gemeinsamen nur dem vollen.

Grenzen: Die Fehler sind künstlich. Der falsche Wert kommt aus einer zufälligen anderen Stunde, während wirkliche Leser eher ähnliche Werte verwechseln. Und alle Merkmale tragen
hier denselben Fehleranteil, obwohl sich manche schlechter lesen lassen. Die Prüfung mit wirklich gelesenen Werten steht aus.

Folge: Hauptfassung für die nächste Gewichtstabelle ist der volle Satz mit Schrumpfung, gelernt an mehreren Lesern.
