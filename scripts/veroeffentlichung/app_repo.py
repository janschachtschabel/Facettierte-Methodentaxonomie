"""Erzeugt den Inhalt des öffentlichen App-Repos (Szenariobaukasten) aus dem Entwicklungs-Repo.

Aufruf (im Entwicklungs-Repo):

    python3 -I scripts/veroeffentlichung/app_repo.py --ziel ../Szenariobaukasten

- Übernimmt nur versionierte Dateien (`git ls-files`), die `app-auswahl.json` unter „aufnehmen“ nennt und nicht
  unter „weglassen“. Damit kommen keine lokalen Dateien (.env, Modelle, Rohdaten) mit.
- Überschreibt bzw. ergänzt die Dateien unter „ersetzen“ aus `vorlagen/app/` (README Deutsch/Englisch, CI, Zitierangabe).
- Ersetzt die Adresse des Entwicklungs-Repos durch die des öffentlichen Repos.
- Prüft das Ergebnis: keine Zugangsdaten, keine Impressumsangaben im Klartext, keine lokalen Rechnerpfade, keine
  Inhalte mit nicht kommerzieller oder GPL-Lizenz. Bei einem Befund endet das Skript mit Code 1.
- Das Zielverzeichnis wird bis auf `.git/` geleert und neu befüllt; es wird nichts committet oder gepusht.
"""
from __future__ import annotations

import argparse
import json
import pathlib
import re
import shutil
import subprocess
import sys

HIER = pathlib.Path(__file__).resolve().parent

# Zerlegt wie in apps/server/src/config.ts, damit diese Datei selbst keine Anschrift im Klartext enthält.
KONTAKT = [
    "".join(["Steuben", "stra"]),
    "".join(["70 71 ", "803"]),
    "".join(["70718", "03"]),
    "".join(["schachtschabel", ".net"]),
    "".join(["janjshandy", "@"]),
]
GEHEIM = re.compile(
    r"(sk-ant-[A-Za-z0-9_-]{20,}|sk-(?:proj-)?[A-Za-z0-9]{32,}|hf_[A-Za-z0-9]{30,}|gh[pousr]_[A-Za-z0-9]{30,}"
    r"|github_pat_[A-Za-z0-9_]{30,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----)"
)
LOKAL = re.compile(r"(C:\\\\?Users\\\\?(jan|AI)\b|/Users/jan/|HP-ENVY|DESKTOP-G9BU3IK)", re.IGNORECASE)
# Nur Hinweis: Pfad des Projektordners in alten Skripten und Kommentaren, verrät nichts, wirkt aber intern.
INTERN = re.compile(r"/mnt/project-files")
LIZENZ = re.compile(r"(CC BY-NC|CC-BY-NC|NonCommercial|GNU GENERAL PUBLIC LICENSE)")
# Dateien, in denen ein Treffer erwartet ist (die Prüfung selbst, Impressums-Test mit zerlegten Angaben).
AUSNAHMEN = {"scripts/veroeffentlichung/app_repo.py", "scripts/veroeffentlichung/test_app_repo.py"}


def versioniert(repo: pathlib.Path) -> list[str]:
    aus = subprocess.run(["git", "-C", str(repo), "ls-files", "-z"], check=True, capture_output=True).stdout
    return [p for p in aus.decode("utf-8").split("\0") if p]


def auswaehlen(dateien: list[str], auswahl: dict) -> list[str]:
    def passt(pfad: str, muster: list[str]) -> bool:
        return any(pfad == m or (m.endswith("/") and pfad.startswith(m)) for m in muster)

    return [d for d in dateien if passt(d, auswahl["aufnehmen"]) and not passt(d, auswahl.get("weglassen", []))]


def ist_text(daten: bytes) -> bool:
    return b"\0" not in daten[:8192]


def pruefen(ziel: pathlib.Path, hinweise: list[str] | None = None) -> list[str]:
    befunde = []
    for datei in sorted(p for p in ziel.rglob("*") if p.is_file() and ".git" not in p.relative_to(ziel).parts[:1]):
        rel = datei.relative_to(ziel).as_posix()
        daten = datei.read_bytes()
        if not ist_text(daten) or rel in AUSNAHMEN:
            continue
        text = daten.decode("utf-8", errors="replace")
        if GEHEIM.search(text):
            befunde.append(f"{rel}: sieht nach einem Zugangsschlüssel aus")
        for k in KONTAKT:
            if k.lower() in text.lower():
                befunde.append(f"{rel}: Impressumsangabe im Klartext ({k[:4]}…)")
        m = LOKAL.search(text)
        if m:
            befunde.append(f"{rel}: lokaler Rechnerpfad oder Gerätename ({m.group(0)})")
        if INTERN.search(text) and hinweise is not None:
            hinweise.append(f"{rel}: nennt den internen Projektordner")
        if LIZENZ.search(text):
            befunde.append(f"{rel}: erwähnt eine NC- oder GPL-Lizenz, prüfen")
    return befunde


def erzeugen(repo: pathlib.Path, ziel: pathlib.Path, auswahl: dict) -> dict:
    dateien = auswaehlen(versioniert(repo), auswahl)
    ziel.mkdir(parents=True, exist_ok=True)
    for alt in ziel.iterdir():
        if alt.name == ".git":
            continue
        shutil.rmtree(alt) if alt.is_dir() else alt.unlink()

    alte, neue = auswahl["alte_adresse"], auswahl["neue_adresse"]
    ersetzt = 0
    muster = re.compile(re.escape(alte), re.IGNORECASE)
    for rel in dateien:
        quelle, ziel_datei = repo / rel, ziel / rel
        ziel_datei.parent.mkdir(parents=True, exist_ok=True)
        daten = quelle.read_bytes()
        if ist_text(daten):
            text, n = muster.subn(neue, daten.decode("utf-8", errors="surrogateescape"))
            ersetzt += n
            daten = text.encode("utf-8", errors="surrogateescape")
        ziel_datei.write_bytes(daten)
        shutil.copymode(quelle, ziel_datei)

    vorlagen = HIER / "vorlagen" / "app"
    for rel in auswahl.get("ersetzen", []):
        quelle = vorlagen / rel
        if not quelle.is_file():
            raise SystemExit(f"Vorlage fehlt: {quelle}")
        (ziel / rel).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(quelle, ziel / rel)

    ordner = {}
    for rel in dateien:
        teil = rel.split("/", 1)[0] if "/" in rel else "(Wurzel)"
        ordner[teil] = ordner.get(teil, 0) + 1
    hinweise: list[str] = []
    befunde = pruefen(ziel, hinweise)
    return {"dateien": len(dateien), "ordner": ordner, "adresse_ersetzt": ersetzt, "befunde": befunde, "hinweise": hinweise}


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__.split("\n", 1)[0])
    p.add_argument("--repo", default=".", help="Wurzel des Entwicklungs-Repos")
    p.add_argument("--ziel", required=True, help="Arbeitskopie des öffentlichen Repos (wird bis auf .git geleert)")
    p.add_argument("--auswahl", default=str(HIER / "app-auswahl.json"))
    a = p.parse_args(argv)
    repo = pathlib.Path(a.repo).resolve()
    ziel = pathlib.Path(a.ziel).resolve()
    if ziel == repo or repo in ziel.parents:
        raise SystemExit("Das Ziel darf nicht im Entwicklungs-Repo liegen.")
    ergebnis = erzeugen(repo, ziel, json.loads(pathlib.Path(a.auswahl).read_text(encoding="utf-8")))
    print(json.dumps(ergebnis, ensure_ascii=False, indent=1))
    return 1 if ergebnis["befunde"] else 0


if __name__ == "__main__":
    sys.exit(main())
