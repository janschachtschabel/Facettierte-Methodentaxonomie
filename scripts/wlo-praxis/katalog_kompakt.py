"""Kompakte Katalogliste für die Fable-Bewertung (Methoden, Ketten, Ablaufmuster, Ansätze)."""
import glob, json, pathlib
W = pathlib.Path(__file__).resolve().parents[2]
z = ["# Katalog kompakt (erzeugt von katalog_kompakt.py)", "", "## Methoden (kennung | name | alternativnamen | eintragsart)", ""]
for f in sorted(glob.glob(str(W / "data/fmt4/methoden/*.json"))):
    d = json.load(open(f, encoding="utf-8"))
    z.append(f"- {d['kennung']} | {d['name']} | {', '.join(d.get('alternativnamen') or [])} | {d.get('eintragsart', '')}")
z += ["", "## Ablaufketten (id | label | Schritte)", ""]
for k in json.load(open(W / "data/ketten.json", encoding="utf-8")):
    z.append(f"- {k['id']} | {k['label']} | " + " – ".join(s["label"] for s in k["schritte"]))
z += ["", "## Ablaufmuster (id | label)", ""]
for m in json.load(open(W / "data/fmt4/ablaufmuster.json", encoding="utf-8"))["muster"]:
    z.append(f"- {m['id']} | {m['label']} | {m.get('status', '')}")
z += ["", "## Didaktische Ansätze (id | name | bereich)", ""]
a = json.load(open(W / "data/fmt4/ansatzregister.json", encoding="utf-8"))["ansaetze"]
for x in (a if isinstance(a, list) else a.values()):
    z.append(f"- {x['id']} | {x['name']} | {x.get('bereich', '')}")
(W / "scripts/wlo-praxis/katalog-kompakt.md").write_text("\n".join(z) + "\n", encoding="utf-8")
