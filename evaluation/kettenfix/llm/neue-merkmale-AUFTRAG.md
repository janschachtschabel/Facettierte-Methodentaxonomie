# Auftrag: sechs Merkmale einer Unterrichtsstunde bestimmen

Je Zeile ein Szenario (`fall`, `text`) einer Lehrkraft. Bestimme für jedes Szenario genau einen Wert je Merkmal (den für die
Hauptarbeit der Stunde prägendsten), nur aus den Listen. Wenn der Text nichts hergibt, den naheliegendsten Wert wählen.

- `ausgangspunkt` (Wovon geht die Stunde aus?): sachfrage (ein Sachverhalt/Begriff soll verstanden werden) | erfahrung
  (eigene Erfahrung, Einstellung, Erleben der Lernenden) | problemfall (ein Problem/Fall mit zu findender Lösung) |
  streitfrage (strittige Wert- oder Entscheidungsfrage) | werk (ein Text, Werk, Medium, eine Quelle liegt vor) |
  vorhaben (ein eigenes Vorhaben oder Auftrag soll umgesetzt werden) | koennen (eine Fertigkeit/ein Verfahren soll sitzen)
  | lernstand (Lernstand erheben, Prüfung vorbereiten)
- `arbeitsgegenstand` (Woran arbeiten die Lernenden hauptsächlich?): sachinformation (Material ist nur Informationsquelle) |
  werk-medium (Text, Werk, Medienprodukt wird analysiert oder gedeutet) | quelle-daten (historische Quelle, Daten,
  Primärmaterial wird ausgewertet) | eigenes-erleben | eigenes-produkt (wird hergestellt) | produkte-anderer (Arbeiten
  von Mitlernenden werden begutachtet) | koerper (Bewegung, Belastung) | sprache (Kommunikation in einer Sprache) |
  aufgaben (Übungs- oder Problemaufgaben) | versuch (Versuch, Messung, Beobachtung)
- `hauptarbeitsform`: zuhoeren-erarbeiten | experimentieren | erkunden | spielen-regeln (Lernspiel mit Regeln) |
  rollenspiel-planspiel | ueben-anwenden | gestalten-bauen | diskutieren-abwaegen | lesen-deuten | sprechen-ueben |
  trainieren | recherchieren-praesentieren | austauschen-reflektieren
- `produkt` (Was steht am Ende?): keines | eigenes-werk (Text, Objekt, Medienprodukt je Person/Team) |
  gemeinsames-vorhaben (geplantes oder umgesetztes Projekt mit echtem Nutzen) | urteil (begründete Position) |
  loesung (gelöste Aufgabe/Problem) | ergebnissicherung (gesichertes Wissen, Merkblatt, Tafelbild)
- `funktion` (Stelle im Lernweg): einfuehrung | erarbeitung | vertiefung | ueben | transfer | pruefungsvorbereitung |
  diagnose
- `organisation`: plenum | einzeln | partner | gruppen-gleich | gruppen-arbeitsteilig (Experten, Teilbereiche) |
  stationen | vorab-asynchron (Input vor der Stunde)

Ausgabe: eine JSON-Zeile je Fall, gleiche Reihenfolge, in `ergebnis-NN.jsonl` (NN wie das Paket):
{"fall":"…","ausgangspunkt":"…","arbeitsgegenstand":"…","hauptarbeitsform":"…","produkt":"…","funktion":"…","organisation":"…"}
Jeden Fall selbst lesen und entscheiden, kein Skript zur Entscheidung. Am Ende Zeilenzahl und JSON prüfen.
