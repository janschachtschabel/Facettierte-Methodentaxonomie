# Lesen und Zuordnung getrennt geprüft

Goldsatz 3.2.0: 199 Texte mit den Angaben, die im Text stehen (Entwicklerpaket FMT 3.2, konstruierte Texte einer Person). Fachnamen-Reihe: 79 Schreibweisen.

## Aussage zur Qualität

**Lesen: gut bei den Zahlen, blind für die Lernhandlung.**
- Zeit (92 %), Klassenstufe (92 %), Fach (83 %) und Anzahl (79 %) liest die App zuverlässig.
- Nach der Regel E der Referenz stehen 29 gelesene Angaben nicht so im Text:
  - 13 betreffen Kategorien, die der Text gar nicht nennt.
  - 16 haben einen anderen Wert als erwartet. Meist sind das Auslegungen (siehe unten).
- Die Lernhandlung (F03) liest die App gar nicht. Sie fehlt in allen 156 Texten, die eine nennen, und ist im Goldsatz eine kritische Kategorie. Nach der Abnahmeregel der Referenz (`pruefe_leser_32.py`: nichts erfinden, nichts Kritisches verlieren) ist der Leser damit **nicht abnahmefähig**.
- Dazu kommen gut 30 seltene Kategorien, die die App nie liest, etwa Austausch, Geräte, Risiko, Ausschluss und Teilgruppen.
- Insgesamt trifft die App 58 % der verlangten Angaben.

Die abweichenden Werte sind meist Auslegungsfragen:
- „4 Stunden“ liest die App als vier Schulstunden zu 45 Minuten (180 min), der Goldsatz als 240 min.
- Mehrere Termine („4 mal 45 Minuten“) zählen nur einmal.
- „Deutsch A2“ im VHS-Kurs wird zu Deutsch statt DaZ.

**Fachnamen:** 67 % der Schreibweisen werden erkannt.
- Es fehlen vor allem Kürzel (Ma, De, E, Ch, Ph, Info, Reli, Ek, BK, SU, HSU) sowie „Technik“ und „Werte und Normen“.
- „Politik und Wirtschaft“ wird zu Wirtschaft.

**Zuordnung: solide, sobald eine Ablaufvorlage gewählt ist; die Lernhandlung allein steuert aber zu wenig.** Bei vorgegebenen Werten bestehen 48 % der Ergebnisse alle Prüfungen.

Wenn ein Ablauf entsteht (95 Fälle), stimmt die Form:
- Zeitbudget 99 %
- Validator 99 %
- keine Warnung der Ablaufprüfung 100 %
- kein fachfremdes Element 100 %

Die Schwächen liegen an zwei Stellen:
- **Keine Ablaufvorlage:** In 45 Fällen mit 30 Minuten oder mehr entsteht nur eine einzelne Phase. Die Lernhandlung (etwa erklären, lesen, Rückmeldung geben, das eigene Lernen steuern) führt allein zu keiner Ablaufvorlage.
- **Lernhandlung fehlt im Ablauf:** Nur in 56 % der Abläufe steckt eine Methode mit der verlangten Lernhandlung. An fehlenden Daten liegt das nicht, denn 313 von 314 Methoden tragen eine Lernhandlung und jede verlangte Handlung hat mindestens 9 Methoden. Es liegt an der Auswahl: Die Ablaufvorlage und ihre Schritte bestimmen die Kandidaten, die Lernhandlung ordnet sie nur nach.

**Der Freitext liefert heute bessere Ergebnisse als die vorgegebenen Werte** (64 % gegenüber 48 %). Die Ablaufplanung stützt sich noch auf ältere Signale aus dem Text (Zielart, Ansatz, Verben), die der Eingabevertrag nicht enthält. Von den 71 schlechten Ergebnissen aus dem Text sind 24 aus den Werten gut, was auf das Lesen deutet. 47 sind auch aus den Werten schlecht, was auf die Zuordnung deutet. Das ist ein Hinweis, kein Beweis, weil der Text mehr Signale trägt als die Werte.

**Grenzen der Prüfung:**
- Der Goldsatz besteht aus konstruierten Texten einer Person, ohne Zweitprüfung.
- Die Kriterien sind automatisch prüfbar und sagen nichts über die didaktische Güte. Dafür braucht es eine Fachperson oder ein Bewertungsraster.
- Die Lernhandlungen der Methoden sind überwiegend nur von einer KI geprüft (643 von 726 Aussagen).

**Hebel, nach Wirkung geordnet:**
1. Die Lernhandlung aus dem Text lesen. Die Verben stehen mit Beleg im Goldsatz und können als Grundlage für eine Tabelle Verb → Lernhandlung dienen.
2. Jede Lernhandlung auf eine Ablaufvorlage abbilden und in den Schritten bevorzugt Methoden mit der verlangten Lernhandlung wählen.
3. Kürzel der Fächer ergänzen.
4. Mehrere Termine und die Bedeutung von „Stunden“ klären: Schulstunden oder Zeitstunden?

## Ergebnis

- **Lesen:** 58 % der verlangten Angaben getroffen (515 von 892). Nach der Regel E der Referenz 29 Angaben ohne Grundlage im Text, davon 13 in Kategorien, die der Text nicht nennt, und 16 mit anderem Wert. 207 kritische Angaben verloren. 31 von 199 Texten fehlerfrei (Übersehenes zählt nur, wenn es kritisch ist).
- **Fachnamen:** 67 % erkannt (53 von 79).
- **Zuordnung aus vorgegebenen Werten:** 48 % der Ergebnisse bestehen alle Prüfungen (96 von 199; 95 Abläufe, 104 einzelne Phasen).
- **Zuordnung aus dem Freitext (ganze Kette):** 64 % (128 von 199).
- **Schlechte Ergebnisse aus dem Text:** in 24 Fällen ist das Ergebnis aus den Werten gut, aus dem Text nicht (Hinweis auf das Lesen); in 47 Fällen ist es auch aus den Werten schlecht (Hinweis auf die Zuordnung). 56 Fälle sind nur aus dem Text gut: der Text trägt Signale, die die Werte nicht haben, die Zuordnung ist also kein sauberer Vergleich mit perfektem Lesen.

## 1 Lesen je Kategorie

| Kategorie | verlangt | getroffen | falsch gelesen | übersehen | erfunden | Trefferquote |
|---|---:|---:|---:|---:|---:|---:|
| zeit | 169 | 155 | 14 | 0 | 5 | 92 % |
| stufe | 168 | 154 | 1 | 13 | 0 | 92 % |
| handlung | 156 | 0 | 0 | 156 | 0 | 0 % |
| anzahl | 146 | 115 | 0 | 31 | 2 | 79 % |
| fach | 92 | 76 | 1 | 15 | 3 | 83 % |
| austausch | 18 | 0 | 0 | 18 | 0 | 0 % |
| handlung2 | 14 | 0 | 0 | 14 | 0 | 0 % |
| termine | 10 | 1 | 0 | 9 | 0 | 10 % |
| geraete | 10 | 0 | 0 | 10 | 0 | 0 % |
| lehrkraft_handlung | 9 | 0 | 0 | 9 | 0 | 0 % |
| vorwissen | 8 | 8 | 0 | 0 | 1 | 100 % |
| raum | 6 | 4 | 0 | 2 | 0 | 67 % |
| teilnahme_ort | 6 | 0 | 0 | 6 | 0 | 0 % |
| risiko | 5 | 0 | 0 | 5 | 0 | 0 % |
| wahl | 5 | 0 | 0 | 5 | 0 | 0 % |
| faehigkeit_lesen | 5 | 2 | 0 | 3 | 0 | 40 % |
| faehigkeit_schreiben | 5 | 0 | 0 | 5 | 1 | 0 % |
| aufgabenrahmen | 5 | 0 | 0 | 5 | 0 | 0 % |
| teilgruppe_bewegung | 5 | 0 | 0 | 5 | 0 | 0 % |
| struktur | 4 | 0 | 0 | 4 | 0 | 0 % |
| nachweis_bezug | 4 | 0 | 0 | 4 | 0 | 0 % |
| ausschluss | 4 | 0 | 0 | 4 | 0 | 0 % |
| netz | 4 | 0 | 0 | 4 | 1 | 0 % |
| teilnahme_zeit | 4 | 0 | 0 | 4 | 0 | 0 % |
| teilgruppe_hoeren | 4 | 0 | 0 | 4 | 0 | 0 % |
| ki | 4 | 0 | 0 | 4 | 0 | 0 % |
| nachweis_zweck | 3 | 0 | 0 | 3 | 0 | 0 % |
| sprachniveau | 3 | 0 | 0 | 3 | 0 | 0 % |
| nachweis | 3 | 0 | 0 | 3 | 0 | 0 % |
| netz_zuhause | 2 | 0 | 0 | 2 | 0 | 0 % |
| geraete_nutzung | 2 | 0 | 0 | 2 | 0 | 0 % |
| offenlegung | 2 | 0 | 0 | 2 | 0 | 0 % |
| sprache_unterricht | 2 | 0 | 0 | 2 | 0 | 0 % |
| lizenz | 1 | 0 | 0 | 1 | 0 | 0 % |
| ziel_haltung | 1 | 0 | 0 | 1 | 0 | 0 % |
| rechtsraum | 1 | 0 | 0 | 1 | 0 | 0 % |
| handlung_zuhause | 1 | 0 | 0 | 1 | 0 | 0 % |
| zeit_zuhause | 1 | 0 | 0 | 1 | 0 | 0 % |

Kritisch verloren je Kategorie:

- handlung: 156
- handlung2: 14
- risiko: 5
- faehigkeit_schreiben: 5
- teilgruppe_bewegung: 5
- ausschluss: 4
- teilgruppe_hoeren: 4
- ki: 4
- absicht: 4
- faehigkeit_lesen: 3
- offenlegung: 2
- handlung_zuhause: 1

### Beispiele falsch gelesener und erfundener Angaben

| Fall | Text | Kategorie | Soll | Gelesen |
|---|---|---|---|---|
| entwicklung:S11 | Klasse 7, Projektwoche Klima, vier Tage je 4 Stunden, Gruppen planen und erstellen ein Produkt, 28 | zeit | 960 | 180 |
| entwicklung:S14 | Klasse 9, Unterricht zu Hause per Video vorbereiten, Übung im Unterricht, kein Internet zu Hause bei einigen | netz | – | false |
| entwicklung:E01 | VHS Kurs, 12 Erwachsene, Deutsch A2, Termin beim Amt vereinbaren üben, 90 min | fach | daz | deutsch |
| entwicklung:X06 | Klasse 3, Unterrichtssprache Englisch (bilinguale Schule), Tiere vergleichen, 45 min | fach | sachunterricht | englisch |
| holdout093:V03 | Wir sitzen im Computerraum, ich suche nur Ideen für die Doppelstunde, 26 Lernende. | zeit | – | 90 |
| kritisch:L05 | Zu Hause rufen die Lernenden in 20 Minuten Vokabeln ab, im Unterricht wenden sie sie in 45 Minuten an; 26 Lernende. | zeit | 45 | 20 |
| neu:T004 | Kita, 6 Kinder, 15 Minuten Vorlesen, zwei Kinder sprechen kaum Deutsch | fach | – | deutsch |
| neu:T007 | Waldtag mit 20 Kindern aus der Kita, 3 Stunden, die Kinder erkunden den Wald | zeit | 180 | 135 |
| neu:T013 | Fahrradprüfung Klasse 4: ich mache das Linksabbiegen vor, 24 Kinder machen es nach, 2 Stunden | zeit | 120 | 90 |
| neu:T021 | Werken, Klasse 3, 18 Kinder bauen ein Vogelhaus, 4 mal 45 Minuten | zeit | 180 | 45 |
| neu:T022 | Klasse 4, Stationen zum Strom mit 3 Minuten Wechsel, 18 Kinder, 60 Minuten, 3 Messplätze, sie untersuchen | zeit | 60 | 3 |
| neu:T032 | Spanisch Anfänger Klasse 8, Dialoge im Café, 20 Minuten | vorwissen | – | keins |
| neu:T042 | Politik Klasse 10, Planspiel Gemeinderat, 25 Lernende, 4 Stunden, sie verhandeln | zeit | 240 | 180 |
| neu:T051 | Projekt Nachhaltigkeit Klasse 7, Biologie und Kunst zusammen, 28 Lernende, 6 mal 90 Minuten, sie planen und erstellen ein Produkt | fach | biologie | nachhaltigkeit |
| neu:T051 | Projekt Nachhaltigkeit Klasse 7, Biologie und Kunst zusammen, 28 Lernende, 6 mal 90 Minuten, sie planen und erstellen ein Produkt | zeit | 540 | 90 |
| neu:T057 | Chemie Klasse 12, offenes Forschen, 14 Lernende, 3 mal 90 Minuten, untersuchen | zeit | 270 | 90 |
| neu:T059 | Geschichte Klasse 13, Exkursion ins Stadtarchiv, 16 Lernende, 4 Stunden, Quellen analysieren | zeit | 240 | 180 |
| neu:T067 | Förderschule geistige Entwicklung, 6 Jugendliche, Pizza backen, Schritte vormachen und nachmachen, 2 Stunden | zeit | 120 | 90 |
| neu:T076 | Kfz-Klasse, 20 Azubis, Leittextmethode Bremsen, 4 Stunden, Arbeitsablauf planen | zeit | 240 | 180 |
| neu:T078 | Hotelfach, Check-in Gespräch spielen, 14 Azubis, eine Doppelstunde | zeit | – | 90 |
| neu:T080 | Fachschule für Erzieher, 8 Studierende, kollegiale Fallberatung, 60 Minuten, sie geben Feedback | stufe | beruf | hochschule |
| neu:T081 | Fachinformatiker, 24 Azubis, eduScrum über 5 mal 90 Minuten, Produkt herstellen, Wand vorhanden | zeit | 450 | 90 |
| neu:T082 | Maurer, 12 Azubis, 45 Minuten, nein doch 90 Minuten, Mauerverband herstellen | zeit | 90 | 45 |
| neu:T087 | BWL-Übung, 20 bis 45 Studierende, 60 Minuten, Gruppenpuzzle, erklären | anzahl | – | 45 |
| neu:T089 | Maschinenbau Praktikum, 12 Studierende, 2 Messplätze, 3 mal 90 Minuten, messen | zeit | 270 | 90 |
| neu:T093 | Alphabetisierungskurs, 7 Erwachsene können nicht lesen, 30 Minuten, Wörter abrufen | faehigkeit_schreiben | – | false |
| neu:T094 | VHS Kochkurs, 10 bis 12 Leute, 3 Stunden, Gerichte herstellen | zeit | 180 | 135 |
| neu:T095 | Betriebliche Schulung, 30 Mitarbeitende, 20 Minuten Vortrag, danach Quiz 5 Minuten | zeit | 25 | 20 |
| neu:T097 | Ferienfreizeit, Teamaufgabe im Wald, 5 bis 40 Jugendliche | anzahl | – | 40 |

## 2 Fachnamen

| Fach | nicht erkannt |
|---|---|
| mathematik | Ma |
| deutsch | De |
| englisch | Engl., E |
| franzoesisch | Franz, Frz. |
| chemie | Ch |
| physik | Ph |
| informatik | Info |
| geschichte | Ge |
| geographie | Ek, Geo |
| politik | PoWi, Politik und Wirtschaft → wirtschaft |
| wirtschaft | WiPo |
| religion | Reli |
| ethik | Werte und Normen, Philosophieren mit Kindern |
| kunst | BK |
| musik | Mu |
| sport | Schulsport |
| sachunterricht | SU, HSU, Sachkunde |
| technik | Technik, Technikunterricht |

## 3 Zuordnung

Die Werte des Goldsatzes gehen als feste Felder in die Ablaufplanung, ohne Text. Dieselben Prüfungen laufen auf dem Ablauf aus dem Freitext.

| Prüfung | aus Werten | davon Abläufe | davon einzelne Phasen | aus Text |
|---|---:|---:|---:|---:|
| form | 77 % (154/199) | 100 % (95/95) | 57 % (59/104) | 90 % (180/199) |
| gueltig | 99 % (94/95) | 99 % (94/95) | – | 99 % (132/133) |
| zeit | 99 % (168/169) | 99 % (83/84) | 100 % (85/85) | 94 % (159/169) |
| handlung | 53 % (83/156) | 56 % (53/95) | 49 % (30/61) | 70 % (109/156) |
| pruefung | 100 % (95/95) | 100 % (95/95) | – | 100 % (133/133) |
| fach | 100 % (95/95) | 100 % (95/95) | – | 97 % (129/133) |

Bei einer einzelnen Phase ist die Prüfung leichter: Zeit heißt, die erste Methode passt; Lernhandlung heißt, einer der ersten drei Vorschläge hat sie.

Gründe, aus vorgegebenen Werten (Anzahl Abläufe):

- nur eine Phase bei 45 min: 19
- nur eine Phase bei 90 min: 14
- keine Methode mit act.investigate: 13
- keine Methode mit act.analyse: 9
- keine Methode mit act.create: 8
- keine Methode mit act.read: 8
- keine Methode mit act.compare: 6
- nur eine Phase bei 30 min: 6
- keine Methode mit act.give_feedback: 6
- keine Methode mit act.justify: 6
- keine Methode mit act.monitor_adjust: 5
- keine Methode mit act.perform_artistic: 4
- nur eine Phase bei 60 min: 4
- keine Methode mit act.explain: 4
- keine Methode mit act.describe: 2

Angaben ohne Feld in der Ablaufplanung (gehen nicht in den Ablauf ein; stufe = Elementarbereich, den die App bewusst nicht führt): austausch (18), handlung2 (14), geraete (10), lehrkraft_handlung (9), stufe (7), teilnahme_ort (6), risiko (5), wahl (5), aufgabenrahmen (5), teilgruppe_bewegung (5), struktur (4), nachweis_bezug (4), ausschluss (4), teilnahme_zeit (4), teilgruppe_hoeren (4), netz (4), nachweis_zweck (3), nachweis (3), netz_zuhause (2), geraete_nutzung (2), offenlegung (2), sprache_unterricht (2), lizenz (1), ziel_haltung (1), rechtsraum (1), faehigkeit_lesen (1), handlung_zuhause (1), zeit_zuhause (1), raum (1).

