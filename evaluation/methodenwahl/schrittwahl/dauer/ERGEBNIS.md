# Dauer, Verlustgründe und Obergrenze der Leitmethode (M1–M3, 1.1.2027)

Messungen zur Frage, wie viel der Methodenwahl an der Stundendauer hängt, warum verwendete Methoden nicht in den Plan kommen
und wie viel eine „Leitmethode zuerst“ höchstens gewinnen kann. Texte und Urteile je Fall bleiben privat; hier stehen nur
Zählungen. Stand des Kerns: main d73ef32c (Schrittfaktor 1,5, Spezialregel „eng“, Phasenteil aus). Bootstrap mit 2.000
Ziehungen über Anbieter (WLO) bzw. Abläufe, Seed 42; „gesichert“ heißt: der Bereich (2,5 % bis 97,5 %) schließt 0 aus.

Dateien: `m1b-dauer.json` (bekannte Dauer je Satz), `m1c-dauer.json` (mit und ohne Dauer, gepaart, je Band),
`m1c-fest.json` (zeitMin fest 45/60/90 an allen WLO- und D2-Fällen), `m2-m3.json` (Verlustgründe, Obergrenze).
Skripte: `scripts/methodenwahl/schrittwahl/dauer/`, dazu `messen.mts --dauer/--zeitfest/--mitdauer`, `verlust.mts --dauer/--train`.

## M1a: Die Dauer fehlt in allen Anfragen

Keine der gemessenen Anfragen übergab zeitMin (WLO 0 von 1.675, D2 0 von 325, zurückgehalten 0 von 6.863, Training 0 von
2.000). Die App plante also jede Stunde mit 45 Minuten (STANDARD_STUNDE_MIN).

## M1b: Wo die Dauer bekannt ist

| Satz | Quelle | bekannt | ≤ 45 | 46–90 | 91–180 | Median |
|---|---|---|---|---|---|---|
| WLO | dauer_min der Bewertung | 30 von 1.675 | 10 | 15 | 5 | 90 |
| WLO | Zeitleser der App auf „Ziel (Anfrage)“ | 514 | 246 | 246 | 22 | 60 |
| WLO | zusammen (dauer_min vor Leser) | 521 | 247 | 248 | 26 | 60 |
| D2 | zusammen | 88 von 325 | | | | 85 |
| zurückgehalten | Summe der Phasenminuten | 3.447 von 6.863 | 1.436 | 1.575 | 426 | 60 |
| zurückgehalten | Zeitleser auf der Kurzanfrage, sonst Phasensumme | 6.836 | | | | |
| Training, Stichprobe 2.000 | Phasensumme / Leser, sonst Phasensumme | 987 / 1.990 | | | | 60 |

- Der Zeitleser der App stimmt an den 30 Fällen mit dauer_min in 18 überein, in 5 nicht (30→45, 45→90, 90→120, 180→90,
  180→90) und findet in 7 nichts. Phasenminuten als Stundendauer: 0 gefunden (zwei Verdachtsfälle von Hand geprüft, beides
  Stundenthemen).
- Gesperrte WLO-Testfälle: Die Bewertung hat 274 Zeilen, 4 davon sind gesperrte Testfälle. Sie wurden nur gezählt; seit dem
  Fund wird vor dem Einlesen über `auswertung-auswahl.csv` (nur teil=offen) gefiltert.
- M1c und M2 nutzten für die Abläufe noch die Phasensumme; L1 bis L3 nutzen den Leser auf der Kurzanfrage (Abweichung zur
  Phasensumme meist um wenige Minuten, weil die Phasen die Stunde nicht ganz füllen).

Trainingsabläufe, an denen Gewichte gewählt wurden: Die Abläufe 1 bis 1.000 (Wahl von λ für A–C, c für D und λ der
Abfolge) sind alle Elementarbereich (B1), ebenso 1 bis 2.000 der früheren Verlustmessung. D lernte an 1.000 bis 9.000
(B1 3.008, B2 3.930, B3 1.062). Die neue Stichprobe (2.000, Seed 42) ist über die Stufen verteilt (B1 291, B2 260, B3 299,
B4 293, B5 274, B6 301, B7 282).

## M1c: Mit echter Dauer

Gepaart, nur Fälle mit bekannter Dauer; WLO Maß 1 (verwendete Einzelmethode im Plan), Abläufe Maß 4; „passt gut“ je Fall.

| Satz | Band | Fälle | Maß, ohne → mit | Unterschied | „passt gut“ |
|---|---|---|---|---|---|
| WLO | alle | 521 | 18,9 → 18,1 | −0,8 (−13,3; 6,5) | −2,9 (−14,2; 4,9) |
| WLO | ≤ 45 min | 247 | 24,2 → 12,4 | −11,8 (−28,2; 0,0) | −11,4 (−30,6; −0,2) gesichert schlechter |
| WLO | 46–90 min | 248 | 14,9 → 23,2 | +8,4 (4,2; 12,2) gesichert besser | +5,4 (0,6; 11,1) gesichert besser |
| WLO | 91–180 min | 26 | | +10,0 (−4,2; 20,7) | |
| D2 | alle | 88 | | +6,3 (−0,8; 15,1) | |
| D2 | 46–90 min | | | +12,7 (3,4; 23,4) gesichert besser | |
| zurückgehalten | alle | 3.447 | 17,0 → 17,6 | +0,6 (0,2; 0,9) gesichert besser | −1,5 (−2,2; −0,7) gesichert schlechter |

- Kurze Stunden verlieren, weil die Schrittzeit greift: Bei 30–39 min fällt Maß 1 von 37,8 auf 2,2 %, bei 40–44 min von
  52,9 auf 11,8 % (überwiegend ein Anbieter, Geschichte, 40 min: die typische Methode passt nicht mehr unter das 1,5-Fache
  der Schrittzeit).
- Unter etwa 25 min bildet die App keinen Schrittplan, sondern Vorschläge für eine Phase (328 der 3.447 Abläufe).
- Fest eingesetzte Dauer an allen 1.675 WLO-Fällen: 45 min gleicht „ohne“ in jedem Plan (Prüfung). 60 min: Maß 1 +4,7
  (2,9; 7,2), „passt gut“ +9,5. 90 min: Maß 1 +9,0 (7,1; 11,1), „passt gut“ +6,4. D2 bei 90 min: +6,6 (2,8; 11,3).

## M2: Warum die verwendete Methode fehlt

Anteile der verwendeten Einzelmethoden („Ziele“) in Prozent; „mehrfach“ zählt jeden Grund, „allein“ nur den einzigen.

| Satz | Ziele | gewählt | danach zurückgestellt | Schrittzeit mehrfach / allein | Kontextfilter mehrfach / allein |
|---|---|---|---|---|---|
| WLO ohne Dauer | 2.364 | 15,8 | 49,9 | 73,3 / 20,4 | 42,3 / 6,8 |
| WLO mit Dauer (bekannt) | 739 | 18,9 → 18,1 | 50,2 → 44,8 | 71,7 → 56,8 / 21,6 → 15,4 | 45,8 → 47,1 / 7,3 → 11,8 |
| D2 mit Dauer (bekannt) | 127 | 17,3 → 23,6 | 48,8 → 39,4 | 66,1 → 52,0 | |
| Training ohne Dauer | 8.683 | 19,4 | 28,1 | 53,2 / 30,0 | 31,9 / 15,6 |
| Training mit Dauer (bekannt) | 4.215 | 18,7 → 19,1 | 27,4 → 22,8 | 51,7 → 35,2 / 28,2 → 15,8 | 31,8 → 39,0 / 15,4 → 19,8 |

- Mit Dauer sperrt die Schrittzeit seltener, dafür erreicht die Methode öfter den Kontextfilter.
- Kontextfilter allein, WLO: monolith 20,0 (mit Dauer 11,2 → 3,8), anlass-fehlt-karikatur 13,2, anlass-fehlt-kreativ 9,0,
  fremdVorab 6,8, anlass-fehlt-rechnerraum 6,6. Training: einsatzposition-abschluss 46,5 (mit Dauer 52,4).
- Kein Kandidat mit passender Lernfunktion: WLO 4,9, Training 15,1.

## M3: Obergrenze der Leitmethode

„Plan+Kk“: schon im Plan oder an einem Hauptschritt nur wegen der Schrittzeit zurückgestellt und unter den ersten k dieser
Kandidaten (nach Methodenwert zur Stunde). Das ist eine Obergrenze: je Plan wird nur eine Leitmethode gesetzt, und sie muss
die verwendete sein.

| Satz | Ziele | im Plan | Plan+K1 | Plan+K3 | Plan+K5 | Plan+K10 |
|---|---|---|---|---|---|---|
| WLO ohne Dauer | 2.337 | 16,0 | 23,3 | 29,9 | 33,2 | 36,5 |
| WLO mit Dauer | 725 | 18,5 | 26,3 | 31,9 | 35,3 | 39,2 |
| D2 mit Dauer | 127 | 23,6 | 28,3 | 33,9 | 39,4 | 44,9 |
| Training ohne Dauer | 8.216 | 20,5 | 25,5 | 31,1 | 34,3 | 39,9 |
| Training mit Dauer | 3.760 | 21,3 | 25,3 | 31,0 | 34,4 | 39,7 |

Im ganzen Katalog (ohne Großformen) steht die verwendete Methode nach Methodenwert bei WLO in 30,6 % auf Platz 1 und in
61,7 % unter den ersten 5 (Training 8,4 und 26,6). Bei WLO ist der Methodenwert also selten der Engpass; es sind
Schrittzeit und Kontextfilter.
