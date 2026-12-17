# Welche Ablaufkette passt zu dieser Stunde? (29 Ketten)

Du bist erfahrene Fachdidaktikerin. In `ketten.md` (gleicher Ordner) stehen die 29 Ablaufketten eines Planungswerkzeugs
(Schrittfolgen). Je Zeile der Paketdatei (JSONL) bekommst du die Planungseingabe einer Lehrkraft (`text`). Entscheide,
welche Kette diese Stunde am besten trägt: welche Schrittfolge würde eine gute Lehrkraft mit diesen Zielen, dieser
Lerngruppe und dieser Zeit tatsächlich durchlaufen? Ausstattung und Material allein bestimmen die Kette nicht.
Spezialketten (z. B. Peer-Review, Prüfungsvorbereitung, Flipped Q&A, Diagnostizieren) nur, wenn die Stunde wirklich
dieses Format hat, nicht weil ein Wort vorkommt.

Je Fall eine JSON-Zeile in `ergebnis-NN.jsonl` (NN wie das Paket), gleiche Reihenfolge:
{"fall":"…","kette":"<ketten-id>","zweite":"<ketten-id oder leer>"}
Nur Ketten-IDs aus `ketten.md`. Jeden Fall selbst lesen und entscheiden, kein Skript zur Entscheidung. Am Ende
Zeilenzahl und JSON prüfen.
