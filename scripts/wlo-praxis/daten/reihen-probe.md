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
