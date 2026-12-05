# E5-Messung

Stand: 2026-12-05T22:26; Modellordner: C:\Users\jan\github\Facettierte-Methodentaxonomie\models\multilingual-e5-small

## 300 Fälle (POST /api/v1/plan, kompakt)

| Variante | Stufe | Fach | Zeit | Fehlbesetzt (bleiben) | Experiment | Sprechen | Sicherheit | ohne Schrift | Stufenverstöße | E5 ms Ø / p95 |
|---|---|---|---|---|---|---|---|---|---|---|
| ohne | 294/294 | 292/299 | 297/299 | 190/469 | 14/19 | 16/21 | 22/24 | 5/7 | 0 | – |
| fp32 | 294/294 | 292/299 | 297/299 | 132/469 | 15/19 | 15/21 | 22/24 | 5/7 | 0 | 12.9 / 16.2 |
| q8 | 294/294 | 292/299 | 297/299 | 138/469 | 15/19 | 15/21 | 22/24 | 5/7 | 0 | 9.3 / 11.6 |

## Goldsatz 3.2 je Kategorie des Eingabevertrags

E5 spricht nur oberhalb der Schwelle; gewählt ist je Kategorie die Schwelle mit mindestens 90 % richtigen Aussagen, die die meisten Lücken der Wortregeln füllt.

### fp32, ganzer Text

| Kategorie | Soll | Regeln treffen | Schwelle (Score / Abstand) | E5 trifft | falsch | erfunden | Lücken gefüllt |
|---|---|---|---|---|---|---|---|
| aufgabenrahmen | 5 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| ausschluss | 4 | 0 | 0.855 / 0 | 2 | 0 | 0 | 2 |
| austausch | 18 | 16 | 0.86 / 0 | 1 | 0 | 0 | 0 |
| geraete_nutzung | 2 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| handlung | 156 | 143 | 0.75 / 0.03 | 1 | 0 | 0 | 0 |
| lehrkraft_handlung | 9 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| lizenz | 1 | 0 | 0.855 / 0 | 1 | 0 | 0 | 1 |
| nachweis | 3 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| nachweis_bezug | 4 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| nachweis_zweck | 3 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| netz_zuhause | 2 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| offenlegung | 2 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| raum | 6 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| risiko | 5 | 0 | 0.835 / 0 | 4 | 0 | 0 | 4 |
| sprachniveau | 3 | 0 | 0.75 / 0.01 | 2 | 0 | 0 | 2 |
| struktur | 4 | 0 | 0.845 / 0 | 1 | 0 | 0 | 1 |
| stufe | 168 | 161 | 0.75 / 0.02 | 1 | 0 | 0 | 0 |
| teilnahme_ort | 6 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| teilnahme_zeit | 4 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| vorwissen | 8 | 8 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| wahl | 5 | 0 | 0.835 / 0.03 | 2 | 0 | 0 | 2 |

### fp32, satzweise

| Kategorie | Soll | Regeln treffen | Schwelle (Score / Abstand) | E5 trifft | falsch | erfunden | Lücken gefüllt |
|---|---|---|---|---|---|---|---|
| aufgabenrahmen | 5 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| ausschluss | 4 | 0 | 0.875 / 0 | 4 | 0 | 0 | 4 |
| austausch | 18 | 16 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| geraete_nutzung | 2 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| handlung | 156 | 143 | 0.86 / 0.03 | 11 | 1 | 0 | 0 |
| lehrkraft_handlung | 9 | 0 | 0.9 / 0 | 2 | 0 | 0 | 2 |
| lizenz | 1 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| nachweis | 3 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| nachweis_bezug | 4 | 0 | 0.87 / 0.02 | 1 | 0 | 0 | 1 |
| nachweis_zweck | 3 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| netz_zuhause | 2 | 0 | 0.9 / 0 | 1 | 0 | 0 | 1 |
| offenlegung | 2 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| raum | 6 | 0 | 0.895 / 0 | 1 | 0 | 0 | 1 |
| risiko | 5 | 0 | 0.87 / 0 | 4 | 0 | 0 | 4 |
| sprachniveau | 3 | 0 | 0.88 / 0.01 | 3 | 0 | 0 | 3 |
| struktur | 4 | 0 | 0.865 / 0 | 1 | 0 | 0 | 1 |
| stufe | 168 | 161 | 0.75 / 0.03 | 23 | 0 | 0 | 0 |
| teilnahme_ort | 6 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| teilnahme_zeit | 4 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| vorwissen | 8 | 8 | 0.88 / 0 | 1 | 0 | 0 | 0 |
| wahl | 5 | 0 | 0.88 / 0 | 3 | 0 | 0 | 3 |

### q8, ganzer Text

| Kategorie | Soll | Regeln treffen | Schwelle (Score / Abstand) | E5 trifft | falsch | erfunden | Lücken gefüllt |
|---|---|---|---|---|---|---|---|
| aufgabenrahmen | 5 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| ausschluss | 4 | 0 | 0.865 / 0 | 2 | 0 | 0 | 2 |
| austausch | 18 | 16 | 0.855 / 0 | 1 | 0 | 0 | 0 |
| geraete_nutzung | 2 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| handlung | 156 | 143 | 0.75 / 0.03 | 1 | 0 | 0 | 0 |
| lehrkraft_handlung | 9 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| lizenz | 1 | 0 | 0.855 / 0 | 1 | 0 | 0 | 1 |
| nachweis | 3 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| nachweis_bezug | 4 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| nachweis_zweck | 3 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| netz_zuhause | 2 | 0 | 0.86 / 0 | 2 | 0 | 0 | 2 |
| offenlegung | 2 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| raum | 6 | 0 | 0.845 / 0.01 | 1 | 0 | 0 | 1 |
| risiko | 5 | 0 | 0.835 / 0 | 4 | 0 | 0 | 4 |
| sprachniveau | 3 | 0 | 0.875 / 0 | 2 | 0 | 0 | 2 |
| struktur | 4 | 0 | 0.85 / 0 | 1 | 0 | 0 | 1 |
| stufe | 168 | 161 | 0.845 / 0.02 | 1 | 0 | 0 | 0 |
| teilnahme_ort | 6 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| teilnahme_zeit | 4 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| vorwissen | 8 | 8 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| wahl | 5 | 0 | 0.835 / 0.03 | 2 | 0 | 0 | 2 |

### q8, satzweise

| Kategorie | Soll | Regeln treffen | Schwelle (Score / Abstand) | E5 trifft | falsch | erfunden | Lücken gefüllt |
|---|---|---|---|---|---|---|---|
| aufgabenrahmen | 5 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| ausschluss | 4 | 0 | 0.88 / 0 | 4 | 0 | 0 | 4 |
| austausch | 18 | 16 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| geraete_nutzung | 2 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| handlung | 156 | 143 | 0.865 / 0.03 | 10 | 1 | 0 | 0 |
| lehrkraft_handlung | 9 | 0 | 0.895 / 0 | 2 | 0 | 0 | 2 |
| lizenz | 1 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| nachweis | 3 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| nachweis_bezug | 4 | 0 | 0.87 / 0.03 | 1 | 0 | 0 | 1 |
| nachweis_zweck | 3 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| netz_zuhause | 2 | 0 | 0.89 / 0.01 | 1 | 0 | 0 | 1 |
| offenlegung | 2 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| raum | 6 | 0 | 0.895 / 0 | 1 | 0 | 0 | 1 |
| risiko | 5 | 0 | 0.845 / 0.03 | 4 | 0 | 0 | 4 |
| sprachniveau | 3 | 0 | 0.865 / 0.01 | 3 | 0 | 0 | 3 |
| struktur | 4 | 0 | 0.87 / 0 | 1 | 0 | 0 | 1 |
| stufe | 168 | 161 | 0.75 / 0.03 | 39 | 0 | 0 | 0 |
| teilnahme_ort | 6 | 0 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| teilnahme_zeit | 4 | 0 | 0.89 / 0 | 1 | 0 | 0 | 1 |
| vorwissen | 8 | 8 | keine mit ≥ 90 % | 0 | 0 | 0 | 0 |
| wahl | 5 | 0 | 0.885 / 0 | 3 | 0 | 0 | 3 |

