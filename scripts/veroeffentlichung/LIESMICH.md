# Veröffentlichung: öffentliches App-Repo und Vokabular-Repo

Das Entwicklungs-Repo bleibt der einzige Ort, an dem Code und Daten gepflegt werden. Die beiden öffentlichen Repos
werden daraus per Skript erzeugt und nicht von Hand geändert:

| Öffentliches Repo | Inhalt | Skript |
|---|---|---|
| [Szenariobaukasten](https://github.com/janschachtschabel/Szenariobaukasten) | App ohne Entwicklungs- und Planungsdateien | `app_repo.py` |
| [Szenariobaukasten-Vokabulare](https://github.com/janschachtschabel/Szenariobaukasten-Vokabulare) | SKOS-Vokabulare, Deutsch und Englisch, Seiten mit SkoHub auf GitHub Pages | `vokabulare.py` |

## Ablauf bei einer Version

```bash
npm ci && npm run build:data                      # dist-data erzeugen
python3 -m venv /tmp/skos && /tmp/skos/bin/pip install pyshacl==0.40.2

# 1. Vokabulare (OpenEduHub-Quellen bei Bedarf neu laden: --oeh-laden)
/tmp/skos/bin/python -I scripts/veroeffentlichung/vokabulare.py --ziel ../Szenariobaukasten-Vokabulare --fehlende /tmp/fehlend.json
/tmp/skos/bin/python -I scripts/vokabulare/pruefe_skos.py ../Szenariobaukasten-Vokabulare
/tmp/skos/bin/python -I scripts/veroeffentlichung/pruefe_vokabulare.py ../Szenariobaukasten-Vokabulare --app dist-data

# 2. App
python3 -I scripts/veroeffentlichung/app_repo.py --ziel ../Szenariobaukasten
(cd ../Szenariobaukasten && npm ci && npm run build && npm test)

# 3. Ansehen, committen und pushen in den beiden Arbeitskopien (von Hand, nach Freigabe)
```

- `--fehlende` listet Texte ohne englische Fassung. Sie kommen in `data/uebersetzung/en.json` (deutscher Text →
  englischer Text; leerer Wert = bewusst ohne Englisch, etwa deutsche Alternativnamen).
- `texte.json` enthält die Titel, Beschreibungen und einzelne Bezeichnungen der öffentlichen Vokabulare, weil die Texte
  der App für die Entwicklung geschrieben sind. Eine neue Facette braucht dort einen Eintrag unter `schemata`.
  `pruefe_vokabulare.py` meldet doppelte Vokabulare, interne Codes, rohe Schlüssel und fehlende Beschreibungen.
- `app-auswahl.json` legt fest, welche versionierten Dateien in das App-Repo kommen. Braucht ein Test eine weitere
  Datei, dort ergänzen.
- `app_repo.py` bricht ab, wenn es Zugangsschlüssel, Impressumsangaben im Klartext, lokale Rechnerpfade oder Inhalte
  mit NC- oder GPL-Lizenz findet.
- `oeh-quelle/` enthält die übernommenen OpenEduHub-Dateien (CC0) mit Abrufdatum und Prüfsummen (`herkunft.json`).

## Adressen

Alle Begriffe haben Adressen unter `https://w3id.org/szenariobaukasten/`. Der w3id-Eintrag ist noch nicht beantragt. Vorschlag für
`szenariobaukasten/.htaccess` im Repo [perma-id/w3id.org](https://github.com/perma-id/w3id.org):

```apache
RewriteEngine on
# Vokabulare → SkoHub-Seiten (GitHub Pages, eigene Domain)
# Nicht einzeln veröffentlicht: Crosswalks und Entwürfe liefert die App, Teile einer Gruppe stehen auf deren Seite
RewriteRule ^(vocab/(crosswalk__|material(anforderung|bedarf|funktion|herkunft)/).*)$ https://szenariobaukasten.de/$1 [R=302,L]
RewriteRule ^vocab/(adaptivitaet|agentenrolle|aufgabenstruktur|feedback|raumzeit|sequenzlogik)__.*$ https://vocabs.szenariobaukasten.de/$1/ [R=302,L]
RewriteRule ^vocab/?$ https://vocabs.szenariobaukasten.de/ [R=302,L]
RewriteRule ^vocab/(.*)$ https://vocabs.szenariobaukasten.de/$1 [R=302,L]
# Alles andere (Bausteine, Ontologie, JSON-LD-Kontext) → App
RewriteRule ^(.*)$ https://szenariobaukasten.de/$1 [R=302,L]
```
