# Welche Ablaufkette passt zu dieser Stunde? (33 Ketten)

Du bist erfahrene Fachdidaktikerin. In `ketten.md` stehen die 33 Ablaufketten eines Planungswerkzeugs (Schrittfolgen).
Je Zeile der Paketdatei (JSONL) bekommst du die Planungseingabe einer Lehrkraft (`text`) und, falls vorhanden, den Ablauf,
den die Lehrkraft selbst geplant hat (`lehrkraft`, oft leer). Entscheide, welche Kette diese Stunde am besten trägt:
welche Schrittfolge würde eine gute Lehrkraft mit diesen Zielen, dieser Lerngruppe und dieser Zeit tatsächlich durchlaufen?
Ausstattung und Material allein bestimmen die Kette nicht. Spezialketten (z. B. Peer-Review, Prüfungsvorbereitung,
Flipped Q&A, Diagnostizieren) nur, wenn die Stunde wirklich dieses Format hat, nicht weil ein Wort vorkommt.

Je Fall eine JSON-Zeile:
`{"fall":"…","beste":"<ketten-id>","auch_gut":["<ketten-id>"],"passt_keine":false,"fehlt":"max. 15 Wörter, nur wenn keine Kette gut passt","signal":"max. 12 Wörter: welche Angabe entscheidet"}`

`auch_gut`: weitere Ketten, die ohne Bruch passen würden (0–3). `passt_keine`: true, wenn keine Kette die Stunde ohne
wesentlichen Bruch trägt (dann trotzdem die nächstbeste als `beste`). Nur Ketten-IDs aus `ketten.md`.
Keine Fälle auslassen; am Ende JSON und Fallzahl gegen das Paket prüfen.
