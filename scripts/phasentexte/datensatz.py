"""Ergänzt den Datensatz um die Zieltexte.

  python datensatz.py <phasen.jsonl> <texte.jsonl> <alter Ordner> <neuer Ordner>

phasen.jsonl und texte.jsonl sind Ein- und Ausgabe von zieltexte.py texte. Aus jeder Parquetdatei unter phasen/ und versuch/ wird im neuen
Ordner eine mit eingabe (so, wie Haiku sie bekam, aber mit „Material: keines“, wenn der Text das Material nicht nennt) und den Spalten phaseNr, zieltext, maengel, materialGenutzt und fuersTraining.
"""
import json
import pathlib
import re
import sys

import pyarrow as pa
import pyarrow.parquet as pq

from zieltexte import maengel, zeilen


def lade(phasen, texte):
    return {p['id']: p for p in zeilen(phasen)}, {t['id']: t['text'] for t in zeilen(texte) if t['text']}


def ergaenze(ein, aus, phasen, texte):
    tabelle = pq.read_table(ein)
    ids = tabelle['id'].to_pylist()
    funde = [maengel(texte[i], phasen[i]) if i in texte else None for i in ids]
    genutzt = [None if f is None or not phasen[i]['material'] else 'material fehlt' not in f for i, f in zip(ids, funde)]
    andere = [None if f is None else [m for m in f if m != 'material fehlt'] for f in funde]
    # Ohne diese Zeile lernte das Modell, Material zu übergehen.
    eingaben = [re.sub(r'(?m)^Material: .*$', 'Material: keines', phasen[i]['eingabe']) if g is False else phasen[i]['eingabe'] for i, g in zip(ids, genutzt)]
    tabelle = tabelle.set_column(tabelle.schema.get_field_index('eingabe'), 'eingabe', pa.array(eingaben, pa.string()))
    # Ohne Ziele fehlt der Inhalt: Die Texte bleiben allgemein oder erfinden ihn.
    training = [f == [] and '\nZiele: ' in f'\n{phasen[i]["eingabe"]}' for i, f in zip(ids, andere)]
    for name, werte, typ in (('phaseNr', [int(i.rsplit('-', 1)[1]) for i in ids], pa.int32()), ('zieltext', [texte.get(i) for i in ids], pa.string()),
                             ('maengel', andere, pa.list_(pa.string())), ('materialGenutzt', genutzt, pa.bool_()), ('fuersTraining', training, pa.bool_())):
        tabelle = tabelle.append_column(name, pa.array(werte, typ))
    pathlib.Path(aus).parent.mkdir(parents=True, exist_ok=True)
    pq.write_table(tabelle, aus, compression='zstd')
    return {'phasen': len(ids), 'ohneText': sum(f is None for f in funde), 'mitMaengeln': sum(bool(f) for f in andere),
            'mitMaterial': sum(bool(phasen[i]['material']) for i in ids), 'materialGenutzt': sum(g is True for g in genutzt), 'fuersTraining': sum(training)}


def main(phasen, texte, alt, neu):
    daten = lade(phasen, texte)
    for datei in sorted(pathlib.Path(alt).glob('*/*.parquet')):
        teil = datei.relative_to(alt)
        print(teil.as_posix(), json.dumps(ergaenze(datei, pathlib.Path(neu) / teil, *daten)))


if __name__ == '__main__':
    main(*sys.argv[1:])
