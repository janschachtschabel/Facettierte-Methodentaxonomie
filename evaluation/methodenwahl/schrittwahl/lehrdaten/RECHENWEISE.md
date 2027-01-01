# Rechenweise der gelernten Schrittwerte (L7)

Der Wert einer Methode `m` an einem Schritt `s` ist

    Wert(m, s) = beta · Stundenwert(m) + gamma · Phasenwert(m, s) + grund[m] + Σ_x Σ_f  w_x · gewichte[x][f] · [f ∈ F(m)]

Er ersetzt an genau der Stelle, an der heute `nachMethodenwert(…, 'wert')` ordnet (Schrittwahl `art` v3), den Wert
`wertAmSchritt`. Die Plätze der festen Methoden (`werteFest`) bleiben, wie sie sind. Nur die freien Kandidaten werden auf
ihren Plätzen nach dem neuen Wert geordnet. Bei gleichem Wert entscheidet der Regelrang.

## Teile

- **Stundenwert** = `methodenwert(t, werteStunde, b) + elementTeil(b, werteElemente)`, beides mit der ausgelieferten
  Tabelle `data/methodenwerte` und `data.elementwahl`. Ohne `werteStunde` ist er 0.
- **Phasenwert** = `phasenwert(t, step.funktion, b.kennung)` wie heute. Der Phasenteil (`phaseFuerWerte`) ist
  ausgeschaltet und geht nicht ein.
- **grund[m]**: ein Grundgewicht je Methode. Fehlt eine Kennung in `grund`, ist es 0.
- **gewichte[x][f]**: Zeile `x` (Merkmal des Schritts oder der Stunde) mal Spalte `f` (Merkmal der Methode). Eine fehlende
  Zeile oder Spalte zählt 0.

## Zeilen x (Schritt)

Jede Zeile zählt mit w_x = 1, auch wenn ein Feld mehrere Werte hat. Es wird nicht durch die Zahl der Werte geteilt.

| Zeile | Quelle im Kern | mehrere Werte |
|---|---|---|
| `funktion=<lf>` | `step.funktion` | jede Lernfunktion eine Zeile, je 1 |
| `ziel=<ziel>` | `step.ziel` | eine; fehlt das Ziel, keine Zeile |
| `rolle=<rolle>` | `step.rolle` (haupt, rand, sicherung) | eine; fehlt die Rolle, keine Zeile |
| `kette=<id>` | `kette.id` | eine |
| `stelle=erste\|mitte\|letzte` | `idx == 0` → erste, sonst `idx == steps.length − 1` → letzte, sonst mitte | eine |
| `dauer=bis5\|bis10\|bis20\|bis45\|lang\|unbekannt` | `stepCap`: ≤ 5, ≤ 10, ≤ 20, ≤ 45, sonst lang; `stepCap` undefined → unbekannt | eine |
| `aufgabentyp=<typ>` | `step.aufgabentyp` | jeder Wert eine Zeile, je 1 |
| `wissensart=<art>` | `step.wissensart` | jeder Wert eine Zeile, je 1 |

## Zeilen x (Stunde, nur Variante T2)

- `S:<feld>=<wert>`: jeder Eintrag von `werteStunde` (`stundeFuerWerte`, derselbe Aufruf wie heute), mit dem Präfix „S:“.
  Das Präfix ist nötig, weil `werteStunde` Namen enthält, die auch Schrittzeilen sind (`kette=`, `wissensart=`, `rolle=`).
  Beim Lernen sind das getrennte Spalten. Ein Eintrag als
  Zeichenkette zählt 1. Ein Eintrag als `[name, gewicht]` zählt mit seinem Gewicht. In den Messungen waren alle Einträge
  Zeichenketten.
- `E:<feld>=<wert>`: jeder Wert von `werteElemente = elementStunde(a)` (`{feld: {wert: g}}`), mit dem Gewicht `g`.
  Beispiel: `E:sozialform=partner`.
- Stehen für einen Schritt keine Stundenwerte, gilt die Stunde des ersten Schritts desselben Plans, der welche hat. Bei
  art v3 kam das nicht vor.

## Spalten f (Methode)

`F(m)` ist eine Menge: Jedes Merkmal zählt einmal mit 1. Sie besteht aus

- allen Merkmalen aus `methodenmerkmaleFuerWerte(b)`;
- dem Elementprofil `data.elementwahl.profile[b.kennung]`. Es enthält nur die Merkmale mit Gewicht in
  `data/elementgewichte.json` (`arten.methode`), so wie `elementwahlAus` es baut. Je Merkmal `merk` und Wert:
  - `wert` → `el:merk=wert` (Kern),
  - `+wert` → `el+:merk=wert` (möglich),
  - `-wert` → `el-:merk=wert` (eher nicht).

Methoden ohne Profil haben nur die Merkmale aus `methodenmerkmaleFuerWerte`.

## Was gelernt und was gemessen wurde

- Gelernt wurde über alle wählbaren Methoden eines Schritts. Das sind alle Bausteine außer Hilfen und Großformen (r3, r4),
  ohne die Methoden, die Rahmen oder Stufe ausschließen. Die Softmax hat als Ziel die Lehrliste, Platz k mit 1/k, je
  Schritt auf 1 normiert. L2 liegt auf `grund` und `gewichte`, nicht auf beta und gamma.
- Gemessen wurde an den freien Kandidaten nach allen Sperren. Maß ist der Anteil der Schritte, deren erster freier
  Kandidat in der Lehrliste steht, in fünf Falten über die Abläufe.
- Großformen (r3) stehen in rund 9 % der Schritte unter den freien Kandidaten, ohne dass die Messung sie erfasst: Die
  Lehrlisten kennen keine Großformen. Für sie gilt dieselbe Formel. Ihr `grund` ist 0 oder fehlt, die Gewichte der
  Merkmale wirken. Ob sie dadurch steigen oder fallen, zeigt erst die Messung an WLO und D2 (Maß 1).

## Prüfung

`pruefwerte.json` enthält 30 Schritte aus künstlichen Anfragen. Je Schritt stehen dort: Anfrage, Schritt,
Schrittzeilen, Stundenwert, Phasenwert und der neue Wert der freien Kandidaten, gerechnet aus der gerundeten Tabelle.
`scripts/methodenwahl/schrittwahl/lehrdaten/l7_pruefwerte.py` schreibt sie zu jeder Tabelle neu.
