# H3: Warum andere Methoden gewinnen

Nur WLO-Training (1.113 Anfragen); Zahlen in `h3.json`, Messpunkt in `messpatch.patch` (lokal, nicht Teil der App),
Auswertung mit `scripts/methodenwahl/schrittwahl/gewichte/h3_zerlegen.py` und `h3_vergleich.py`.

**brainstorming** gewinnt in 64 von 951 Randschritten, in denen es frei ist. Den Abstand zum besten Mitbewerber (+0,79)
trägt der Stundenwert (+0,75), darin vor allem `vorlauf = keiner` (+0,61, in allen WLO-Anfragen gesetzt; hebt kurze Methoden)
und `phasenfolge` (+0,37). material und produktart tragen zusammen unter 0,1. Ein stärkeres Gewicht für material und
produktart hilft nicht (×2: Maß 1 −0,1, passt gut +0,3 nicht gesichert; ×4: Maß 1 −0,4).

**Fast konstante Merkmale haben nicht zu viel Gewicht.** Zentriert man die Stundenmerkmale gegen ihren Mittelwert, wird die Wahl
schlechter: alle Merkmale Maß 1 −6,6 (−8,5; −4,3), nur die fast konstanten (p ≥ 0,8) −1,8 (−3,0; −0,7), der Elementteil
passt gut −1,1 (−2,5; −0,2). In den WLO-Anfragen wirken diese Merkmale wie ein Grundwert je Methode, der passt.

**Falsche Sieger trägt der Phasenwert.** In 85 Schritten ist der Sieger mit 0 beurteilt, während ein mit 2 beurteilter
Kandidat frei war; vom Abstand (+0,75) kommen +0,73 aus dem Phasenwert (häufig in dieser Lernphase). Den Phasenwert zu
halbieren ändert 294 Pläne: passt gut +1,5 (0,2; 2,6), Maß 1 +0,2 (−0,4; 0,6), kreuzweise in beiden Hälften positiv, je
Hälfte nicht gesichert; stummer Impuls +1,1. Ohne Phasenwert wird es schlechter (Maß 1 −0,3, stummer Impuls +2,4).
Der halbierte Phasenwert ist ein Kandidat, keine Entscheidung: Er ist an Training gewählt und noch nicht kontrolliert.
