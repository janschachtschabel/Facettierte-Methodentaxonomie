# Branch-Konsolidierung 29.12.2026

Alle 90 Remote-Branches neben `main` (Stand `main` b564113b) gegen `main` geprüft. Geprüft wurde je Branch, ob er Vorfahre
von `main` ist, ob sein Stand einem gemergten Pull Request entspricht, und Datei für Datei, ob die Änderungen des Branches
in `main` gleich, weiterentwickelt oder fehlend sind. Ergebnis: 81 Branches sind vollständig in `main` und können weg,
4 Branches tragen Rohdaten, auf die `main` verweist, und 5 sind ältere Testbranches, deren Ideen geprüft und teils
übernommen sind. Code fehlt in `main` nirgends.

**Erledigt am 29.12.2026:** Jan hat die Bereinigung freigegeben. Die neun Branches der Gruppen E und F liegen als Tags
`archiv/<branch>` vor, 89 Branches sind gelöscht (jeweils nur, wenn sie noch auf dem geprüften Stand standen). Übrig sind
`main` und die zwei Branches unter „Noch in Arbeit“. Einen archivierten Branch holt man so zurück:
`git push origin refs/tags/archiv/<name>:refs/heads/<name>`.

Hinweis zum Löschen: GitHub behält den Stand jedes Pull Requests unter `refs/pull/<Nummer>/head`, auch wenn der Branch
gelöscht wird. Bei den Gruppen B und C geht also nichts verloren. Bei den Gruppen E und F ist der Branch der einzige
Ort der Commits; vor dem Löschen sollten sie als Tag `archiv/<branch>` gesichert werden.

## A. Vorfahre von main (löschbar)

| Branch | letzter Commit | Commits vor main | gemergter PR |
|---|---|---:|---|
| `claude/app-etappe2` | 2026-12-10 | 0 | #54 |
| `claude/app-seitenleiste` | 2026-12-10 | 0 | #53 |
| `claude/e5-onnx` | 2026-12-05 | 0 | #42 |
| `claude/entscheidungsrecht-bereinigen` | 2026-12-10 | 0 | #51 |
| `claude/forschungsbezug` | 2026-12-10 | 0 | #55 |
| `claude/project-thread-7pqzpt` | 2026-12-04 | 0 | #33 |
| `claude/project-thread-fmbu6d` | 2026-12-11 | 0 | #66 |
| `claude/project-thread-mhaloa` | 2026-12-27 | 0 | #158 |
| `claude/project-thread-r0xfjb` | 2026-12-03 | 0 | #31 |
| `claude/project-thread-ukwvzg` | 2026-12-11 | 0 | #67 |
| `claude/test300-qualitaet-17964362668612` | 2026-12-05 | 0 | #40 |
| `claude/test300-uebernahme` | 2026-12-05 | 0 | #41 |
| `claude/typisierung-freigeben` | 2026-12-11 | 0 | #65 |
| `feat/fmt-4.0-konsolidiert` | 2026-12-07 | 0 |  |
| `feat/fmt-4.0-sauber` | 2026-12-07 | 0 |  |
| `feat/fmt-4.1` | 2026-12-07 | 0 |  |
| `feat/taxonomie-vollausnutzung` | 2026-12-06 | 0 |  |
| `feat/test300-taxonomie-und-matching-optimierung` | 2026-12-05 | 0 |  |
| `janschachtschabel/project-thread-aquoeg` | 2026-12-29 | 0 |  |
| `janschachtschabel/project-thread-cyeuz1` | 2026-12-26 | 0 | #150 |
| `janschachtschabel/project-thread-jwc5bd` | 2026-12-28 | 0 |  |

## B. Stand gleich einem gemergten Pull Request (löschbar)

| Branch | letzter Commit | Commits vor main | gemergter PR |
|---|---|---:|---|
| `claude/e5-zuordnung` | 2026-12-05 | 1 | #43 |
| `claude/facetten-nachtrag` | 2026-12-10 | 1 | #62 |
| `claude/project-thread-9fjg5h` | 2026-12-08 | 1 | #47 |
| `claude/project-thread-ie8ewy` | 2026-12-11 | 1 | #75 |
| `claude/project-thread-no8z1s` | 2026-12-08 | 1 | #48 |
| `claude/project-thread-pp4ytw` | 2026-12-08 | 1 | #50 |
| `claude/typisierung-korrektur-1796421383` | 2026-12-04 | 1 | #38 |
| `janschachtschabel/project-thread-5um3wy` | 2026-12-24 | 1 | #101 |
| `janschachtschabel/project-thread-by0q0b` | 2026-12-26 | 1 | #129 |
| `janschachtschabel/project-thread-twxob9` | 2026-12-24 | 1 | #99 |
| `janschachtschabel/project-thread-womn13` | 2026-12-25 | 1 | #119 |
| `claude/e5-schwellen` | 2026-12-05 | 2 | #44 |
| `claude/katalog-luecken-1796427011` | 2026-12-05 | 2 | #39 |
| `claude/ki-reasoning-none` | 2026-12-10 | 2 | #59 |
| `claude/material-streaming` | 2026-12-10 | 2 | #64 |
| `claude/project-thread-0d8895` | 2026-12-18 | 2 | #90 |
| `claude/project-thread-0wurtm` | 2026-12-10 | 2 | #63 |
| `claude/project-thread-kyylx9` | 2026-12-11 | 2 | #71 |
| `claude/project-thread-nq3s1z` | 2026-12-25 | 2 | #114 |
| `claude/project-thread-w89gex` | 2026-12-12 | 2 | #81 |
| `claude/typisierung-329-179641689316357` | 2026-12-04 | 2 | #36 |
| `claude/typisierung-lesen-1796419430` | 2026-12-04 | 2 | #37 |
| `claude/unslop-vorschau` | 2026-12-10 | 2 | #57 |
| `claude/zielart-aus-zielen` | 2026-12-11 | 2 | #77 |
| `janschachtschabel/project-thread-8d5pjo` | 2026-12-27 | 2 | #156 |
| `janschachtschabel/project-thread-n7ys4s` | 2026-12-27 | 2 | #160 |
| `claude/planer-vorschlaege-test` | 2026-12-11 | 3 | #74 |
| `claude/project-thread-pfok2y` | 2026-12-11 | 3 | #69 |
| `claude/project-thread-pvj27n` | 2026-12-10 | 3 | #52 |
| `claude/unslop-stark` | 2026-12-10 | 4 | #58 |
| `claude/wlo-frischsatz` | 2026-12-11 | 4 | #76 |
| `janschachtschabel/project-thread-6b6b0o` | 2026-12-25 | 4 | #113 |
| `claude/ablaufmuster-ansaetze` | 2026-12-08 | 5 | #49 |
| `claude/planer-wlo-verbesserung` | 2026-12-11 | 5 | #73 |
| `claude/project-thread-9w7hw4` | 2026-12-04 | 5 | #35 |
| `claude/project-thread-jb5qu9` | 2026-12-10 | 5 | #56 |
| `claude/project-thread-stuoxq` | 2026-12-12 | 5 | #79 |
| `janschachtschabel/project-thread-53mtko` | 2026-12-27 | 5 | #157 |
| `janschachtschabel/project-thread-ws62by` | 2026-12-26 | 5 | #139 |
| `janschachtschabel/project-thread-xh123o` | 2026-12-25 | 5 | #120 |
| `claude/karten-grafiken` | 2026-12-10 | 6 | #60 |
| `janschachtschabel/project-thread-o104lv` | 2026-12-23 | 6 | #93 |
| `janschachtschabel/project-thread-yv4czl` | 2026-12-26 | 7 | #149 |
| `claude/kachel-balken` | 2026-12-10 | 8 | #61 |
| `janschachtschabel/project-thread-a9ty2x` | 2026-12-24 | 9 | #97 |
| `claude/project-thread-uunku2` | 2026-12-24 | 13 | #92 |
| `claude/project-thread-25mo9e` | 2026-12-19 | 18 | #91 |

## C. In einem gemergten Pull Request enthalten (löschbar)

| Branch | letzter Commit | Commits vor main | gemergter PR |
|---|---|---:|---|
| `claude/unslop` | 2026-12-10 | 1 | in #57 enthalten |
| `claude/wlo-pruefsatz` | 2026-12-11 | 1 | in #73 enthalten |
| `messung/gpu-training-2026-12-25` | 2026-12-25 | 1 | in #115 enthalten |
| `claude/project-thread-anhrk3` | 2026-12-12 | 2 | in #79 enthalten |
| `claude/project-thread-hwla11` | 2026-12-25 | 3 | in #111 enthalten |
| `claude/project-thread-joksga` | 2026-12-27 | 3 | in #157 enthalten |
| `claude/setfit-pc` | 2026-12-17 | 8 | in #88 enthalten |
| `claude/setfit-pc-2` | 2026-12-18 | 21 | in #89 enthalten |

## D. Ohne Pull Request, Inhalt in main (löschbar)

| Branch | letzter Commit | was nur dort liegt |
|---|---|---|
| `claude/ki-messung` | 2026-12-10 | Messskript, in main weiterentwickelt (Aufruf ohne E5) |
| `claude/project-thread-5emar4` | 2026-12-25 | eine Datei, gleich in main |
| `messung/lernkurve-2026-12-26` | 2026-12-26 | alle Dateien in main, dort ergänzt |
| `messung/fehleranalyse-2026-12-26` | 2026-12-26 | alle Dateien in main, dort ergänzt |
| `claude/project-thread-qf7dmp` | 2026-12-27 | Messdaten in main; fehlende Doku (Durchgang V3, Urteile) und Blindvergleich-Urteile mit dieser Konsolidierung nachgetragen |

## E. Rohdaten nur auf dem Branch (erst archivieren)

| Branch | letzter Commit | was nur dort liegt |
|---|---|---|
| `messung/gpu-training-final-2026-12-25` | 2026-12-26 | 33 MB Vorhersagen (`evaluation/kettenfix/setfit/vorhersagen-*-final-*-ablaeufe-*.jsonl`), genannt in `evaluation/kettenfix/setfit/PROTOKOLL.md` |
| `messung/echte-texte-2026-12-25` | 2026-12-26 | 75 MB Vorhersagen (`…-einsatz*`, `…-test-nach-*`), genannt in `PROTOKOLL.md` |
| `claude/modellmessung-pc` | 2026-12-17 | 103 MB Reranker- und Embedding-Aufnahmen (`evaluation/modell-messung/*.json.gz`, `AUFNAHME-PC.md`), genannt in `docs/qualitaet/2026-12-17-kettenfix-messungen.md` 4.3 |
| `claude/textmodell-aufnahme-pc` | 2026-12-23 | 37 MB Vektoren Arctic, E5, Mozilla (`evaluation/textmodell/*.json.gz`), genannt in `docs/qualitaet/2026-12-23-textmodelle.md` |

Die Daten sind zu groß für `main` (zusammen rund 250 MB) und werden nur zum Nachrechnen gebraucht. Ein Tag hält sie
abrufbar, ohne die Branch-Liste zu füllen.

## F. Ältere Testbranches, geprüft und überholt (erst archivieren)

| Branch | letzter Commit | was nur dort liegt |
|---|---|---|
| `feat/gold-scenario-pilot-20` | 2026-12-13 | Gold-Pilot 20 Szenarien, durch Ketten-Gold 770 ersetzt |
| `ketten-fix` | 2026-12-14 | Ideen geprüft in `docs/qualitaet/2026-12-17-kettenfix-messungen.md`; Fehlendes (Sprint-Dokumente unter `docs/fmt4/`, `lautlesetandem` = Dublette von `lautleseverfahren`, Prozess-Gold 300) bewusst nicht übernommen |
| `feat/scenario-optimization-pilot` | 2026-12-13 | PR 82 auf Jans Wunsch geschlossen (Stand bleibt unter `refs/pull/82/head`) |
| `ketten-fix-v2-sprint` | 2026-12-14 | wie `ketten-fix`, dazu Reranker und Hybrid-Rerank (ohne Gewinn gemessen) und feste Wortlisten (widersprechen der Regel „nur generisch“); Methoden-Gold 60 ist in main |
| `feat/gold-scenario-method-comparison-20` | 2026-12-13 | Prozess-Gold 300 (regelbasiert, ungeprüft) und Dreiarm-Vergleich, durch Ketten-Gold 770 ersetzt |

## Noch in Arbeit

Branches mit Commits vom 28. oder 29.12. (`janschachtschabel/project-thread-aquoeg`, `janschachtschabel/project-thread-jwc5bd`)
sind zwar vollständig in `main`, gehören aber womöglich zu laufenden Threads: erst löschen, wenn diese fertig sind.
