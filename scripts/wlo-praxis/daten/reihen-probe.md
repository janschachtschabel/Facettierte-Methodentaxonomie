# Lassen sich WLO-Unterrichtsreihen in Trainingsstunden zerlegen? (Probe, 27.12.2026)

Anlass: 1.228 brauchbare WLO-Einträge beschreiben ganze Reihen und blieben deshalb aus dem Training. Jan (27.12.2026): „teste ob man sie zu daten zerlegen
kann und ob sie ausreichend daten liefern“. Getestet werden 50 Reihen, zerlegt wird noch nicht der ganze Bestand.

Bei der ersten Auswertung sah das Modell höchstens 8.000 Zeichen je Eintrag. 601 der 1.228 Reihen sind länger. Hier liest es den ganzen Text (bis 60.000 Zeichen).

## Messplan (festgelegt vor den Läufen)

1. **Probe:** 50 zufällige Reihen (`reihen-probe.txt`, `reihen.py ziehen`), ohne die 22 mit Bezug zum Testsatz und die 4 mit KI-Vorbehalt.
2. **Zerlegen:** Sonnet 5.6 nennt je Stunde nur Zeilennummern (`anweisung-zerlegen.md`). Der Text wird aus dem Original geschnitten, nichts wird neu geschrieben. Zwei unabhängige
   Durchgänge zeigen, wie eindeutig die Grenzen sind.
3. **Auswerten:** Jede Stunde mit erkennbarem Inhalt und mindestens 300 Zeichen durchläuft dieselbe Auswertung und Zweitlesung wie die übrigen WLO-Einträge.
4. **Trainingsfall** ist eine Stunde nur, wenn die Auswertung darin genau eine Stunde oder Aktivität mit Ablaufkette sieht, die Zweitlesung die Kette bestätigt und der Text weder im
   Training noch im Testsatz schon vorkommt.
5. **Kontrolle:** 30 zufällige Trainingsfälle werden mit der ganzen Reihe verglichen: genau eine Stunde, vollständig, nichts Fremdes, Anfrage und Kette passen.

**Entscheidungsregel**
- *Sauber zerlegbar:* mindestens 24 von 30 kontrollierten Stunden sind richtig geschnitten, und mindestens 70 % der Stunden findet auch der zweite Durchgang.
- *Genug Daten:* Die untere Grenze der Hochrechnung (90-%-Bereich, gezogen nach Reihen) liegt bei mindestens 500 Trainingsfällen. Das wären rund 20 % mehr als die 2.543 WLO-Stunden, die schon
  im Training sind.

Stunden einer Reihe teilen Thema, Lerngruppe und Autor. Sie zählen weniger als ebenso viele unabhängige Stunden und müssen immer im selben Datenteil bleiben.

**Nachtrag, bevor Ergebnisse vorlagen (27.12.2026):** Ins Training sollen höchstens drei Stunden je Reihe, damit einzelne Reihen nicht zu stark zählen. Der Bericht rechnet deshalb zusätzlich mit
dieser Obergrenze hoch. Für „genug Daten“ gilt diese strengere Zahl.

## Ergebnis (27.12.2026): nicht zerlegen

| Frage | Ergebnis | Schwelle | erreicht |
|---|---|---|---|
| Findet der zweite Durchgang die Stunden wieder? | 17 von 18 (94 %) | 70 % | ja |
| Sind die Stunden richtig geschnitten? | 3 von 11 | 24 von 30 | nein |
| Trainingsfälle nach Messplan, alle Reihen | 0 | 500 (untere Grenze) | nein |
| dasselbe in der Nebenrechnung, höchstens drei je Reihe | 246 (74 bis 442) | 500 (untere Grenze) | nein |

- **43 von 50 Reihen enthalten keine abgrenzbare Stunde.** Es sind überwiegend Lernpfade, Materialsammlungen, Modulübersichten und kurze Projektbeschreibungen, oft nur mit
  einer Gesamtdauer. Die übrigen 7 ergaben 18 Stunden, 15 davon waren lang und genau genug zum Auswerten.
- **Schwäche des Messplans:** Die Eingabe kündigte jedes Stück als „Stunde aus dieser Reihe“ an. Die Auswertung nannte deshalb alle 15 `reihe-stunde`, und der Plan zählt nur `stunde`
  und `aktivitaet`. Die Null sagt also wenig. Die Nebenrechnung lässt `reihe-stunde` zu. Sie entstand erst nach Sicht dieser Einordnung: 14 Stunden bestätigt, 3 davon schon im
  Training, es bleiben 11 aus 5 Reihen (hochgerechnet 270, Bereich 74 bis 491).
- **Kontrolle an diesen 11** (`reihen-kontrolle.csv`): 7 der 8 Fehler stammen aus zwei Zeitschriften-PDF mit vermischten Spalten. Die Kette passte immer, die Anfrage nur in 4 Fällen, meist
  weil die Stufe aus den WLO-Daten falsch war.
- **Unsicherheit:** Der zweite Durchgang fand 24 Stunden, auch in drei Reihen, in denen der erste keine sah. Selbst ein Drittel mehr Fälle erreicht die Schwelle nicht.
- Für spätere Läufe: Stunden derselben Reihe nie im selben Aufruf auswerten. In einem Fall geriet Inhalt der Nachbarstunde in die Anfrage.

Verbrauch: rund 1,15 Mio. Tokens, das Wochenkontingent stieg von 78 auf 79 %.
