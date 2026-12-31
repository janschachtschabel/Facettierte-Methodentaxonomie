# App für die Veröffentlichung fertig machen (31.12.2026)

Auftrag Jan (31.12.2026, 10:00): Impressum nach deutschem Recht mit seinen Daten (möglichst nicht maschinenlesbar),
prüfen, ob die Neuerungen der Binnendifferenzierung im Baukasten auch im Bereich Binnendifferenzierung stehen,
Systematik-Seite mit allen Parametern und Zusammenhängen samt kleinen Grafiken, Baukasten Schritt 4 (Material)
bedienbarer. Die Ergänzung der Materialangaben an den Methoden macht ein anderer Thread.

Jan ist bis auf Weiteres nicht erreichbar; Code-Änderungen sind ohne Rückfrage freigegeben (Projektregel). Die
Entscheidungen unten sind deshalb meine Setzungen, jede ist leicht zurückzunehmen.

## 1. Impressum

Ziel: rechtlich ausreichendes Impressum für eine öffentliche Website, ohne dass Adresssammler die Daten im Quelltext finden.

- Angaben: Name, Anschrift, E-Mail (neu Jan@Schachtschabel.net) und Telefon. **Setzung:** Telefon wird angezeigt.
  § 5 Abs. 1 Nr. 2 DDG verlangt eine E-Mail-Adresse und einen zweiten schnellen Weg. Nach EuGH C-298/07 genügt statt
  Telefon nur ein Formular, das in 30 bis 60 Minuten beantwortet wird; das Kontaktformular der App öffnet nur das
  eigene Mailprogramm und ist damit kein zweiter Weg. Mit Telefon ist das Impressum auf der sicheren Seite.
- E-Mail und Telefon stehen voll ausgeschrieben da (kein „(at)“), damit Menschen sie ohne Rätsel lesen; nur kein
  `mailto:`/`tel:`-Link.
- Nicht maschinenlesbar heißt hier: Name bleibt im Bundle (steht ohnehin auf jeder Seite), **Anschrift, E-Mail und
  Telefon** kommen nicht mehr im HTML oder im Skriptbündel vor. Der Server liefert sie in Stücken
  (`GET /api/contact/address`, wie bisher die E-Mail), die Seite setzt sie erst im Browser zusammen. Kein
  Schema.org-Markup, keine Links, `X-Robots-Tag: noindex`. Wer die Seite in einem echten Browser ausführt, liest die
  Daten natürlich trotzdem; mehr geht ohne Bild (schlecht für Screenreader und Kopieren) nicht.
- Im Quelltext des Servers stehen die Vorgaben ebenfalls zerlegt, damit sie im öffentlichen Repo nicht als
  Telefonnummer oder Adresse auftauchen; Umgebungsvariablen `FMT_IMPRESSUM_*` können sie ersetzen.
- Datenschutzseite nutzt dieselben Angaben.

## 2. Binnendifferenzierung (Katalogseite)

Befund: Die Seite hat seit PR 120 nichts von PR 137, 147 und 150 bekommen. Es fehlen:

1. **Teilgruppen aus dem Text** (`teilgruppenAusText`, `frageNachUnterschied`, `wunschAusText`): neues Feld „Klasse
   beschreiben“ über der Auswahl. Erkannte Teilgruppen erscheinen mit Textstelle und lassen sich mit einem Klick als
   Auswahl übernehmen; bei „heterogen“ ohne nähere Angabe kommt dieselbe Rückfrage wie im Baukasten; Hinweise zu
   zieldifferent, unbekanntem Lernstand und genannten bzw. ausgeschlossenen Hilfen wie im Baukasten.
2. **Hilfen in einer Methode** (`methodenHilfen`, mit „ohne …“ aus dem Text): neuer Reiter „In einer Methode“ neben
   Maßnahmen und Matrix. Methode wählen, dann zeigt er die methodenbezogenen Hilfen für die gewählten
   Lernvoraussetzungen (Lösungsbeispiel, Schrittkarte, Redemittel usw.), samt Abbau-Hinweis.
3. **Merkmale der Teilgruppen** (`data/elementmerkmale.json`, `teilgruppe:*`): in der Detailtafel einer
   Teilgruppen-Regel die Merkmale ihrer Lernvoraussetzungen (vorhandene Komponente `ElementMerkmale`).

„Braucht Anschauung“ (PR 147) und „arbeitet schnell“ stehen schon in Matrix und Regeln, weil sie aus denselben Daten kommen.

## 3. Systematik

Befund: Die Seite erklärt Facetten, W-Felder, Aussagen, Evidenz. Sie zeigt nicht, wie heute gewählt wird: 85
Stundenmerkmale, 122 Elementmerkmale in acht Gruppen, Gewichte je Elementart, gemessener Einfluss.

Neuer Abschnitt 2 „Wie der Baukasten wählt“ (direkt nach dem Gesamtbild), drei Teile:

- **Ablaufgrafik** (SVG wie die übrigen Schaubilder): Anfrage → Merkmale der Stunde (Angaben, Stundenleser oder
  Sprachmodell) → Ablaufmuster → Ansatz → Methoden und Großformen je Schritt → Teilgruppen und Hilfen → Material je
  Phase → Phasentexte. An jedem Kasten Anzahl der Elemente und welche Merkmale dort wirken.
- **Wie Elemente zusammenhängen** (kleine Grafik): Ansatz gibt Ablaufmuster vor, Ablaufmuster hat Schritte,
  Schritt hat Methoden, Methode hat Hilfen und Materialrollen, Teilgruppe bekommt Tausch oder Hilfe.
- **Alle Parameter** als Tabelle, gruppiert nach den acht Gruppen plus „Rahmen der Anfrage“ (Fach, Planungsprofil,
  Kette): Name, Frage, Zahl der Werte, liest die Stunde (ja/nein), an welchen Elementarten belegt (kleiner
  Punktstreifen Methoden/Ansätze/Abläufe/Hilfen/Teilgruppen mit Anzahl), wirkt in welcher Wahl (Kette, Ansatz,
  Methode, Großform), gemessener Einfluss als kleiner Balken (Anteil der Fälle, in denen die erste Wahl ohne das
  Merkmal wechselt; evaluation/einfluss/alle-merkmale.json). Suchfeld und Sortierung nach Einfluss.

Daten: neuer Endpunkt `GET /api/systematik/merkmale`, gerechnet aus den geladenen Daten (elementmerkmale,
kettenwerte, ansatzwerte, methodenwerte, elementgewichte) und einem kleinen Auszug der Einflussmessung, den
`build-artefacts` aus evaluation/einfluss in dist-data schreibt. Rechnung als reine Funktion im Kern, mit Test.

## 4. Baukasten Schritt 4 (Material)

Befunde (Bildschirmfoto 1440 px): Die erste Phase ist im Code vorausgewählt, aber nur ein dunkler Rahmen zeigt es;
rechts stehen zwei Knopfpaare doppelt (Zeile und Tafel), drei Absätze und vier Felder vor den Kacheln, die Kacheln
drei schmale je Zeile, die erste Reihe liegt unter dem Rand.

- **Drei Wege oben** als gleichrangige Wahl: „Automatisch zuordnen“ (alle leeren Phasen auf einmal), „Bei
  WirLernenOnline suchen“ (gewählte Phase), „Selbst erstellen“ (Vorlage ohne KI oder KI, gewählte Phase).
  Automatisch läuft sofort, das Ergebnis steht in den Phasenzeilen, Phasen ohne Vorschlag mit Grund darüber.
- **Höchstzahl**: automatisch höchstens 2 je Phase, meist 1 (Jans Vorgabe vom 27.12., PHASENMATERIAL_MAX = 2; liegt
  im Rahmen „2–3“ vom 31.12.). Unverändert.
- **Phase wählen**: die ganze Phasenzeile ist der Knopf; die gewählte trägt Hintergrund, Rand und „Gewählt“. Beim
  Betreten des Schritts ist die erste Phase gewählt. Die Doppelknöpfe in den Zeilen entfallen.
- **Tafel rechts**: Kopf eine Zeile („Phase 1 · Concept Cartoon · 5 min“), Suchfeld mit Knopf in einer Zeile,
  Medientyp und Lizenz in „Filter“ zugeklappt, kein Erklärabsatz, keine Phasenwahl (die Zeile links wählt). Kacheln
  2 je Zeile, bis 10 (5 Reihen). Liste „Zugeordnet“ in der Tafel nur für die gewählte Phase.
- Linke Spalte schmaler (40 %), rechte breiter, damit zwei Kacheln Platz haben. Schmale Ansicht wie bisher: Tafel
  unter der gewählten Phase.

## Vorgehen und Prüfung

Je Teil Tests zuerst (vitest, Web/Kern/Server nicht gleichzeitig), dann Bildschirmfotos (1440, 1280, 390 px), ein PR,
Merge bei grüner CI. Nicht-Ziele: keine Daten- oder Taxonomieänderung, keine neue Auswahllogik für Material.
