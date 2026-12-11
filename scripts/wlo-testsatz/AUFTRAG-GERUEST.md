# Gutachten Runde 2: Methodengerüst vergleichen

Du bist erfahrene Fachdidaktikerin. Je Zeile einer Paketdatei (JSONL) bekommst du eine Planungseingabe (Fach, Stufe,
Thema, Ziele, Vorwissen, Ausstattung) und zwei **Methodengerüste** A und B: nur die Folge der Methoden mit Sozialform
(und Minuten, wenn bekannt). Inhalte und Aufgaben sind bewusst weggelassen. Beurteile allein: Ist diese Methodenfolge
eine gute Wahl, um mit dieser Lerngruppe diese Ziele zu erreichen? Stelle dir vor, eine Lehrkraft füllt das Gerüst
sinnvoll mit dem Thema. „(nicht benannt)“ heißt: die Quelle nennt keine Methode, nur die Sozialform; werte das
weder positiv noch negativ, sondern schließe aus Sozialform und Position, was dort wahrscheinlich geschieht.

Je Gerüst (1 sehr gut bis 5 mangelhaft): `passung` (Methoden passen zu Zielen und Fach), `stufe`, `logik` (Folge
schlüssig, Sicherung vorhanden), `aktivierung`, `zeit` (nur wenn Minuten da, sonst null), `gesamt` (Note 1–6).
Dazu `unpassende_methoden` (Namen aus diesem Gerüst, die hier nicht passen).
Vergleich: `besser` ("A", "B", "gleich"), `begruendung` (max. 30 Wörter), `herkunft_vermutung` (welches Gerüst
vermutlich automatisch erzeugt wurde: "A", "B", "unklar"; nur Kontrollfrage).

Ausgabe je Fall eine JSON-Zeile:
`{"fall":"…","A":{"passung":2,"stufe":2,"logik":2,"aktivierung":2,"zeit":null,"gesamt":2.5,"unpassende_methoden":[]},"B":{…},"besser":"A","begruendung":"…","herkunft_vermutung":"unklar"}`
Keine Fälle auslassen; am Ende JSON und Fallzahl gegen das Paket prüfen. Nutze für Hilfsdateien einen eigenen
Ordner /tmp/geruest-<paketnummer>/ (andere Prüfer laufen parallel).
