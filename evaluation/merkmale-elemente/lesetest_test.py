"""Aufruf: python3 lesetest_test.py"""
from lesetest import ersetze, urteil, zaehle


def lesung(werte):
    return {f'x{i}': ({'m': [w, 2]} if w else {}) for i, w in enumerate(werte)}


def fall(a, b):
    return urteil(zaehle(lesung(a), lesung(b), 'm'))[0]


ja = ['a'] * 10 + ['b'] * 10 + [None] * 20
assert fall(ja, ja) == 'text'
assert fall(ja, ['b'] * 10 + ['a'] * 10 + [None] * 20) == 'element', 'Modelle nennen verschiedene Werte'
assert fall(['a', 'b'] + [None] * 38, ['a', 'b'] + [None] * 38) == 'element', 'zu selten'
assert fall(['a'] * 39 + ['b'], ['a'] * 39 + ['b']) == 'element', 'fast immer derselbe Wert'
assert fall(ja, [None] * 40) == 'offen', 'ohne gemeinsame Angaben kein Urteil'
# Mehrere Werte: die Reihenfolge der Nennung zählt nicht, ein fehlender Wert schon.
assert zaehle(lesung([['a', 'b']]), lesung([['b', 'a']]), 'm')['gleich'] == 1
halb = zaehle(lesung([['a', 'b']]), lesung([['a']]), 'm')
assert (halb['gleich'], halb['deckung']) == (0, .5)
# Für die Regel zählt die Deckung: bei einem Wert dasselbe wie gleich, bei mehreren der gemeinsame Anteil.
mehr = [['a', 'b', 'c', 'd']] * 10 + [['e']] * 10
assert fall(mehr, [['a', 'b', 'c']] * 10 + [['e']] * 10) == 'text'
assert fall(mehr, [['a']] * 10 + [['e', 'f']] * 10) == 'element'
# Eine Nachlesung ersetzt ihre Merkmale ganz: Was sie weglässt, bleibt nicht aus der alten Lesung stehen.
assert ersetze({'x': {'m': 1, 'n': 1}}, {'x': {}}, {'m'}) == {'x': {'n': 1}}
assert ersetze({'x': {'m': 1}, 'y': {'m': 1}}, {'x': {'m': 2}}, {'m'}) == {'x': {'m': 2}, 'y': {}}
print('ok')
