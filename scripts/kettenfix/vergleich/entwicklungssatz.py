"""Trennt aus dem Trainingsteil einen Entwicklungssatz ab, auf dem Varianten verglichen werden, ohne den Testsatz zu berühren.

  python scripts/kettenfix/vergleich/entwicklungssatz.py <daten.jsonl> <ziel.jsonl> --satz=wlo-praxis [--anzahl=400] [--seed=42]
      [--verkleinern=u:6000] [--nur=wlo-praxis,a]

Die Zieldatei hat das Format von daten.jsonl: split=train ohne die abgetrennten Fälle, split=test ist der Entwicklungssatz. Die
bisherigen Testfälle fehlen darin, damit kein Lauf sie versehentlich auswertet. Fälle mit gleicher `herkunft` bleiben zusammen.

--verkleinern=satz:n behält von diesem Satz nur n zufällige Trainingsfälle, --nur=a,b nur die Trainingsfälle dieser Sätze.
Der Entwicklungssatz hängt nur von --satz, --anzahl und --seed ab und ist deshalb in allen Varianten derselbe.
"""
import json
import random
import sys


def abtrennen(faelle, satz, anzahl, seed):
    """Trainingsfälle, davon `anzahl` aus `satz` als split=test; ganze Quellen, höchstens um deren Größe mehr."""
    train = [d for d in faelle if d['split'] == 'train']
    quellen = {}
    for d in train:
        if d['satz'] == satz:
            quellen.setdefault(d.get('herkunft') or d['fall'], []).append(d['fall'])
    if sum(map(len, quellen.values())) < anzahl:
        raise ValueError(f'{satz}: weniger als {anzahl} Trainingsfälle')
    reihenfolge, gewaehlt = sorted(quellen), set()
    random.Random(seed).shuffle(reihenfolge)
    for q in reihenfolge:
        if len(gewaehlt) >= anzahl:
            break
        gewaehlt.update(quellen[q])
    return [{**d, 'split': 'test'} if d['fall'] in gewaehlt else d for d in train]


def verkleinern(faelle, satz, anzahl, seed):
    """Von den Trainingsfällen aus `satz` bleiben `anzahl` zufällige, alle anderen Fälle unverändert."""
    alle = sorted(d['fall'] for d in faelle if d['satz'] == satz and d['split'] == 'train')
    weg = set(alle) - set(random.Random(seed).sample(alle, anzahl))
    return [d for d in faelle if d['fall'] not in weg]


def main():
    schalter = dict(a[2:].split('=', 1) for a in sys.argv[1:] if a.startswith('--'))
    quelle, ziel = [a for a in sys.argv[1:] if not a.startswith('--')]
    seed = int(schalter.get('seed', 42))
    with open(quelle, encoding='utf8') as f:
        faelle = abtrennen([json.loads(z) for z in f], schalter['satz'], int(schalter.get('anzahl', 400)), seed)
    if 'verkleinern' in schalter:
        satz, n = schalter['verkleinern'].rsplit(':', 1)
        faelle = verkleinern(faelle, satz, int(n), seed)
    if 'nur' in schalter:
        faelle = [d for d in faelle if d['split'] == 'test' or d['satz'] in schalter['nur'].split(',')]
    with open(ziel, 'w', encoding='utf8', newline='\n') as f:
        f.writelines(json.dumps(d, ensure_ascii=False) + '\n' for d in faelle)
    print({s: sum(d['split'] == s for d in faelle) for s in ('train', 'test')})


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    main()
