# Lauf T: neue Merkmale aus Texten, kleiner Test (26.12.2026)

Quelle: Branch janschachtschabel/project-thread-aquoeg, evaluation/merkmale-texte, Stand 60aec8f3. Die 200 Fälle aus faelle-probe.txt
(100 Kurzanfragen aus Abläufen, nur die Kurzanfrage; 100 WLO-Stunden mit demselben Text wie bei P1). Aufrufe ohne Werkzeuge, Aufwand low,
je Text `=== TEXT <id> ===`. S1 und S2: Sonnet, langer Auftrag, 15 je Aufruf, Seed 801 und 802. SK: Sonnet, Kurzform, 30 je Aufruf,
Seed 803, mit `bau.lies_kurz` übersetzt. H1: Haiku, langer Auftrag, 15 je Aufruf, Seed 804. Keine Texte.

| Datei | Zeilen | fehlen | Merkmale mit Angabe je Fall | erste Antwort ungültig | verworfene Angaben | unlesbare Angaben | Aufrufe | Tokens Eingabe | davon aus dem Cache | Tokens Ausgabe | Wochenkontingent danach | SHA-256 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| T1-S1.jsonl | 200 | 0 | 9.6 | 58 | 23 | 0 | 18 | 120469 | 57536 | 50109 | 64 % | `b3a3a014a18bdd03f0e519f26bf6a088708c6dc81c506e60e9e46bbc147d50a6` |
| T2-S1.jsonl | 200 | 0 | 8.7 | 1 | 0 | 0 | 15 | 94020 | 33350 | 35923 | 64 % | `e6f78c13eb23b2755152dc9e4062f8462efd4c09c1e275e1874075f58cf4c235` |
| T3-S1.jsonl | 200 | 0 | 5.9 | 6 | 0 | 0 | 16 | 100596 | 37697 | 26549 | 64 % | `3d7b9337cdc8912f42801c06aca23dfab5870f452b752af5d7a545e4dde2487c` |
| T4-S1.jsonl | 200 | 0 | 4.1 | 34 | 2 | 0 | 17 | 115494 | 78740 | 21587 | 64 % | `5b134ddadcb3a9e97644b4ba7a441b2480a7993bbd3e1d7220747d04953ae101` |
| T5-S1.jsonl | 200 | 0 | 2.0 | 66 | 36 | 0 | 19 | 104230 | 41701 | 21920 | 64 % | `c92045d6907abf6c9f290289f683012ba4e3ef2bf51ea620cadcec8d459b2d9c` |
| T1-S2.jsonl | 200 | 0 | 9.6 | 46 | 39 | 0 | 18 | 118111 | 64728 | 48164 | 64 % | `8ddccd437301156b87b3fb584c2b606aa3c5322dcb3b57667d60e67aade0e6a6` |
| T2-S2.jsonl | 200 | 0 | 8.9 | 30 | 37 | 0 | 16 | 102874 | 58820 | 39103 | 64 % | `55f284386a3cd8c49e27ce41425f77868b39eb79710a508760ce86d5a7dd4274` |
| T3-S2.jsonl | 200 | 0 | 6.2 | 13 | 0 | 0 | 15 | 97614 | 51405 | 27709 | 64 % | `beaa66a54433d5a6078eeaede51a90ab40e6de60ecaf7b91ec57fa4554b9c384` |
| T4-S2.jsonl | 200 | 0 | 3.7 | 60 | 4 | 0 | 18 | 124305 | 70971 | 21829 | 64 % | `fa9a737c24ba9b27ca27d5e5a7326f6529685841a2b760051016a41265ed4ad6` |
| T5-S2.jsonl | 200 | 0 | 2.3 | 29 | 1 | 0 | 16 | 88715 | 42162 | 14549 | 64 % | `d498316585b8fd5ce5937470c83914b2560b7d30ed40d0c435df0a2383cd45ef` |
| T1-SK.jsonl | 200 | 0 | 12.5 | 0 | 0 | 169 | 7 | 60369 | 6022 | 13370 | 64 % | `6b8c571dc6c2ae3604c67d649a8db615d3614bb92e9a53974442fc85fed815e6` |
| T2-SK.jsonl | 200 | 0 | 9.0 | 0 | 0 | 301 | 7 | 59066 | 5642 | 11743 | 64 % | `adb74451126df4eeb7d4922c28a0670abf174fda99dcc042ebdcbd8c4789287f` |
| T3-SK.jsonl | 200 | 0 | 7.9 | 0 | 0 | 16 | 7 | 59355 | 5722 | 8477 | 64 % | `5c34b295d49db7dca907ddad55cfb42239e50859ea80f278f0f1b759fc71541e` |
| T4-SK.jsonl | 200 | 0 | 4.3 | 27 | 0 | 75 | 8 | 70054 | 9519 | 9821 | 64 % | `dd163c89d79cd02fa412a8a456014f8fab31ac466a8845f81f34a9e802a91fd0` |
| T1-H1.jsonl | 200 | 0 | 12.6 | 187 | 388 | 0 | 28 | 187232 | 102702 | 278957 | 64 % | `a2107e1c48b8cdd5a2da5065eb3fcde3baa2044b944beacfdc5a15528b712af1` |
| T2-H1.jsonl | 200 | 0 | 9.1 | 184 | 523 | 0 | 28 | 177673 | 90841 | 270344 | 64 % | `3ac50efc2df33d2950fb4ecc0ffb7fc877ef231efcbb5d1609848aadb659bd2f` |
| T3-H1.jsonl | 200 | 0 | 6.0 | 48 | 17 | 0 | 18 | 116064 | 44551 | 132862 | 64 % | `07b938ba9a6305c1e6849f5b737a90f7d391918815ca27311f5a792e38b4d872` |
| T4-H1.jsonl | 200 | 0 | 2.5 | 129 | 133 | 0 | 23 | 158580 | 68238 | 138450 | 64 % | `7bfad173bc8e4a3733352890805f3ca6af921e57261c15fac24a115cde905dd0` |
| T5-H1.jsonl | 200 | 0 | 2.4 | 184 | 367 | 0 | 41 | 224454 | 91034 | 85515 | 64 % | `b75146869054d5a1c495e1812fd6cc61d0388ff219fb500027bf02373dfc4d4d` |

| Lesung | Aufrufe | Tokens Eingabe | davon aus dem Cache | Tokens Ausgabe |
|---|---:|---:|---:|---:|
| S1 | 85 | 534809 | 249024 | 156088 |
| S2 | 83 | 531619 | 288086 | 151354 |
| SK | 29 | 248844 | 26905 | 43411 |
| H1 | 138 | 864003 | 397366 | 906128 |

Die Läufe wurden nach T1-S1 bis T3-S1 einmal neu gestartet, um blockweise zu pushen; der Verbrauch der dabei abgebrochenen ersten Aufrufe (höchstens fünf, T4-S1) ist nicht erfasst.
Die Kurzform (SK) wurde nach T1 bis T3 verworfen; T5-SK wurde nicht mehr gelesen. Ein zweiter Neustart vor T5 hat wieder höchstens fünf begonnene Aufrufe ohne erfassten Verbrauch hinterlassen.

## Block N1: Nachtest

Stand d17c72d8: N1-AUFTRAG.md, dieselben 200 Fälle, 15 je Aufruf, Aufwand low. S1 Sonnet (Seed 811), H1 Haiku (Seed 812). Eingelesen mit
`bau.pruefe` (Klammerfehler geheilt, erfundene Werte und Angaben ohne Grundlage verworfen und gezählt). Wiederholt nur bei unlesbarem
JSON oder fehlenden Fällen.

| Datei | Zeilen | fehlen | Merkmale mit Angabe je Fall | Verstöße | Fälle mit Verstoß | Antworten ohne lesbaren Fall | Aufrufe | Tokens Eingabe | davon aus dem Cache | Tokens Ausgabe | Wochenkontingent danach | SHA-256 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| N1-S1.jsonl | 200 | 0 | 5.4 | 0 | 0 | 0 | 14 | 86753 | 37296 | 25678 | 64 % | `999452bb63a346926b0bb60003274299d66693d21c64598939ae6e4c2724791c` |
| N1-H1.jsonl | 200 | 0 | 6.5 | 14 | 14 | 18 | 16 | 97401 | 34188 | 152172 | 64 % | `8d946ce1eac04c01b6e7d9f63339050913a51aacc7522105ff9f447b395f0e95` |

Verstöße je Lesung, Merkmal und Art: H1 aktivitaet: keine Grundlage 14.

T1-H1n bis T3-H1n entfallen: Die verworfenen ersten Antworten von H1 sind nicht gespeichert.

## Große Annotation

Stand 8cf7808e: G1 bis G3, 15 Texte je Aufruf, Aufwand low, bis zu 9 Aufrufe zugleich. GE: die 2.712 Trainingsfälle ohne Abläufe, Sonnet,
Seeds 901 bis 903. GW: die 515 weiteren WLO-Einträge (faelle-wlo-weitere.txt, Text = Kurzanfrage aus der WLO-Auswertung), Sonnet, Seeds 901
bis 903. GH: die 400 dev-Fälle und die 1.000 Fälle von Teil B, Haiku, Seeds 911 bis 913. GA: die 27.826 Kurzanfragen aus Abläufen des
Trainingsteils, Sonnet, Portionen aus portionen.py (Stand 32362ac2, Startwert 42), innerhalb der Portion mit random.Random(921) gemischt.
GZ: dasselbe für die 6.863 zurückgehaltenen Abläufe (Auswahl und Test), getrennt, nie zum Training. GA- und GZ-Etiketten liegen nur lokal.
Kein Testfall, kein Fall mit dem Text eines Testfalls, kein KI-Vorbehalt (GW geprüft); GA ohne die 6.863 zurückgehaltenen. Eingelesen mit
`bau.pruefe`; wiederholt nur bei unlesbarem JSON oder fehlenden Fällen.

| Datei | Zeilen | fehlen | Merkmale mit Angabe je Fall | Verstöße | Fälle mit Verstoß | ohne lesbare Antwort | Aufrufe | Tokens Eingabe | davon aus dem Cache | Tokens Ausgabe | letzter Aufruf | Wochenkontingent danach | SHA-256 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|---|
| GE-G1.jsonl | 2712 | 0 | 10.1 | 0 | 0 | 0 | 181 | 1213719 | 671040 | 529495 | 22:39 | 65 % | `cc1b307cc59e8b8e65a3074c96c81ba4550a8b0430d5a466e5d03b42a689c733` |
| GE-G2.jsonl | 2712 | 0 | 8.4 | 0 | 0 | 1 | 182 | 1227657 | 683456 | 440805 | 22:46 | 66 % | `60c35080c9a7843bb366191fb8e708af9fa151e21effc5681bd0f783ae5ce3bb` |
| GE-G3.jsonl | 2712 | 0 | 5.1 | 2 | 2 | 0 | 181 | 1240053 | 697500 | 295953 | 22:52 | 66 % | `d12a62ccc4cb18c15c767e887dc3da7abceedbd30038375484d95edf14dd0967` |
| GW-G1.jsonl | 515 | 0 | 10.1 | 0 | 0 | 1 | 36 | 240595 | 134208 | 100608 | 22:57 | 66 % | `f47c6b89b1d738476c5e205b6e8f5c72cd9784d8a7f4e72b87f1d26c32f2aefc` |
| GW-G2.jsonl | 515 | 0 | 8.9 | 1 | 1 | 14 | 36 | 244539 | 135936 | 88781 | 22:58 | 66 % | `ff486eacc5ee2087d54248647867426ced05852e5371223d9cdeecca06b9fdbd` |
| GW-G3.jsonl | 515 | 0 | 5.3 | 0 | 0 | 0 | 35 | 241139 | 135625 | 56531 | 23:00 | 66 % | `7378144a57a0ffe13ed76948e07825b9829ee013d8a2e9b506dd6e959dbd9814` |
| GH-G1.jsonl | 1400 | 0 | 12.3 | 219 | 68 | 1 | 95 | 637846 | 350432 | 1077392 | 23:13 | 66 % | `de490e251ad22157611ff3c3235795b060fb2822a049fde598aab5c5695a3db1` |
| GH-G2.jsonl | 1400 | 0 | 9.4 | 135 | 68 | 31 | 97 | 655665 | 362496 | 960131 | 23:21 | 66 % | `92741d30bcd2e481122648af548dced2562cecb6f4a64a2df857782b8b4e5b96` |
| GH-G3.jsonl | 1400 | 0 | 5.7 | 263 | 57 | 49 | 98 | 672908 | 375875 | 761674 | 23:28 | 67 % | `59da755d0cdebd86b591c5fc31ccba1a42e32eceac0bf3c4938ad296fe3eddf6` |
| GA-01-G1.jsonl | 2002 | 0 | 10.8 | 0 | 0 | 28 | 136 | 956828 | 507008 | 416511 | 23:46 | 67 % | `83748650899ae65565d6f348364fa1de97bd82694be8e1629e84f2b1a24759ee` |
| GA-01-G2.jsonl | 2002 | 0 | 9.2 | 0 | 0 | 14 | 135 | 957005 | 509760 | 358616 | 23:51 | 67 % | `389fe65fac66119dde7b7121f5fae34f64e29f7ac7a321c87d5bbbad7e998742` |
| GA-01-G3.jsonl | 2002 | 0 | 5.5 | 0 | 0 | 1 | 135 | 968025 | 523125 | 237194 | 23:56 | 67 % | `4398b15338598d06ffe2ad40982a2d9c42151f575b3812c47b70171d73c56c07` |
| GA-02-G1.jsonl | 2002 | 0 | 11.0 | 0 | 0 | 14 | 135 | 947024 | 503280 | 423882 | 00:03 | 67 % | `c1d6a0f7a863e354545f9c4bb07f2490606fb59b5b278d640bfb9081d461b877` |
| GA-02-G2.jsonl | 2002 | 0 | 9.3 | 1 | 1 | 1 | 135 | 951844 | 509760 | 363052 | 00:08 | 68 % | `30086aebaf92c4360a17a49efdec010c200ab417f3a85fd21c3427ab631da11f` |
| GA-02-G3.jsonl | 2002 | 0 | 5.5 | 5 | 5 | 40 | 137 | 980561 | 530875 | 237540 | 00:13 | 68 % | `64557ba743a4bb33a6622c1cd45c61d266e7c56c02af2d9c9d6d78abbf67977a` |
| GA-03-G1.jsonl | 2002 | 0 | 10.9 | 0 | 0 | 14 | 135 | 950934 | 503280 | 421951 | 00:40 | 68 % | `c2d317c19470c6103c28e4c17155dcdc25d35616f7b05ca0501ce0ddc7157cd0` |
| GA-03-G2.jsonl | 2002 | 0 | 9.3 | 0 | 0 | 1 | 135 | 954918 | 509760 | 363623 | 00:45 | 68 % | `470a214d6ee425fdad51ab51b94edb68291c67049f4d810c032a38a589b2a0d2` |
| GA-03-G3.jsonl | 2002 | 0 | 5.4 | 2 | 2 | 15 | 135 | 970531 | 523125 | 234047 | 00:53 | 69 % | `668a1450ab368cdb804777fff58467a7e035e338edcdd5b984e0b44929c03d8c` |
| GA-04-G1.jsonl | 2002 | 0 | 11.0 | 0 | 0 | 0 | 134 | 942286 | 499552 | 424145 | 01:01 | 69 % | `954ecd22aa27ca4509c16183031421fef94e2ecc955b54f3360cc4a648939497` |
| GA-04-G2.jsonl | 2002 | 0 | 9.2 | 1 | 1 | 0 | 134 | 948777 | 505984 | 358551 | 01:08 | 69 % | `0e4d3cc329b1054952c522cd4bbb490bf5eda2f8b7d425d981f3b8b0e0cc2b3e` |
| GA-04-G3.jsonl | 2002 | 0 | 5.4 | 2 | 2 | 0 | 134 | 961733 | 519250 | 230781 | 01:12 | 69 % | `dca48efba409729dd7736f95d910a9175a7fd5c0116bbab79c2cf4240df55b86` |
| GA-05-G1.jsonl | 2002 | 0 | 11.0 | 0 | 0 | 14 | 135 | 949431 | 503280 | 425281 | 01:19 | 69 % | `e6c4ee4081ae468a4877602d7cde0b13b6ff4eeb117dbd7413c587def78b7283` |
| GA-05-G2.jsonl | 2002 | 0 | 9.2 | 0 | 0 | 28 | 136 | 962735 | 513536 | 361640 | 01:25 | 70 % | `efd3e4bea608f7f5cb1af2361ba74ba9ba46c27c7bb6487a9743dec7d6b480fe` |
| GA-05-G3.jsonl | 2002 | 0 | 5.4 | 1 | 1 | 12 | 135 | 969296 | 523125 | 233030 | 01:29 | 70 % | `3b254ee5985d82a1f8eb690cea859ba96f5dc6315d7b9578f591df2b51496b77` |
| GA-06-G1.jsonl | 2002 | 0 | 10.9 | 0 | 0 | 14 | 135 | 949171 | 503280 | 419138 | 01:36 | 70 % | `46274ff8d34c931491d70f4a885dd934e607abf28d34aaf339f9045a2eb1a8fd` |
| GA-06-G2.jsonl | 2002 | 0 | 9.2 | 0 | 0 | 14 | 135 | 956120 | 509760 | 359498 | 01:41 | 70 % | `36583b5e328e64c51c8810123c6ab7297711acddf9e57ad49e3b6ab7e3696471` |
| GA-06-G3.jsonl | 2002 | 0 | 5.3 | 2 | 2 | 14 | 135 | 969815 | 523125 | 229452 | 01:46 | 70 % | `0a36e378179f4dd8478f537372f31343f5b7069fc77305807deeadb1e8743a8a` |
| GA-07-G1.jsonl | 2002 | 0 | 11.0 | 1 | 1 | 0 | 134 | 942706 | 499552 | 421964 | 01:52 | 71 % | `9a31446b1edf004817cd13919f84b0e39f6fc0304b4fa8062d31ebf2494e6a70` |
| GA-07-G2.jsonl | 2002 | 0 | 9.1 | 0 | 0 | 0 | 134 | 949180 | 505984 | 355536 | 01:57 | 71 % | `383ad6049daa9cea28c8f5288c6ebb25a66809fd9acec04dbe150868d10eca6b` |
| GA-07-G3.jsonl | 2002 | 0 | 5.3 | 5 | 5 | 15 | 135 | 969405 | 523125 | 228129 | 02:02 | 71 % | `1e7cb637c8a61fe2c0ccffc616a3c9e8ec2ac31ea3d57186ff2c2876014d741b` |
| GA-08-G1.jsonl | 2002 | 0 | 11.0 | 0 | 0 | 14 | 135 | 949484 | 503280 | 424878 | 02:08 | 71 % | `3ddd079fea61191f7080e63a7fe12748694fe41c7e0bed3026c42fd593de0d2c` |
| GA-08-G2.jsonl | 2002 | 0 | 9.2 | 0 | 0 | 28 | 136 | 962386 | 513536 | 359776 | 02:14 | 71 % | `6e3213dd2f982e29364a008ed9e02e88098230c3079a6dd28fbd153d76bb9d26` |
| GA-08-G3.jsonl | 2002 | 0 | 5.3 | 2 | 2 | 14 | 135 | 969457 | 523125 | 228889 | 02:18 | 71 % | `5eb773d747411dbe0425b5e7af5d1ba0c2659af69ed97ef64e405cc1f67d1776` |
| GA-09-G1.jsonl | 2002 | 0 | 11.0 | 0 | 0 | 15 | 135 | 951251 | 503280 | 422061 | 02:25 | 72 % | `c3aa1a518b9b44e8e56ea460866a0ace550ac42dd8f2c2f141bc2c344220fae7` |
| GA-09-G2.jsonl | 2002 | 0 | 9.1 | 1 | 1 | 14 | 135 | 957892 | 509760 | 358366 | 02:30 | 72 % | `7c91df8e439fd83b713beb6c54f656f0e17985d489502331fb3175dc989796be` |
| GA-09-G3.jsonl | 2002 | 0 | 5.4 | 0 | 0 | 0 | 134 | 963717 | 519250 | 230276 | 02:35 | 72 % | `b2670a5f66bbff4af1a1214a431b9e829df3fbc2171446c7f7d2639fbb1d0f67` |
| GA-10-G1.jsonl | 2002 | 0 | 10.9 | 1 | 1 | 1 | 135 | 948216 | 503280 | 418496 | 02:41 | 72 % | `1f57467bd9749826c164285b54a9a3917d67fe188c73572703269415524d6455` |
| GA-10-G2.jsonl | 2002 | 0 | 9.1 | 1 | 1 | 15 | 135 | 957116 | 509760 | 356905 | 02:46 | 72 % | `df787bbdde73007a0884d660a2a39f04c52c8c81d91cfd938a0d3ca5f4a0bae2` |
| GA-10-G3.jsonl | 2002 | 0 | 5.3 | 7 | 6 | 0 | 134 | 963438 | 519250 | 228774 | 02:51 | 72 % | `78d355bd2ffef4577644ba2eca9614e8a42299003a0a16c2e682f76b36abe5d8` |
| GA-11-G1.jsonl | 2002 | 0 | 11.0 | 0 | 0 | 0 | 134 | 942664 | 499552 | 422482 | 02:57 | 73 % | `ac5ac240783d8c9010aa187c91228de312b817a409a5ad7b29fd8416b09d8c2f` |
| GA-11-G2.jsonl | 2002 | 0 | 9.2 | 0 | 0 | 13 | 135 | 956045 | 509760 | 357420 | 03:02 | 73 % | `bbf64990d9fc1be54122683d54766aff7c9edb0fc465f3c612902d88ddadc9fa` |
| GA-11-G3.jsonl | 2002 | 0 | 5.3 | 0 | 0 | 1 | 135 | 967515 | 523125 | 227769 | 03:07 | 73 % | `f7e3f63b6ee99c6a5594003007d1aabe102b4e0620fdee31bd5e6f7241cad8b0` |
| GA-12-G1.jsonl | 2002 | 0 | 10.9 | 2 | 2 | 0 | 134 | 942472 | 499552 | 419579 | 03:13 | 73 % | `aab2f6b6397e33b17f3a0c92b031df58a8ad2b0fdfd36bc2a8365b4eee9c9fed` |
| GA-12-G2.jsonl | 2002 | 0 | 9.1 | 0 | 0 | 0 | 134 | 948644 | 505984 | 355181 | 03:18 | 73 % | `be29f78759256ef60e79459418e284cfc1090d8d82dc0af937e6c83096fa6788` |
| GA-12-G3.jsonl | 2002 | 0 | 5.2 | 3 | 3 | 0 | 134 | 961927 | 519250 | 225588 | 03:23 | 73 % | `ba7aa4d9d10922c29c8f22d7c3bd9afb9ba804d4c637db51e7aaf11e009529f8` |
| GA-13-G1.jsonl | 2002 | 0 | 10.8 | 0 | 0 | 0 | 134 | 944889 | 499552 | 415526 | 03:29 | 74 % | `81d7b96ab643e39d7d24afedb0407cc68e76a6d789a70113b03e004ff3085377` |
| GA-13-G2.jsonl | 2002 | 0 | 9.0 | 1 | 1 | 28 | 136 | 965263 | 513536 | 352583 | 03:34 | 74 % | `b2290a457686620ee585d1df1feaafb71f8a5d69269fdede5a5c575a771c8c51` |
| GA-13-G3.jsonl | 2002 | 0 | 5.1 | 4 | 3 | 13 | 135 | 971106 | 523125 | 221969 | 03:39 | 74 % | `77e75c8ae1e8ba9766633080d46f8b39ad92e909d47f49377cdee63556b0d90c` |
| GA-14-G1.jsonl | 1800 | 0 | 10.7 | 0 | 0 | 1 | 121 | 851766 | 451088 | 371449 | 03:44 | 74 % | `a22f60dbca9f5ea43b802c4f224b5c40afd2705b9a441b7f0bcfc7e9a9dedf5c` |
| GA-14-G2.jsonl | 1800 | 0 | 8.8 | 0 | 0 | 0 | 120 | 853097 | 453120 | 312764 | 03:49 | 74 % | `193cd1c2fba340ea31ad57a56e9c69989e2d24cb88888b9c16425b83a745ba7b` |
| GA-14-G3.jsonl | 1800 | 0 | 5.0 | 4 | 4 | 2 | 121 | 869787 | 468875 | 195252 | 03:53 | 74 % | `6618332170dee74e61e31666037f745c2f1e95142dfa9d9bb0f92f334996f48b` |
| GZ-01-G1.jsonl | 2002 | 0 | 10.9 | 0 | 0 | 15 | 135 | 949134 | 503280 | 420531 | 04:00 | 75 % | `bee6ee1ab45217e0b61d3891d122843366d139730a884048762b56b21776096d` |
| GZ-01-G2.jsonl | 2002 | 0 | 9.3 | 0 | 0 | 14 | 135 | 955996 | 509760 | 360805 | 04:05 | 75 % | `9c8a8f768d3ec364115811ce7c03126d7efd38e4fb74d648c45be09212ae3a20` |
| GZ-01-G3.jsonl | 2002 | 0 | 5.5 | 9 | 9 | 1 | 135 | 966882 | 523125 | 236939 | 04:11 | 75 % | `16e4a6d98aa84a1a5f8f0a6457d8a5bb85f0d2b99d20d3067a70b4b2c2de623f` |
| GZ-02-G1.jsonl | 2002 | 0 | 11.0 | 0 | 0 | 15 | 135 | 949509 | 503280 | 422228 | 04:28 | 75 % | `cb24527171bcb61ef6673a5cb75afd44fa478cbbccda4d1d4aa5fa24cd06b03c` |
| GZ-02-G2.jsonl | 2002 | 0 | 9.2 | 0 | 0 | 14 | 135 | 955743 | 509760 | 359208 | 04:42 | 75 % | `126b174cf1c3aa2e103c75fe42c1f94794228056e19d3a0a05e6c7220c78bc4b` |
| GZ-02-G3.jsonl | 2002 | 0 | 5.4 | 1 | 1 | 30 | 136 | 976382 | 527000 | 231736 | 04:49 | 75 % | `c9fd3e10e4f84fb8a47f378413a39d1c79c7c5e06134dd7d7843400244ea9de9` |
| GZ-03-G1.jsonl | 2002 | 0 | 11.0 | 0 | 0 | 0 | 134 | 943947 | 499552 | 421350 | 04:56 | 76 % | `77d96dc4e9fae130f124aaec5316b97ae2ca03e82d9485a586fb5485cd03b0af` |
| GZ-03-G2.jsonl | 2002 | 0 | 9.0 | 0 | 0 | 0 | 134 | 950117 | 505984 | 353768 | 05:01 | 76 % | `81d145dc6773be40bd1503e1a6db38acab72c48b65f74688c7a05c14768a2974` |
| GZ-03-G3.jsonl | 2002 | 0 | 5.3 | 1 | 1 | 0 | 134 | 963402 | 519250 | 227322 | 05:06 | 76 % | `ccf62ecc5ebfe42897be0432659ec205a159cae3cc81993052b0e7f8bf258590` |
| GZ-04-G1.jsonl | 857 | 0 | 10.8 | 0 | 0 | 0 | 58 | 406363 | 216224 | 177136 | 05:09 | 76 % | `ba24ee1033146e0a8804cb247a396dd2959326e83d9ed1992ff2a8b05307f4fb` |
| GZ-04-G2.jsonl | 857 | 0 | 9.0 | 0 | 0 | 14 | 59 | 416332 | 222784 | 151017 | 05:11 | 76 % | `0a574fa8499a199c981444246b3cae85b4d5de8fb7156b9e351e6d78735bc1d1` |
| GZ-04-G3.jsonl | 857 | 0 | 5.2 | 3 | 3 | 13 | 59 | 421769 | 228625 | 97013 | 05:13 | 76 % | `ff8b30b66ee3f483754a749aeccc52c50a323121d492cb74f27bc4ab38dc96f9` |

- GE: 8136 Zeilen, 4947682 Tokens, 1824 Tokens je Fall (alle drei Blöcke). Häufigste Verstöße: ? (unbekannt) 1, gruppenbildung (keine Grundlage) 1.
- GW: 1545 Zeilen, 972193 Tokens, 1888 Tokens je Fall (alle drei Blöcke). Häufigste Verstöße: facharbeitsweise (keine Grundlage) 1.
- GH: 4200 Zeilen, 4765616 Tokens, 3404 Tokens je Fall (alle drei Blöcke). Häufigste Verstöße: produktart (keine Grundlage) 44, erkenntnisweg (keine Grundlage) 36, perspektiven (keine Grundlage) 29, ergebnistraeger (keine Grundlage) 25, bewegungsmuster (keine Grundlage) 24, untersuchung (keine Grundlage) 23, aufhaenger (keine Grundlage) 23, verfahren (keine Grundlage) 21.
- GA: 83478 Zeilen, 53916001 Tokens, 1938 Tokens je Fall (alle drei Blöcke). Häufigste Verstöße: material (keine Grundlage) 10, gruppenbildung (keine Grundlage) 7, ? (unbekannt) 6, sicherung (keine Grundlage) 6, vorliebe (keine Grundlage) 3, sprachanforderung (keine Grundlage) 3, gruppenbildung (erfundener Wert) 2, facharbeitsweise (erfundener Wert) 1.
- GZ: 20589 Zeilen, 13314629 Tokens, 1940 Tokens je Fall (alle drei Blöcke). Häufigste Verstöße: gruppenbildung (keine Grundlage) 8, sicherung (keine Grundlage) 2, beurteilung (keine Grundlage) 2, rueckmeldung (keine Grundlage) 1, wer-mit-wem (keine Grundlage) 1.

## Binnendifferenzierung (Block D1), erste Lesung

Die Lesungen dieses Abschnitts heißen jetzt GD-E-1, HD-1, BE-1 und HBE-1.

Stand 1b4598ea (die ersten 100 Texte in BD mit 7508fcd9, ohne „form“). Sonnet, HD und HBE Haiku; 15 Texte je Aufruf, Aufwand low, bis zu 9 Aufrufe zugleich. GD-E: die 3.227 echten
Trainingsstunden. GD-A: 2.000 zufällige Trainingsabläufe und alle 607 weiteren mit „Niveau“, „Förder“, „leistungs“, „heterogen“ oder „Differenzier“ in der Kurzanfrage
(652 von 27.826 enthalten ein solches Wort); 2.607 statt 4.000, nicht aufgefüllt. HD: die 400 Entwicklungsfälle. BD: 1.600 geschriebene Texte, BE: 200, gelesen ohne Vorgabe.
Geschriebene Texte und die Etiketten von GD-A und BD liegen nur lokal. Verstöße nach `bau.pruefe`.

| Datei | Zeilen | Verstöße | Aufrufe | Tokens Eingabe | davon aus dem Cache | Tokens Ausgabe | SHA-256 (textfreie Datei) |
|---|---:|---:|---:|---:|---:|---:|---|
| text-BD (geschrieben, lokal) | 1600 | – | 107 | 663837 | 94215 | 363794 | – |
| text-BE (geschrieben, lokal) | 200 | – | 18 | 110490 | 36017 | 51597 | – |
| BD (lokal) | 1600 | 0 | 107 | 524535 | 200658 | 259554 | `d5d89a7b26a53ec300474c0b97cd7ef62eef9332c646b60ec3e5e0d0f5fb8d68` |
| BE | 200 | 0 | 14 | 65319 | 26502 | 33765 | `910fb943f1307c304c4eeb23018eb7879e22cec0900522261864ee6e2ebebc7d` |
| HBE | 200 | 5 | 14 | 65325 | 26502 | 78890 | `47d86ec545d58dca1bf8dad899821ac4dbeb1066a1907e03b11881cf714d4201` |
| GD-E | 3227 | 0 | 216 | 1053732 | 408888 | 336044 | `bb6b67f66e6fd67aac9b9f1a09b19eded2d48380c3d19558e6922fabf4e90880` |
| GD-A (lokal) | 2607 | 0 | 175 | 912950 | 331275 | 351874 | `72ba23ed0fbc2b54eebdbcdab67b762588c0cc535422af17098f8ad21487da77` |
| HD | 400 | 0 | 32 | 158603 | 58683 | 80812 | `7ab1fdf5a67a524c8c0b8ac815b8eb3ea884405cb64c2cb6c39329e729ebd0a0` |

Zusammen 5111121 Tokens.

### Prüfung der geschriebenen Texte (BD ab Text 101, BE)

`genannt`: vorgegebene Werte, die die Lesung nennt (Arten genannt und einheitlich). `ohne Vorgabe`: gelesene Merkmale ohne Vorgabe.

```
== BD gelesen von BD, form kurz, ab Text 101: 732 Texte, Wörter Mittel 25, höchstens 36, über 40: 0
  genannt: gesamt 1865/1903=98% · art genannt 1654/1691=98% · art einheitlich 211/212=100% · unterschied 577/578=100% · zielstruktur 206/206=100% · differenzierungsart 462/474=97% · zuweisung 218/219=100% · lernstandskenntnis 208/232=90% · heterogenitaet 194/194=100%
  ohne Vorgabe: 281/1765=16% {'unterschied': '54/436', 'zielstruktur': '29/235', 'differenzierungsart': '64/399', 'zuweisung': '63/281', 'lernstandskenntnis': '4/153', 'heterogenitaet': '67/261'}
  ganze-klasse: 65 Fälle, unterschied gelesen 36, andere 18; nur-thema: 65 Fälle, unterschied gelesen 9, andere 7
== BD gelesen von BD, form normal, ab Text 101: 768 Texte, Wörter Mittel 52, höchstens 81, über 120: 0
  genannt: gesamt 2017/2062=98% · art genannt 1771/1816=98% · art einheitlich 246/246=100% · unterschied 674/674=100% · zielstruktur 197/197=100% · differenzierungsart 483/495=98% · zuweisung 243/243=100% · lernstandskenntnis 209/242=86% · heterogenitaet 211/211=100%
  ohne Vorgabe: 449/2054=22% {'unterschied': '59/508', 'zielstruktur': '67/264', 'differenzierungsart': '109/451', 'zuweisung': '101/344', 'lernstandskenntnis': '2/165', 'heterogenitaet': '111/322'}
  ganze-klasse: 59 Fälle, unterschied gelesen 28, andere 33; nur-thema: 53 Fälle, unterschied gelesen 5, andere 13
== BE gelesen von BE, form kurz: 106 Texte, Wörter Mittel 26, höchstens 35, über 40: 0
  genannt: gesamt 292/300=97% · art genannt 257/265=97% · art einheitlich 35/35=100% · unterschied 90/90=100% · zielstruktur 34/34=100% · differenzierungsart 73/78=94% · zuweisung 36/36=100% · lernstandskenntnis 31/34=91% · heterogenitaet 28/28=100%
  ohne Vorgabe: 49/273=18% {'unterschied': '7/61', 'zielstruktur': '4/38', 'differenzierungsart': '11/61', 'zuweisung': '11/47', 'lernstandskenntnis': '1/23', 'heterogenitaet': '15/43'}
  ganze-klasse: 5 Fälle, unterschied gelesen 5, andere 1; nur-thema: 10 Fälle, unterschied gelesen 1, andere 1
== BE gelesen von BE, form normal: 94 Texte, Wörter Mittel 50, höchstens 79, über 120: 0
  genannt: gesamt 233/237=98% · art genannt 207/211=98% · art einheitlich 26/26=100% · unterschied 77/77=100% · zielstruktur 23/23=100% · differenzierungsart 62/63=98% · zuweisung 27/27=100% · lernstandskenntnis 23/26=88% · heterogenitaet 21/21=100%
  ohne Vorgabe: 59/242=24% {'unterschied': '6/55', 'zielstruktur': '15/38', 'differenzierungsart': '10/54', 'zuweisung': '13/40', 'lernstandskenntnis': '1/20', 'heterogenitaet': '14/35'}
  ganze-klasse: 11 Fälle, unterschied gelesen 8, andere 6; nur-thema: 6 Fälle, unterschied gelesen 0, andere 2
== BE gelesen von HBE, form kurz: 106 Texte, Wörter Mittel 26, höchstens 35, über 40: 0
  genannt: gesamt 283/300=94% · art genannt 248/265=94% · art einheitlich 35/35=100% · unterschied 89/90=99% · zielstruktur 33/34=97% · differenzierungsart 71/78=91% · zuweisung 35/36=97% · lernstandskenntnis 28/34=82% · heterogenitaet 27/28=96%
  ohne Vorgabe: 72/289=25% {'unterschied': '9/63', 'zielstruktur': '12/45', 'differenzierungsart': '17/66', 'zuweisung': '15/50', 'lernstandskenntnis': '0/19', 'heterogenitaet': '19/46'}
  ganze-klasse: 5 Fälle, unterschied gelesen 4, andere 2; nur-thema: 10 Fälle, unterschied gelesen 3, andere 3
== BE gelesen von HBE, form normal: 94 Texte, Wörter Mittel 50, höchstens 79, über 120: 0
  genannt: gesamt 229/237=97% · art genannt 203/211=96% · art einheitlich 26/26=100% · unterschied 75/77=97% · zielstruktur 23/23=100% · differenzierungsart 62/63=98% · zuweisung 26/27=96% · lernstandskenntnis 22/26=85% · heterogenitaet 21/21=100%
  ohne Vorgabe: 78/260=30% {'unterschied': '10/59', 'zielstruktur': '20/43', 'differenzierungsart': '14/58', 'zuweisung': '18/45', 'lernstandskenntnis': '0/18', 'heterogenitaet': '16/37'}
  ganze-klasse: 11 Fälle, unterschied gelesen 7, andere 8; nur-thema: 6 Fälle, unterschied gelesen 4, andere 4
```

Gegenprobe „ganze-klasse“ in BD ab Text 101: Die Lesung nennt den Unterschied oft trotzdem. Bei „leistung“, „interesse“ und „alter“ (28 von 28) ist auch die Aussage über die ganze
Klasse ein Unterschied in der Gruppe; bei den übrigen Werten sind es 35 von 96. Die Grundlage ist fast immer 2.

## Binnendifferenzierung (Block D1), zweite Lesung mit berichtigtem Auftrag

Stand cecfb50e. Gleiche Texte, Aufrufgrößen und Modelle wie bei der ersten Lesung. Zuerst eine Probe (P2-BD: die 124 „ganze-klasse“-Texte ab 101 und 100 zufällige der Arten genannt
und einheitlich ab 101; P2-E: 300 zufällige echte Stunden), Startwert 42. Alle drei Grenzen aus `../LIESMICH.md` gehalten:

```
ganze-klasse mit unterschied: 5/96 = 5 % (Grenze 20); gemeinsam bei echten Stunden: 0/300 = 0 % (Grenze 10); Vorgaben gefunden: 301/312 = 96 % (Grenze 90)
je Merkmal: {'unterschied': '95/95', 'heterogenitaet': '33/33', 'zielstruktur': '36/36', 'zuweisung': '38/39', 'differenzierungsart': '72/75', 'lernstandskenntnis': '27/34'}
echte Stunden je Merkmal: {'differenzierungsart': 81, 'unterschied': 17, 'heterogenitaet': 9, 'zuweisung': 19, 'zielstruktur': 2, 'lernstandskenntnis': 5} mit mindestens einem: 91
gilt
```

| Datei | Zeilen | Verstöße | Aufrufe | Tokens Eingabe | davon aus dem Cache | Tokens Ausgabe | SHA-256 (textfreie Datei) |
|---|---:|---:|---:|---:|---:|---:|---|
| P2-BD (lokal) | 224 | 0 | 16 | 80751 | 35295 | 30044 | `87db7c88ee71c49ace67839151c32e11634d2757280d2e0a23d42b7cd03bd063` |
| P2-E (lokal) | 300 | 0 | 20 | 107521 | 47060 | 26394 | `ce5594145be1b4bc484bd328a62a7730ad6a79df2eb3c1adedfe7e78c6c59023` |
| GD-E | 3227 | 0 | 216 | 1152590 | 508248 | 264870 | `5890a4d824d7386b213e48dc1cafc39eea52491048db1ca08e6cb84e11364a19` |
| GD-A (lokal) | 2607 | 0 | 174 | 988624 | 409422 | 313369 | `3b3fa943b5d57e555a9e0c42e09c9fa9a8bfe911136148a347ba2d64ee56fc10` |
| BD (lokal) | 1600 | 0 | 107 | 573513 | 251771 | 252261 | `c4ff412732a96b5382ad7fbba3ef7eeced499f2c591c3d38755552bc947e2328` |
| BE | 200 | 0 | 14 | 71802 | 32942 | 31561 | `3eee388cdad17a24eb07d21042737549778c658aeca7f6394cf99619504ebe16` |
| HD | 400 | 2 | 32 | 173111 | 72943 | 50812 | `f7645fad3c980714edc20b0e41ca38bb0416aca07c79cf6ad0fdcfea3535a8c8` |
| HBE | 200 | 3 | 16 | 82518 | 37648 | 69652 | `296f463e6a27f74b1c3f57d291b315eae4d8e85dbff9c32d87d045b15bdfd5d9` |

Zusammen 4269393 Tokens.

### Prüfung der geschriebenen Texte (BD ab Text 101, BE)

```
== BD gelesen von BD, form kurz, ab Text 101: 732 Texte, Wörter Mittel 25, höchstens 36, über 40: 0
  genannt: gesamt 1857/1903=98% · art genannt 1646/1691=97% · art einheitlich 211/212=100% · unterschied 575/578=99% · zielstruktur 206/206=100% · differenzierungsart 462/474=97% · zuweisung 217/219=99% · lernstandskenntnis 203/232=88% · heterogenitaet 194/194=100%
  ohne Vorgabe: 252/1735=15% {'unterschied': '53/435', 'zielstruktur': '4/210', 'differenzierungsart': '62/398', 'zuweisung': '60/277', 'lernstandskenntnis': '1/149', 'heterogenitaet': '72/266'}
  ganze-klasse: 65 Fälle, unterschied gelesen 18, andere 17; nur-thema: 65 Fälle, unterschied gelesen 9, andere 5
== BD gelesen von BD, form normal, ab Text 101: 768 Texte, Wörter Mittel 52, höchstens 81, über 120: 0
  genannt: gesamt 2022/2062=98% · art genannt 1776/1816=98% · art einheitlich 246/246=100% · unterschied 673/674=100% · zielstruktur 197/197=100% · differenzierungsart 484/495=98% · zuweisung 243/243=100% · lernstandskenntnis 214/242=88% · heterogenitaet 211/211=100%
  ohne Vorgabe: 385/1991=19% {'unterschied': '58/507', 'zielstruktur': '11/208', 'differenzierungsart': '107/449', 'zuweisung': '100/343', 'lernstandskenntnis': '3/167', 'heterogenitaet': '106/317'}
  ganze-klasse: 59 Fälle, unterschied gelesen 15, andere 26; nur-thema: 53 Fälle, unterschied gelesen 5, andere 13
== BE gelesen von BE, form kurz: 106 Texte, Wörter Mittel 26, höchstens 35, über 40: 0
  genannt: gesamt 294/300=98% · art genannt 259/265=98% · art einheitlich 35/35=100% · unterschied 90/90=100% · zielstruktur 34/34=100% · differenzierungsart 74/78=95% · zuweisung 36/36=100% · lernstandskenntnis 32/34=94% · heterogenitaet 28/28=100%
  ohne Vorgabe: 44/268=16% {'unterschied': '7/61', 'zielstruktur': '1/35', 'differenzierungsart': '9/59', 'zuweisung': '11/47', 'lernstandskenntnis': '1/23', 'heterogenitaet': '15/43'}
  ganze-klasse: 5 Fälle, unterschied gelesen 4, andere 1; nur-thema: 10 Fälle, unterschied gelesen 0, andere 1
== BE gelesen von BE, form normal: 94 Texte, Wörter Mittel 50, höchstens 79, über 120: 0
  genannt: gesamt 233/237=98% · art genannt 207/211=98% · art einheitlich 26/26=100% · unterschied 77/77=100% · zielstruktur 23/23=100% · differenzierungsart 62/63=98% · zuweisung 27/27=100% · lernstandskenntnis 23/26=88% · heterogenitaet 21/21=100%
  ohne Vorgabe: 46/229=20% {'unterschied': '7/56', 'zielstruktur': '3/26', 'differenzierungsart': '10/54', 'zuweisung': '12/39', 'lernstandskenntnis': '1/20', 'heterogenitaet': '13/34'}
  ganze-klasse: 11 Fälle, unterschied gelesen 5, andere 5; nur-thema: 6 Fälle, unterschied gelesen 0, andere 1
== BE gelesen von HBE, form kurz: 106 Texte, Wörter Mittel 26, höchstens 35, über 40: 0
  genannt: gesamt 275/300=92% · art genannt 241/265=91% · art einheitlich 34/35=97% · unterschied 90/90=100% · zielstruktur 31/34=91% · differenzierungsart 67/78=86% · zuweisung 34/36=94% · lernstandskenntnis 26/34=76% · heterogenitaet 27/28=96%
  ohne Vorgabe: 49/261=19% {'unterschied': '10/64', 'zielstruktur': '2/33', 'differenzierungsart': '14/61', 'zuweisung': '5/39', 'lernstandskenntnis': '0/19', 'heterogenitaet': '18/45'}
  ganze-klasse: 5 Fälle, unterschied gelesen 4, andere 2; nur-thema: 10 Fälle, unterschied gelesen 3, andere 0
== BE gelesen von HBE, form normal: 94 Texte, Wörter Mittel 50, höchstens 79, über 120: 0
  genannt: gesamt 222/237=94% · art genannt 196/211=93% · art einheitlich 26/26=100% · unterschied 74/77=96% · zielstruktur 23/23=100% · differenzierungsart 62/63=98% · zuweisung 27/27=100% · lernstandskenntnis 16/26=62% · heterogenitaet 20/21=95%
  ohne Vorgabe: 48/225=21% {'unterschied': '9/58', 'zielstruktur': '6/29', 'differenzierungsart': '10/54', 'zuweisung': '7/34', 'lernstandskenntnis': '1/15', 'heterogenitaet': '15/35'}
  ganze-klasse: 11 Fälle, unterschied gelesen 6, andere 6; nur-thema: 6 Fälle, unterschied gelesen 1, andere 1
```

Erste und zweite Lesung: „ganze-klasse“ mit Unterschied 64 → 33 von 124 (ohne Leistung, Interesse, Alter 36 → 5 von 96), „nur-thema“ 14 → 14 von 118.
GD-E: „gemeinsam“ 1.706 → 19, „entfaellt“ 433 → 68, „nichts“ 434 → 82, „aehnlich“ 21 → 0 von 3.227; mit mindestens einem Merkmal 2.150 → 788.
