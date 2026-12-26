"""Zwei Stände der App an denselben Fällen vergleichen: python scripts/nachbildung/staende.py <vorher-je-fall.jsonl> <nachher-je-fall.jsonl> <ziel.json>

Je Maß: Mittel vorher und nachher, Differenz mit 95-%-Bereich (Bootstrap über die Fälle), Zahl der besseren und schlechteren Fälle.
"""
import json
import sys

from auswerten import bereich, zeilen

MASSE = ('kette', 'grob', 'folge', 'methode', 'methode_auswahl', 'zeit', 'dauer')


def main():
    vorher, nachher = ({d['fall']: d for d in zeilen(p)} for p in sys.argv[1:3])
    if set(vorher) != set(nachher):
        raise SystemExit(f'verschiedene Fälle: {sorted(set(vorher) ^ set(nachher))[:5]}')
    aus = {'faelle': len(vorher)}
    for m in MASSE:
        paare = [(a, b) for a, b in ((vorher[f].get(m), nachher[f].get(m)) for f in sorted(vorher)) if a is not None and b is not None]
        n = len(paare)
        aus[m] = {'n': n, 'vorher': round(sum(a for a, _ in paare) / n, 4), 'nachher': round(sum(b for _, b in paare) / n, 4),
                  'differenz': bereich([b - a for a, b in paare]), 'besser': sum(b > a for a, b in paare), 'schlechter': sum(b < a for a, b in paare)}
    with open(sys.argv[3], 'w', encoding='utf8') as f:
        json.dump(aus, f, ensure_ascii=False, indent=1)
        f.write('\n')


if __name__ == '__main__':
    main()
