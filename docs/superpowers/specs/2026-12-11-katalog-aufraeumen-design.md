# Katalogseiten aufräumen (Variante B)

Stand 2026-12-11. Anlass: Jans Rückmeldung (zu viele Filter über den Kacheln bei Methoden, Großformen, Hilfen; uneinheitliche Kacheln bei Quellen & Belege, Regeln, Ablaufmuster; Ansätze ohne Inhalt; Menüname Binnendifferenzierung; Hilfetexte hinter Info-Knöpfe).

## Ansätze (Vorschau mit drei Varianten)
- A: Filter in der Seitenleiste unter dem aktiven Eintrag.
- B: aufklappbares Filterfeld hinter einem Knopf „Filter“ in der Suchzeile (gewählt von Jan, 19:52).
- C: Filterspalte neben den Kacheln.

## Umsetzung
- Eine Suchzeile je Katalogseite: Suche, ggf. Umschalter, Knopf „Filter“ (mit Anzahl gesetzter Filter), Trefferzahl. Das Filterfeld ist zugeklappt; gesetzte Filter erscheinen als Chips mit „Alle zurücksetzen“.
- Erklärtexte stehen hinter einem (i) am Seitentitel (ArtKopf `info`).
- Ablaufmuster und Ansätze öffnen Details im Seitenpanel rechts (Escape schließt, Fokus kehrt zur Kachel zurück).
- Regeln: Umschalter „Art der Regel“ (`?teil=`) und Filter Grundlage (`?grundlage=`).
- Belege: Ansicht als Umschalter, Grad/Bezug/Quelltyp im Filterfeld, Marke „umstritten“, Textlängen begrenzt.
- Ansätze: `beschreibung` und drei `kennzeichen` in data/fmt4/ansatzregister.json, als Entwurf (fachlich ungeprüft) gekennzeichnet; keine Quellen ergänzt.
- Katalog-Art „Differenzierung“ heißt „Binnendifferenzierung“ (Pfad und Baukasten-Schritt „Teilgruppen“ bleiben).

## Nicht geändert
Planung, Regeln und Methodendaten; deshalb keine 300er-Messung.
