# Phasenteil B-ohne: so rechnet ihn die App (31.12.2026)

Tabelle: `data/phasenteil.json`, 525 KB.
- Variante B-ohne aus `ERGEBNIS.md` (B und C).
- Gelernt an 80.000 Phasen der Trainingsabläufe mit λ = 10⁻⁴, nur mit den Kandidaten der App (`--ohne-verwendet`).
- Erzeugt mit `python scripts/methodenwahl/verbesserung/phasen_b.py exportieren <ordner> <aus> --art=b-ohne --lam=0.0001 --ohne-verwendet`.
- Die Tabelle enthält nur Gewichte und die Merkmalslisten der Methoden, keine Fälle.
- Gewichte unter |10⁻⁴| sind weggelassen, die übrigen auf 5 Stellen gerundet.
- Die Prüfwerte unten sind mit genau dieser Datei gerechnet.

## Formel

Wert einer Methode `b` in einem Schritt:

```
wert = β · L + γ · PW + Σ_{a ∈ Angaben des Schritts} Σ_{m ∈ pt.methodenmerkmale[b.kennung]} pt.angaben[a][m]
```

- `β = pt.beta_stundenwert` (0,17606…) und `γ = pt.gamma_phasenwert` (0,24535…).
- Die Angaben des Schritts sind `funktion=<f>` und `stelle=<s>`, jede mit Gewicht 1.
- Fehlt eine Angabe oder ein Merkmal in der Tabelle, trägt es 0.
- Größer heißt passender. Der Wert ordnet die Kandidaten eines Schritts, so wie heute `methodenwert + elementTeil` bei der Schrittwahl `wert` (v3).

## (a) L: der Stundenwert

L ist genau der Wert, den `zuordnung.ts` heute je Kandidat rechnet (Zeile um 2533):

```ts
L = methodenwert(data.methodenwerte, werteStunde, b) + elementTeil(b, es)
```

**Mit Elementteil:**
- `werteStunde` kommt aus `stundeFuerWerte(...)`, `es` sind die Stundenwerte der Elementangaben, `elementTeil` steht in `zuordnung.ts` (Zeile um 2492).
- Gelernt ist mit L aus der Tabelle wlo-passt. Gemessen ist B-ohne mit L aus der ausgelieferten Tabelle (`data/methodenwerte.json`) und kam auf 86,5 % unter 3. Das ist der Fall der App.

**Ist `werteStunde` null** (weniger als drei Stundenmerkmale), gibt es kein L.
- Gelernt und gemessen sind nur Phasen mit L.
- Ohne L soll der Phasenteil nicht wirken, und die Schrittwahl bleibt wie ohne Methodenwerte.

## (b) PW: der Phasenwert

```ts
PW = phasenwert(data.methodenwerte, [f], b.kennung)
```

- Im Training hat jede Phase genau eine Funktion. `phasen_b.py` rechnet `log(max(t.phasen.methoden[k][f], 0.01) / t.phasen.basis[f])` und gibt 0 zurück, wenn `f` nicht in `basis` oder `k` nicht in `phasen.methoden` steht. Das ist dieselbe Formel wie `phasenwert` mit einer Funktion.
- Die Prüfwerte unten sind mit `phasenwert` aus TS gerechnet und stimmen mit Python auf 6 Stellen überein.

## (c) funktion

**Werte in der Tabelle:**
- `funktion=` mit orientierung, erwerb, verstehen, anwendung, konsolidierung, problemloesen, metakognition, diagnose. Das sind die Lernfunktionen, dieselben wie `methodenwerte.phasen.basis`.
- Dazu kommen `organisation` und `None`. Die gibt es in den Ketten nicht, sie trägt die App nicht ein.

**`step.funktion` ist in den Ketten eine Liste,** meist mit einem Wert. Mit zwei Werten:

| Liste | Schritte |
|---|---:|
| anwendung+problemloesen | 11 |
| erwerb+verstehen | 9 |
| konsolidierung+anwendung | 5 |
| andere | 4 |

Im Training hatte jede Phase genau eine Funktion. Für mehrere Werte schlage ich vor:
- **Angabe:** jede Funktion mit Gewicht 1/n, also den Mittelwert der Zeilen `funktion=f` über die Liste.
- **PW:** `phasenwert(data.methodenwerte, step.funktion, kennung)`. Die Funktion summiert über die Liste und braucht keine Änderung.
- Beides ist nicht gesondert gemessen. Die Messung nach dem Einbau zeigt, ob es trägt.

## (d) stelle

- Im Training gilt: `erste` für die erste Phase des Ablaufs, `letzte` für die letzte, `mitte` für alle dazwischen. Abläufe haben mindestens 2 Phasen.
- Im Plan gilt dasselbe nach dem Index des Schritts in der Kette: erster Schritt `erste`, letzter `letzte`, die übrigen `mitte`.
- Bei einer Kette mit einem Schritt schlage ich `erste` vor. Das kam im Training nicht vor.

## (e) Methodenmerkmale

- `pt.methodenmerkmale[kennung]` ist `methodenmerkmaleFuerWerte(b)` (`methodenwerte.ts`), beschränkt auf die Merkmale, die bei mindestens 5 Methoden vorkommen.
- Geprüft: Für alle 419 wählbaren Methoden in `data/` (ohne `eintragsart: hilfe`) ist `eingang/katalog.json` gleich `methodenmerkmaleFuerWerte`. Jede Methode steht in der Tabelle.
- Die Elementmerkmale sind es nicht.
- Für eine neue Methode ohne Eintrag: `methodenmerkmaleFuerWerte(b)`, gefiltert auf die Merkmale, die in einer Zeile von `pt.angaben` vorkommen.

## Prüfwerte

| Methode | funktion | stelle | L | PW | erwarteter Wert |
|---|---|---|---:|---:|---:|
| blitzlicht | orientierung | erste | 6,2 | −0,704843 | 4,942075 |
| gruppenpuzzle | erwerb | mitte | 5,0 | 1,176777 | 1,561356 |
| partnerarbeit | anwendung | mitte | 7,5 | 0,858906 | 2,995899 |
| stummer-impuls | orientierung | erste | 4,1 | 1,244423 | 5,572377 |
| lerntagebuch | metakognition | letzte | 3,3 | 3,117548 | 6,044388 |

- L ist hier frei gesetzt. PW ist `phasenwert(data.methodenwerte, [funktion], kennung)` am Stand a5a86eaf.
- Der Wert folgt der Formel oben mit `data/phasenteil.json`. Die Toleranz ist 10⁻⁶.
