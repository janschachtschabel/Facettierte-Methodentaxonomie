# Auftrag: sieben Merkmale einer Unterrichtsstunde bestimmen (Fassung 2, geschärfte Definitionen)

Je Zeile ein Szenario (`fall`, `text`) einer Lehrkraft. Bestimme für jedes Szenario genau einen Wert je Merkmal, nur aus den
Listen, und zwar für die Hauptarbeit der Stunde (den Teil, der die meiste Zeit trägt), nicht für Einstieg oder Abschluss.
Wenn der Text nichts hergibt, den naheliegendsten Wert wählen. Die Hinweise „nicht …“ grenzen häufige Verwechslungen ab.

- `ausgangspunkt` (Wovon geht die Hauptarbeit aus?)
  - sachfrage: ein Sachverhalt, Begriff oder Zusammenhang soll verstanden werden.
  - erfahrung: eigene Erfahrungen, Gefühle, Einstellungen oder das Miteinander der Lernenden.
  - problemfall: ein offenes Problem oder ein Fall, für den die Lernenden selbst einen Lösungsweg finden müssen. Nicht, wenn
    das Verfahren bekannt ist und nur angewendet wird (dann koennen).
  - streitfrage: eine strittige Wert- oder Entscheidungsfrage, zu der Positionen abgewogen werden.
  - werk: ein Text, Kunstwerk, Medium oder eine Quelle ist selbst Gegenstand des Verstehens. Nicht, wenn Material nur
    Informationen zu einer Sachfrage liefert (dann sachfrage).
  - vorhaben: ein eigenes Vorhaben, ein Produkt oder ein Auftrag soll geplant und umgesetzt werden.
  - koennen: eine Fertigkeit, ein Verfahren oder eine Bewegung soll sitzen oder verbessert werden.
  - lernstand: der Lernstand wird erhoben, oder eine Prüfung wird gezielt vorbereitet.
- `arbeitsgegenstand` (Woran arbeiten die Lernenden hauptsächlich?)
  - sachinformation: Texte, Erklärungen, Medien dienen nur als Informationsquelle.
  - werk-medium: ein Text, Werk oder Medienprodukt wird analysiert oder gedeutet.
  - quelle-daten: historische Quellen, Daten, Statistiken, Primärmaterial werden ausgewertet.
  - eigenes-erleben: eigene Erfahrungen und Gefühle.
  - eigenes-produkt: ein Produkt, das die Lernenden herstellen.
  - produkte-anderer: Arbeiten von Mitlernenden werden begutachtet.
  - koerper: Bewegung, Belastung, Körperwahrnehmung.
  - sprache: Kommunikation in einer (Fremd-)Sprache.
  - aufgaben: Übungs-, Rechen- oder Problemaufgaben.
  - versuch: Versuche, Messungen, Beobachtungen am Gegenstand.
- `hauptarbeitsform` (Was tun die Lernenden die meiste Zeit?)
  - zuhoeren-erarbeiten: Lehrkraft oder Medium bietet Inhalt dar, die Lernenden nehmen auf und erarbeiten ihn im
    gelenkten Gespräch oder mit Arbeitsblatt. Auch fragend-entwickelnder Unterricht.
  - lesen-deuten: die Lernenden lesen, analysieren oder interpretieren selbst einen Text, ein Werk oder eine Quelle.
    Nicht, wenn Lesen nur Informationsaufnahme zu einer Sachfrage ist (dann zuhoeren-erarbeiten oder recherchieren-praesentieren).
  - diskutieren-abwaegen: Positionen werden ausgetauscht und begründet abgewogen. Nicht jedes Unterrichtsgespräch.
  - experimentieren: eigene Versuche planen, durchführen, auswerten.
  - erkunden: etwas selbst entdecken, beobachten, vor Ort oder am Material erkunden, ohne festen Versuchsplan.
  - ueben-anwenden: Aufgaben bearbeiten, ein Verfahren anwenden und festigen.
  - trainieren: körperliches oder sportliches Training, Belastung und Erholung.
  - sprechen-ueben: Sprechen in einer (Fremd-)Sprache üben.
  - gestalten-bauen: etwas herstellen, schreiben, gestalten, bauen, programmieren.
  - spielen-regeln: ein Lernspiel mit Regeln.
  - rollenspiel-planspiel: Rollen übernehmen, simulieren, Planspiel.
  - recherchieren-praesentieren: selbst recherchieren und die Ergebnisse vorstellen.
  - austauschen-reflektieren: über Erfahrungen, Gefühle oder das eigene Lernen sprechen.
- `produkt` (Was steht am Ende der Hauptarbeit?)
  - ergebnissicherung: gemeinsam gesicherte Ergebnisse (Tafelbild, Merksatz, Merkblatt, Plakat mit Ergebnissen).
  - loesung: gelöste Aufgaben oder ein gefundener Lösungsweg.
  - eigenes-werk: ein Text, Objekt, Medienprodukt je Person oder Team.
  - gemeinsames-vorhaben: ein geplantes oder umgesetztes Projekt mit echtem Nutzen über die Stunde hinaus.
  - urteil: eine begründete Position oder Entscheidung.
  - keines: weder etwas gesichert noch hergestellt (z. B. Training, Spiel, Gespräch ohne Sicherung).
- `funktion` (Stelle im Lernweg)
  - einfuehrung: die Stunde führt hin, weckt Interesse und klärt Vorwissen; der neue Inhalt selbst wird noch nicht erarbeitet.
  - erarbeitung: neuer Inhalt wird in dieser Stunde erarbeitet, auch wenn es die erste Stunde zum Thema ist.
  - ueben: Bekanntes wird geübt und gefestigt.
  - vertiefung: Bekanntes wird vertieft, erweitert, überarbeitet oder verbessert.
  - transfer: Bekanntes wird auf eine neue Situation übertragen.
  - pruefungsvorbereitung: gezielte Vorbereitung auf eine Prüfung, Klausur oder einen Test.
  - diagnose: Lernstand erheben und daraus Förderung ableiten.
  Vertiefung, Transfer und Üben nur, wenn der Text sagt oder klar macht, dass der Inhalt schon erarbeitet ist.
- `organisation` (Sozialform der Hauptarbeit in der Stunde selbst): plenum | einzeln | partner | gruppen-gleich (alle
  Gruppen gleiche Aufgabe) | gruppen-arbeitsteilig (Experten, Teilbereiche) | stationen (Stationen, Lernzirkel)
- `vorlauf` (Arbeiten die Lernenden vor der Stunde selbst Inhalt auf?)
  - keiner: nein, oder nur übliche Hausaufgaben und Vorwissen aus früheren Stunden.
  - selbstlernphase: die Lernenden haben den Input vor der Stunde selbstständig aufgenommen (Video, Text, Lernmodul), und
    die Stunde baut darauf auf (Fragen klären, anwenden).

Ausgabe: eine JSON-Zeile je Fall, gleiche Reihenfolge, in `ergebnis-NN.jsonl` (NN wie das Paket):
{"fall":"…","ausgangspunkt":"…","arbeitsgegenstand":"…","hauptarbeitsform":"…","produkt":"…","funktion":"…","organisation":"…","vorlauf":"…"}
Jeden Fall selbst lesen und entscheiden, kein Skript zur Entscheidung. Am Ende Zeilenzahl und JSON prüfen.
