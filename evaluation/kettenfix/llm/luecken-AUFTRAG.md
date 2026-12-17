# Auftrag: Welche Angabe entscheidet über die passende Ablaufkette?

Ein Planungswerkzeug wählt für eine Unterrichtsstunde eine Ablaufkette (Schrittfolge; alle 29 Ketten in `ketten.md`,
gleicher Ordner). Es wählt deterministisch aus Werten, die es aus der Eingabe liest (u. a. Zielart, Lernhandlung, Stufe,
Fach, Zeit, Ansatz). In den Fällen dieses Pakets wählte es `kette_werte`, passend wäre aber `kette_passend`.
`zielart_gelesen` und `handlung_gelesen` sind die Werte, die es dabei gelesen hat.

Bestimme je Fall, welche **allgemeine Eigenschaft der Stunde** für `kette_passend` statt `kette_werte` spricht. Gesucht ist
ein Merkmal, das sich auf viele Stunden übertragen lässt und als Wert erfasst werden könnte (z. B. „Hauptarbeitsform:
Experiment durchführen“, „Ausgangspunkt: eigene Erfahrung der Lernenden“, „Produkt am Ende: gemeinsames Werk“), nicht
ein Thema oder ein einzelnes Wort aus dem Text. Prüfe auch, ob einer der schon gelesenen Werte falsch ist.

Ausgabe je Fall eine JSON-Zeile in `ergebnis-NN.jsonl` (NN wie das Paket), gleiche Reihenfolge:
{"fall":"…","merkmal":"Name des allgemeinen Merkmals","wert":"Ausprägung in diesem Fall","beleg":"kurze Textstelle",
 "gelesen_falsch":"zielart|handlung|keiner","besser":"richtiger Wert, falls gelesen_falsch"}
Jeden Fall selbst lesen und entscheiden, kein Skript zur Entscheidung. Am Ende Zeilenzahl und JSON prüfen.
