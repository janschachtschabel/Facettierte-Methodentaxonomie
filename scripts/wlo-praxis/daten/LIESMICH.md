# WLO-Praxisabläufe, Etappe 1 (Abruf 2026-12-19) – Arbeitsstand

## Ursprungsadressen (Nachweisdienste)

- Regel: Zeigt die `wwwurl` auf einen Nachweisdienst, wird die Ursprungsadresse aus den übrigen WLO-Feldern genommen und dort nach
  der eigenen `robots.txt` abgerufen.
- **rpi-virtuell** (2.124 neue Einträge): sperrt automatischen Abruf in der `robots.txt`. WLO hat dazu keine gespeicherten Dateien
  (nur Vorschaubilder); Beschreibung ab 600 Zeichen bei rund 680, ab 300 bei rund 1.420. Das Feld `ccm:metadatacontributer_provider`
  (vCard) nennt bei 1.298 Einträgen eine konkrete Adresse außerhalb von rpi-virtuell (1.292 verschiedene, 197 Hosts; RPI EKKW-EKHN 255, RPI Loccum 187,
  RPZ Heilsbronn 63); 1.296 abgerufen, 974 lieferten mindestens 600 Zeichen Text, 397 tragen Ablaufsignale.
- **twillo** (440) sperrt `/edu-sharing/` und ist selbst der Speicherort: kein Feld nennt eine andere Adresse des Materials; Links in
  117 Beschreibungen sind Literatur-DOIs. Ebenso ohne Gewinn: zoerr.de, openedu-rlp.de, OERSI-Nachweise (dort zeigt die `wwwurl` schon auf das
  Material, das Anbieterfeld auf den Nachweis).
- **LearningApps** behält sich in der `robots.txt` die Nutzung durch KI vor (`use=reference`): Seiten nicht abgerufen, nur in WLO
  gespeicherter Text.
