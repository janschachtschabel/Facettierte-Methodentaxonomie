# Ergeben sich auch andere Elemente, etwa Ketten? (25.12.2026)

Grundlage: die vorhandenen Ergebnisse aller 34.689 Abläufe, beschriftet von Sonnet 5.6. Keine neuen Modellaufrufe. Methoden und Ansätze stehen in `luecken-gesamt.md`; hier geht es um Ketten, Phasen, Lernhandlungen und Hilfen. Am Katalog ist nichts geändert.

**Das Wichtigste**

- **Ketten: ein Vorschlag.** Für Angebote mit Kindern unter drei Jahren fehlt eine passende Kette: 68 % dieser Abläufe passen höchstens mittelmäßig (Passung bis 6), bei Kindern ab drei Jahren 30 %, in allen übrigen Stufen zusammen 9 %.
- **Sonst keine neue Kette.** Außerhalb des Elementarbereichs steckt hinter schwacher Passung meist eine Folge, die es schon gibt.
- **Lernhandlungen: ein Vorschlag.** „Vermuten / Vorhersagen“ fehlt als Wert. Es kommt in 8.320 Abläufen (24 %) vor und landet meist bei „erklären“ oder „beschreiben“.
- **Phasen: keine Lücke.** Nur zwei Stellen von 236.755.
- **Hilfen: kein neuer Grundtyp belegt.** Drei wiederkehrende Formen sollten aber als Unterarten geprüft werden: weniger Umfang, Zusatzaufgabe, Aussteigen oder Passen.

## 1. Übersicht je Elementart

Passung in Prozent der auswertbaren Stellen. „Lücke“: Stellen / Abläufe. „Zufällig“ sind die 33.089 Abläufe ohne gezielte Auswahl.

| Elementart | Auswahl | Stellen | ungültig | 0 | 1–4 | 5–7 | 8–10 | Lücke ab 6 | Lücke ab 7 |
|---|---|---|---|---|---|---|---|---|---|
| Kette | alle | 34.689 | 220 | 0,0 | 0,1 | 40,1 | 59,8 | 9 / 9 | 2 / 2 |
| Kette | zufällig | 33.089 | 215 | 0,0 | 0,1 | 40,7 | 59,2 | 9 / 9 | 2 / 2 |
| Phase | alle | 236.755 | 3.008 | 0,0 | 0,2 | 37,9 | 61,9 | 2 / 2 | 0 / 0 |
| Phase | zufällig | 223.923 | 2.731 | 0,0 | 0,2 | 37,7 | 62,1 | 2 / 2 | 0 / 0 |
| Methode | alle | 128.528 | 135 | 6,9 | 15,7 | 49,6 | 27,8 | 7.922 / 6.707 | 1.971 / 1.838 |
| Methode | zufällig | 122.008 | 126 | 6,8 | 15,6 | 49,8 | 27,8 | 7.368 / 6.260 | 1.821 / 1.705 |
| Ansatz | alle | 192.770 | 810 | 14,0 | 21,2 | 39,1 | 25,7 | 5.016 / 4.364 | 984 / 929 |
| Ansatz | zufällig | 183.459 | 754 | 13,9 | 21,3 | 39,2 | 25,6 | 4.711 / 4.109 | 914 / 863 |
| Lernhandlung | alle | 192.211 | 5.408 | 0,0 | 3,7 | 56,3 | 40,0 | 25 / 25 | 0 / 0 |
| Lernhandlung | zufällig | 183.433 | 5.077 | 0,0 | 3,8 | 56,5 | 39,8 | 23 / 23 | 0 / 0 |
| Hilfe | alle | 58.534 | 2.737 | 0,8 | 12,0 | 46,7 | 40,5 | 103 / 98 | 2 / 2 |
| Hilfe | zufällig | 55.274 | 2.547 | 0,8 | 12,2 | 46,3 | 40,6 | 100 / 95 | 2 / 2 |

- Bei „Ansatz“ sind 100.910 Stellen (zufällig 96.337) gar kein Ansatz; sie zählen nicht zur Passung.
- **Die Lückenzahlen sind zwischen den Arten nicht vergleichbar.** Methoden und Ansätze hatten höchstens fünf Kandidaten und durften leer bleiben. Ketten, Phasen, Lernhandlungen und Hilfen kamen aus einer vollständigen, breiten Liste; dort findet das Modell fast immer etwas. Wenige Lücken beweisen also keinen vollständigen Katalog.
- Phasen und Hilfen, die eine frühere Zuordnung schon sicher bestimmt hatte, wurden nicht bewertet. Die Zahlen beschreiben die schwierigeren Stellen.

## 2. Gruppen mit Lücke ab 6

Gelesen sind alle 139 Stellen mit Lücke ab 6 (Kette, Phase, Lernhandlung, Hilfe). Abgeglichen mit `data/ketten.json`, `data/fmt4/ablaufmuster.json`, `data/vocab.json`, den Vokabularen in `data/fmt4`, `teilgruppen-bedarf.json` und dem Methodenkatalog.

| Gruppe | Art | Stellen | Abläufe | Urteil |
|---|---|---|---|---|
| Vermuten / Vorhersagen | Lernhandlung | 21 | 21 | **fehlt** in `actions.json`. Als Methode vorhanden (`vermutungen-sammeln`, `vorhersage-aufgabe`, `vbe`). |
| Umfang oder Anforderung vorübergehend senken | Hilfe | 23 | 20 | **vorhanden an anderer Stelle**, nur grob: `diff.content`, `diff.pace`. Als Hilfe nicht benennbar. |
| Aussteigen, Passen, Schutz vor Offenlegung | Hilfe | 16 | 16 | **vorhanden an anderer Stelle**, nur grob: `part.optional` (freiwillige Teilnahme). Der Schutzgedanke fehlt. |
| Zusatzaufgabe für Schnelle | Hilfe | 14 | 14 | **vorhanden an anderer Stelle**: `diff.content`, `diff.pace`. Streng genommen keine Hilfe, sondern Differenzierung. |

Unter zehn Abläufen, daher ohne Urteil: Gefühle begleiten (7), verdeckte oder gestufte Information (7), handlungsbegleitendes Sprechen (6), ergebnisabhängig nachfördern (6), Ritual als Kette (5), Ruhe oder Ritual als Lernhandlung (4), sinnliches Erkunden oder freie Bewegung als Kette (4). Gefühle begleiten und handlungsbegleitendes Sprechen kommen nur im Elementarbereich vor.

**Gegenprobe über den Namen der Stelle**, unabhängig vom Lückenwert:

| Gruppe | Stellen | Abläufe | wie zugeordnet |
|---|---|---|---|
| Vermuten / Vorhersagen (Lernhandlung) | 9.009 | 8.320 | erklären 3.607, beschreiben 1.587, begründen 674, vergleichen 464, übrige 2.677; nur 11 % mit Passung ab 8 (alle Lernhandlungen: 40 %) |
| Umfang oder Anforderung senken (Hilfe) | 4.711 | 4.584 | Zugang 2.190, Gerüst 1.255, Anleitung 1.203: Das Modell ordnet uneinheitlich zu |
| Zusatz oder Erweiterung (Hilfe) | 2.055 | 1.979 | Anleitung 1.559, Gerüst 225; 76 % mit Passung bis 4 |
| Aussteigen, Passen, Schutz (Hilfe) | 670 | 644 | Zugang 434, Anleitung 153; 31 % mit Passung bis 4 |

Die Gegenprobe sucht Wörter im Namen der Stelle. Von 20 gelesenen Vermuten-Stellen meinten alle das Äußern oder Bilden einer Vermutung, oft zusammen mit einer zweiten Tätigkeit. Die anderen drei Zeilen sind nicht nachgelesen und als Größenordnung zu verstehen.

**Vorschlag L1, Lernhandlung „vermuten / vorhersagen“:** Lernende legen sich vor der Klärung auf eine begründete Erwartung fest. Abgrenzung: Erklären setzt das Ergebnis oder den Zusammenhang voraus, Beschreiben bleibt beim Sichtbaren, Erkunden ist offen und ohne Festlegung.

## 3. Ketten unabhängig vom Lückenwert

### Passung je gewählter Kette

| Kette | Abläufe | Median | Passung bis 4 | Passung bis 6 |
|---|---|---|---|---|
| konzeptaufbau | 6131 | 8 | 0,1 % | 11,3 % |
| anwendung-sicherung-transfer | 3764 | 8 | 0,0 % | 16,3 % |
| direkte-instruktion | 2712 | 8 | 0,0 % | 7,3 % |
| vollstaendige-handlung | 1976 | 8 | 0,0 % | 16,1 % |
| urteilsbildung | 1972 | 8 | 0,1 % | 6,7 % |
| produktion | 1824 | 8 | 0,3 % | 20,1 % |
| abgleich-einzelpruefung | 1782 | 8 | 0,0 % | 2,4 % |
| kooperatives-lernen | 1637 | 7 | 0,0 % | 14,6 % |
| experiment | 1451 | 9 | 0,0 % | 4,9 % |
| fertigkeit-bewegung | 1386 | 8 | 0,1 % | 12,0 % |
| erfahrung | 1232 | 7 | 1,0 % | 44,3 % |
| sprechen | 1191 | 8 | 0,1 % | 10,6 % |
| sicherung-vor-anwendung | 1162 | 8 | 0,0 % | 3,9 % |
| text-medienanalyse | 1019 | 8 | 0,0 % | 3,1 % |
| quellenarbeit | 803 | 8 | 0,0 % | 5,1 % |
| rezeption | 767 | 8 | 0,4 % | 10,4 % |
| prozedur | 707 | 8 | 0,0 % | 9,8 % |
| problemloesen | 610 | 7 | 0,0 % | 37,2 % |
| fuenf-e | 473 | 7 | 0,0 % | 29,0 % |
| spielbasiert | 461 | 7 | 0,0 % | 40,1 % |
| simulation | 364 | 7 | 0,0 % | 28,3 % |
| sel-regulation | 271 | 8 | 0,0 % | 13,7 % |
| design-zyklus | 140 | 9 | 0,0 % | 9,3 % |
| faktenwissen | 121 | 7 | 0,0 % | 19,0 % |
| aufgabenbasiert | 117 | 6 | 0,0 % | 65,0 % |
| diagnose-nachsteuerung | 78 | 8 | 0,0 % | 12,8 % |
| erkundung | 76 | 8,5 | 2,6 % | 15,8 % |
| projektlernen | 55 | 7 | 0,0 % | 36,4 % |
| kondition-training | 48 | 9 | 0,0 % | 10,4 % |
| entscheiden | 48 | 8 | 0,0 % | 6,2 % |
| pruefungsvorbereitung | 30 | 8 | 0,0 % | 6,7 % |
| pbl-siebensprung | 24 | 6 | 0,0 % | 79,2 % |
| recherche | 14 | 8 | 0,0 % | 14,3 % |
| diagnostizieren-foerdern | 14 | 7 | 0,0 % | 35,7 % |
| peer-review-feedback | 8 | 7 | 0,0 % | 25,0 % |
| auftakt | 1 | 8 | 0,0 % | 0,0 % |

4.663 Abläufe (14 %) haben eine Kettenpassung bis 6. Anteil je Stufe:

| Elementar | Hochschule | Beruf | Erwachsene | Primar | Sek I | Sek II |
|---|---|---|---|---|---|---|
| 40 % (1.919) | 13 % (642) | 12 % (605) | 12 % (584) | 8 % (382) | 6 % (305) | 5 % (226) |

### Die 20 häufigsten Folgen bei Passung bis 6

Aufeinanderfolgende gleiche Funktionen sind zusammengezogen, Organisation und Alternativen weggelassen. Wo Sonnet eine Phase nicht bewertet hat, gilt die frühere sichere Zuordnung. Die 4.663 Abläufe verteilen sich auf 1.742 verschiedene Folgen; die 20 häufigsten decken 1.590 ab.

| Nr. | Folge | Passung bis 6 | alle mit dieser Folge | Anteil Elementar | gelesener Typ |
|---|---|---|---|---|---|
| 1 | orientierung → erwerb → anwendung → konsolidierung | 343 | 983 | 94 % | Angebot im Elementarbereich |
| 2 | orientierung → verstehen → anwendung → konsolidierung | 167 | 469 | 95 % | Angebot im Elementarbereich |
| 3 | orientierung → erwerb → verstehen → anwendung → konsolidierung | 160 | 502 | 87 % | Angebot im Elementarbereich |
| 4 | orientierung → erwerb → anwendung → konsolidierung → diagnose | 154 | 1546 | 14 % | Input, Fallarbeit, Vorstellen, Einzelprüfung |
| 5 | orientierung → anwendung → konsolidierung | 145 | 291 | 100 % | Angebot im Elementarbereich |
| 6 | orientierung → erwerb → anwendung → verstehen → konsolidierung | 84 | 197 | 100 % | Angebot im Elementarbereich |
| 7 | orientierung → erwerb → verstehen → anwendung → konsolidierung → diagnose | 74 | 558 | 7 % | gemischt |
| 8 | orientierung → erwerb → anwendung → konsolidierung → diagnose → konsolidierung | 50 | 856 | 0 % | Input, Fallarbeit, Vorstellen, Einzelprüfung |
| 9 | orientierung → anwendung → verstehen → konsolidierung | 49 | 88 | 100 % | Angebot im Elementarbereich |
| 10 | orientierung → anwendung → metakognition | 40 | 121 | 98 % | Angebot im Elementarbereich |
| 11 | orientierung → erwerb → anwendung → problemloesen → konsolidierung → diagnose | 37 | 256 | 0 % | Input, Fallarbeit, Vorstellen, Einzelprüfung |
| 12 | orientierung → erwerb → anwendung → konsolidierung → anwendung → konsolidierung → diagnose | 36 | 305 | 0 % | Input, Fallarbeit, Vorstellen, Einzelprüfung |
| 13 | orientierung → verstehen → anwendung → konsolidierung → diagnose | 36 | 339 | 19 % | gemischt |
| 14 | orientierung → verstehen → erwerb → anwendung → konsolidierung | 33 | 136 | 76 % | Angebot im Elementarbereich |
| 15 | orientierung → erwerb → anwendung → metakognition | 32 | 219 | 88 % | Angebot im Elementarbereich |
| 16 | orientierung → erwerb → verstehen → konsolidierung | 32 | 121 | 100 % | Angebot im Elementarbereich |
| 17 | orientierung → anwendung → verstehen → anwendung → konsolidierung | 32 | 66 | 97 % | Angebot im Elementarbereich |
| 18 | orientierung → erwerb → problemloesen → konsolidierung → diagnose | 29 | 113 | 0 % | Input, Fallarbeit, Vorstellen, Einzelprüfung |
| 19 | orientierung → verstehen → anwendung → metakognition | 29 | 77 | 90 % | Angebot im Elementarbereich |
| 20 | orientierung → verstehen → anwendung → verstehen → konsolidierung | 28 | 75 | 100 % | Angebot im Elementarbereich |

Je Folge habe ich zehn zufällige Abläufe gelesen, zusammen 200: Titel und Rahmen, alle Phasentitel und den Anfang jeder Phasenbeschreibung, nicht den vollen Text.

### Befund A: Angebote im Elementarbereich

- 13 der 20 Folgen bestehen fast nur aus Elementarangeboten (76 bis 100 %). Die Folge der Funktionen ist dort wenig aussagekräftig; entscheidend ist das Alter.

| Alter | Abläufe | Passung bis 6 | Median |
|---|---|---|---|
| unter drei Jahren (Krippe) | 1.213 | **68 %** | 6 |
| ab drei Jahren | 3.498 | 30 % | 7 |

  Das Alter ist aus dem Kopf des Ablaufs erkannt, 59 Abläufe blieben offen.
- **Unter drei Jahren steckt eine eigene, wiederkehrende Folge.** Das Modell verteilt sie auf sieben und mehr Ketten (Erfahrung 284, Spielbasiert 193, Bewegung 173, Konzeptaufbau 153, Produktion 102). Zwölf weitere Krippenangebote gelesen: Alle beginnen mit Begrüßung oder einem Gegenstand, haben als Kern freiwilliges Wahrnehmen und Mitmachen und enden mit gemeinsamem Ausklang, Aufräumen oder Abschied. Eine Lernkontrolle ist die Ausnahme (Diagnose in 8 % der Abläufe).

**Vorschlag K1, Kette „Angebot für Kinder unter drei“ (Arbeitstitel):**

1. Ankommen: vertrautes Lied, Figur oder Begrüßung
2. Einen Gegenstand oder eine Handlung zeigen und Neugier wecken
3. Frei wahrnehmen, erkunden und mitmachen; Zuschauen ist erlaubt, die Fachkraft begleitet mit Worten
4. In ein bis zwei weiteren Zugängen wiederholen: Bewegung, Klang, Gestalten
5. Ruhig ausklingen lassen, aufräumen, verabschieden

| nächste Kette | Unterschied |
|---|---|
| `spielbasiert` | Kein Spiel mit Regeln und kein Versprachlichen durch die Kinder als Ziel |
| `erfahrung` | Kein Austausch über Erlebtes, keine Folgerung für das eigene Handeln |
| `erkundung` | Kein Auftrag, kein Festhalten und Auswerten von Befunden |
| `fertigkeit-bewegung` | Keine Bewegung, die verbessert werden soll |

- **Ab drei Jahren: keine neue Kette.** Typisch sind hier mehrere kurze Zugänge zum selben Thema (Geschichte, Bewegung, Zählen, Gestalten). Das trennt gut und schlecht passende Abläufe aber kaum: Mindestens drei Zugänge haben 40 % der Elementarabläufe mit Passung bis 6 und 31 % derer ab 8. Es spricht eher für eine Variante bestehender Ketten.

### Befund B: Input, Fallarbeit, Vorstellen, Einzelprüfung

- Fünf der 20 Folgen (Nr. 4, 8, 11, 12, 18) zeigen überwiegend dieselbe Stunde aus Beruf, Hochschule und Erwachsenenbildung: Einstieg, kurzer Fachinput, Fallarbeit in Gruppen, Vorstellen und Sichern, Exit-Ticket.
- **Keine neue Kette:** `abgleich-einzelpruefung` hat im Kern diese Schritte. Das Modell wählte stattdessen oft `anwendung-sicherung-transfer` oder `vollstaendige-handlung`; der Übertragungsschritt oder das Ausführen ist dann häufig nicht zu erkennen.
- Zahl dazu: Außerhalb des Elementarbereichs enden 1.585 der schwach passenden Abläufe mit einer Einzelprüfung. 361 davon tragen die Transferkette, aber nur 164 dieser 361 enthalten eine Phase „Problemlösen / Transfer“.
- Mehrere gelesene Abläufe ersetzen die Fallarbeit durch Rollenspiele in Runden mit Rollenwechsel. Das ist eine Methode innerhalb der Kette oder `simulation`, keine eigene Kette.

### Befund C: übrige Folgen

- Nr. 7 und 13 sind gemischt: **keine neue Kette**. Bei Nr. 7 sind es vor allem Sprachstunden mit Wortschatz, Lesen, Üben und Sprechen, für die es `sprechen`, `aufgabenbasiert` und `rezeption` gibt.
- `aufgabenbasiert` (65 %) und `pbl-siebensprung` (79 %) haben hohe Anteile schwacher Passung, aber wenige Abläufe (117 und 24). Hier wurde vermutlich die Kette für Stunden gewählt, die ihr Format nur teilweise erfüllen. Das ist eine Vermutung; ich habe diese Abläufe nicht eigens gelesen.

## Grenzen

- Passung und Lücke stammen von einem Modell, die Urteile hier von einer KI. K1 und L1 sind Vorschläge für die fachliche Prüfung.
- Die Abläufe sind synthetisch. Häufigkeiten zeigen, was in diesen Texten vorkommt, nicht was in Kitas und Schulen üblich ist.
- Kommen K1 oder L1 in den Katalog, fehlen sie in den jetzigen Trainingsdaten; die betroffenen Abläufe müssten neu zugeordnet werden.
