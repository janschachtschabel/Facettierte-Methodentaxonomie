# Durchlauf für die Phasentexte

Vorbereitung für ein kleines Modell, das im letzten Baukastenschritt je Phase einen kurzen Text schreibt. Der Durchlauf schickt die
synthetischen Abläufe ohne Sprachmodell durch die App und ergibt eine Zeile je Phase mit der Eingabe des Modells. Zieltexte entstehen hier nicht.

| Schritt | Skript | Läuft auf | Ergebnis |
|---|---|---|---|
| 1a | `vorbereiten.py` (pyarrow) | beliebig | Planung, Kurzanfrage, Fach, Etiketten und Suchbegriffe je Ablauf |
| 1b | `plane.mts` (nach `npm run build:data`) | beliebig, mit `TEIL=i/n` parallel | Phasen je Ablauf |
| 1c | `suchen.mts` | beliebig | Pläne mit Suchkennung, WLO-Suchen ohne Doppelte |
| 2 | `wlo_abruf.py` (nur Standardbibliothek) | Rechner mit Zugang zu WLO | Trefferlisten, setzt nach Abbruch fort |
| 3 | `zusammenstellen.mts` | beliebig | eine Zeile je Phase: Eingabetext und 0 bis 2 Materialien, dazu die Stichprobe für den Versuch |

- Kette und Merkmale kommen aus den vorhandenen Etiketten, nicht aus dem Stundenleser. Das prüft also nicht, wie gut die App liest.
- Material wählt `waehlePhasenmaterial` aus `@fmt/core`, dieselbe Funktion wie in der App. Unsichere Treffer kommen nicht in die Daten.
- `teil` trennt nach Thema: Training, Auswahl und Test (90/5/5) haben keinen stärksten Themenbegriff gemeinsam.
- `anweisungen/zieltext.md` ist der Auftrag für die Zieltexte, `anweisungen/bewertung.md` der für das blinde Urteil. Beide sind Entwürfe und noch an keinem Text erprobt.
- Planungstexte, Trefferlisten und Ergebnisse bleiben außerhalb des Repos.
- Tests: `npx vitest run test/phasentexte.test.ts` in `apps/server`, `python -m unittest test_wlo_abruf` in diesem Ordner.
