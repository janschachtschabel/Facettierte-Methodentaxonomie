"""Entscheidet offene Merkmale nach dem Lesetest an 200 Texten.

Aufruf: python3 lesetest.py ORDNER > LESETEST.md   (schreibt auch lesetest.json; ORDNER enthält T1-S1.jsonl, T1-S2.jsonl, T1-H1.jsonl …)

S1 und S2 sind zwei Lesungen von Sonnet, H1 ist Haiku. Die Regel vergleicht verschiedene Modelle, weil ein Modell sich selbst fast immer zustimmt.
Aus Texten gelesen wird ein Merkmal, wenn Sonnet es in mindestens 10 % der Texte setzt, kein Wert mehr als 90 % der Angaben ausmacht und beide
Modelle dort, wo beide etwas angeben, zu mindestens 70 % dasselbe nennen. Bei Merkmalen mit mehreren Werten zählt je Text der gemeinsame Anteil
aller genannten Werte (Deckung). Unter zehn gemeinsamen Angaben bleibt es offen.
"""
import collections, json, sys
from pathlib import Path
from auswerten import HIER, kappa, lies

SELTEN, EINTOENIG, GLEICH, GEMEINSAM = .10, .90, .70, 10


def menge(antwort, k):
    werte = antwort[k][0] if k in antwort else []
    return frozenset([werte] if isinstance(werte, str) else werte)


def zaehle(erste, zweite, k):
    paare = [(menge(m, k), menge(zweite.get(fall, {}), k)) for fall, m in erste.items()]
    gesetzt = [a for a, _ in paare if a]
    beide = [(a, b) for a, b in paare if a and b]
    haeufig = collections.Counter(w for a in gesetzt for w in a).most_common(1)
    n = len(beide)
    return {
        'gesetzt': len(gesetzt) / len(paare),
        'gesetzt2': sum(bool(b) for _, b in paare) / len(paare),
        'haeufig': haeufig[0][0] if haeufig else None,
        'haeufigAnteil': haeufig[0][1] / len(gesetzt) if haeufig else 0.,
        'beide': n,
        'gleich': sum(a == b for a, b in beide) / n if n else None,
        'deckung': sum(len(a & b) / len(a | b) for a, b in beide) / n if n else None,
        'kappa': kappa([a for a, _ in beide], [b for _, b in beide]),
    }


def ersetze(alt, neu, merkmale):
    """Setzt für die nachgelesenen Merkmale nur die neue Lesung ein."""
    return {fall: {**{k: w for k, w in m.items() if k not in merkmale}, **neu.get(fall, {})} for fall, m in alt.items()}


def lesungen(ordner):
    alle = {r: lies(sorted(Path(ordner).glob(f'T*-{r}.jsonl'))) for r in ('S1', 'S2', 'H1')}
    nach = {r: lies(sorted(Path(ordner).glob(f'N1-{r}.jsonl'))) for r in ('S1', 'H1')}
    # N1 las die Merkmale mit mehreren Werten neu, weil deren Beispiel im ersten Auftrag fehlte.
    neu = {k for d in nach.values() for m in d.values() for k in m}
    return ersetze(alle['S1'], nach['S1'], neu), ersetze(alle['S2'], {}, neu), ersetze(alle['H1'], nach['H1'], neu)


def prozent(x):
    return f'{100 * x:.0f} %'


def urteil(z):
    if z['gesetzt'] < SELTEN:
        return 'element', f"Nur {prozent(z['gesetzt'])} der Texte sagen etwas dazu."
    if z['haeufigAnteil'] > EINTOENIG:
        return 'element', f"Fast immer derselbe Wert ({z['haeufig']}, {prozent(z['haeufigAnteil'])}), es unterscheidet kaum."
    if z['beide'] < GEMEINSAM:
        return 'offen', f"Nur {z['beide']} gemeinsame Angaben beider Modelle, noch kein Urteil."
    if z['deckung'] < GLEICH:
        return 'element', f"Die Angaben der Modelle decken sich nur zu {prozent(z['deckung'])}."
    return 'text', f"Zu {prozent(z['gesetzt'])} der Texte gibt es eine Angabe, die Modelle stimmen zu {prozent(z['deckung'])} überein."


def main(ordner):
    s1, s2, h1 = lesungen(ordner)
    katalog = {m['id']: m for m in json.loads((HIER / 'katalog.json').read_text())['merkmale']}
    aus = {}
    for k in [k for k in katalog if any(k in m for m in s1.values())]:
        z = zaehle(s1, h1, k)
        platz, grund = urteil(z)
        aus[k] = {**{a: round(b, 3) if isinstance(b, float) else b for a, b in z.items()}, 'selbst': selbst if (selbst := zaehle(s1, s2, k)['gleich']) is None else round(selbst, 3), 'platz': platz, 'grund': grund}
    (HIER / 'lesetest.json').write_text(json.dumps(aus, ensure_ascii=False, indent=1) + '\n')
    print(f'# Lesetest an Texten\n\nErzeugt von `lesetest.py`, {len(s1)} Texte, {len(aus)} Merkmale. Die Regel steht im Kopf des Skripts.\n')
    print('| Merkmal | Sonnet setzt | Haiku setzt | häufigster Wert | beide setzen | genau gleich | Deckung | Kappa | Sonnet mit sich selbst | nach der Regel |\n|---|---:|---:|---|---:|---:|---:|---:|---:|---|')
    zahl = lambda x: '–' if x is None else f'{x:.2f}'.replace('.', ',')
    for k, z in aus.items():
        print(f"| {katalog[k]['name']} (`{k}`) | {prozent(z['gesetzt'])} | {prozent(z['gesetzt2'])} | {z['haeufig']} {prozent(z['haeufigAnteil'])} | {z['beide']} | "
              f"{zahl(z['gleich'])} | {zahl(z['deckung'])} | {zahl(z['kappa'])} | {zahl(z['selbst'])} | {z['platz']} |")


if __name__ == '__main__':
    main(sys.argv[1])
