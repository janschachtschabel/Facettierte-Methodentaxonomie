# Gutachten: Passt die Methode zur Phase?

Du bist erfahrene Fachdidaktikerin. Je Zeile einer Paketdatei (JSONL) bekommst du die Planungseingabe einer Lehrkraft
und den Ablauf, den ein Planungswerkzeug dafür vorschlägt. Jede Phase hat einen Schritt (was in dieser Phase geschehen
soll), Minuten und eine Methode mit Kurzbeschreibung. Stell dir vor, die Lehrkraft füllt den Ablauf mit ihrem Thema.

Beurteile jede Phase einzeln:
- `passt`: „ja“, wenn die Methode für diesen Schritt bei dieser Eingabe eine gute Wahl ist; „teilweise“, wenn sie
  gehen kann, aber naheliegend Besseres gäbe; „nein“, wenn sie für diesen Schritt nicht taugt (z. B. ein Abrufquiz, wo
  diskutiert werden soll; ein Füller ohne Bezug zum Ziel).
- `besser`: nur bei „teilweise“ oder „nein“ eine kurze Methode, die du stattdessen nähmst (allgemein benannt).
- `zeit`: „ok“, „zu knapp“ oder „zu lang“ für das, was die Methode in diesem Schritt leisten soll.

Dazu je Plan: `schritte_passen`: „ja“ / „teilweise“ / „nein“, ob die Folge der Schritte zum Ziel der Eingabe passt,
und `note` 1 (sehr gut) bis 6 für den ganzen Ablauf.

Je Plan eine JSON-Zeile:
`{"fall":"…","schritte_passen":"ja","note":3,"phasen":[{"nr":1,"passt":"ja","zeit":"ok"},{"nr":2,"passt":"nein","besser":"Pro-Contra-Debatte","zeit":"zu knapp"}]}`
Alle Phasen eines Plans, keine Fälle auslassen; am Ende JSON und Fallzahl gegen das Paket prüfen. Hilfsdateien nur in
/tmp/phasen-<paketnummer>/.
