"""Stundenleser ohne trainiertes Sprachmodell: Zeichen-n-Gramme oder fertige Textvektoren (Messplan, günstige Verfahren).

  python scripts/kettenfix/vergleich/guenstig_lauf.py <ngramm|logreg|knn> <variante> <texte.jsonl>
      [--vektoren=<vektoren-name.npz>] [--daten=<datei.jsonl>]

ngramm: TF-IDF über Zeichenfolgen (2 bis 5) und Wörter + logistische Regression, braucht keine Vektoren.
logreg: logistische Regression auf den Vektoren aus vektoren.py. knn: Anteil der Werte unter den ähnlichsten Fällen.
C bzw. k kommen aus einer Kreuzvalidierung innerhalb von split=train. Tragen Fälle eine `herkunft`, bleibt jede Vorlage in
einer Falte und darf nicht zugleich in Training und Test liegen.
Schreibt vorhersagen-<variante>.jsonl (Format wie mehrkopf_lauf.py) nach evaluation/kettenfix/setfit/.
"""
import json
import os
import sys
import warnings

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GridSearchCV, StratifiedGroupKFold, StratifiedKFold
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline, make_union

ZIELE = ['ausgangspunkt', 'arbeitsgegenstand', 'hauptarbeitsform', 'stundenprodukt', 'stundenfunktion', 'sozialform',
         'vorlauf', 'zielart', 'handlung', 'kette']
VERFAHREN = ('ngramm', 'logreg', 'knn')


def aufbau(verfahren, n):
    """Modell, Name des gesuchten Parameters, Kandidaten (k höchstens so groß wie eine Trainingsfalte)."""
    if verfahren == 'knn':
        return KNeighborsClassifier(metric='cosine', weights='distance'), 'n_neighbors', [k for k in (5, 10, 20, 40) if k <= n // 2] or [1]
    regression = LogisticRegression(max_iter=3000)
    if verfahren == 'logreg':
        return regression, 'C', [0.5, 2, 8, 32]
    merkmale = make_union(TfidfVectorizer(analyzer='char_wb', ngram_range=(2, 5), min_df=2, sublinear_tf=True),
                          TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True))
    return make_pipeline(merkmale, regression), 'logisticregression__C', [2, 8, 32]


def trainiere(verfahren, X, y, herkunft):
    with warnings.catch_warnings():
        # scikit-learn 1.10 nennt C künftig alpha; C wirkt in 1.9 (PC) und 1.10 gleich.
        warnings.filterwarnings('ignore', message="'C' was deprecated", category=FutureWarning)
        return suche(verfahren, X, y, herkunft)


def suche(verfahren, X, y, herkunft):
    modell, name, werte = aufbau(verfahren, len(y))
    kleinste = min(y.count(k) for k in set(y))
    if kleinste < 2 or len(set(herkunft)) < 2:
        return modell.set_params(**{name: werte[len(werte) // 2]}).fit(X, y)
    falten = min(5, kleinste, len(set(herkunft)))
    einzeln = len(set(herkunft)) == len(herkunft)
    art = StratifiedKFold if einzeln else StratifiedGroupKFold
    kv = list(art(falten, shuffle=True, random_state=42).split(np.zeros(len(y)), y, None if einzeln else herkunft))
    return GridSearchCV(modell, {name: werte}, cv=kv, scoring='f1_macro').fit(X, y)


def lies(verfahren, daten, texte, vektoren=None):
    """Fall → Ziel → wert, p, top3 für alle Fälle mit split=test."""
    if verfahren not in VERFAHREN:
        raise ValueError(f'Verfahren: {", ".join(VERFAHREN)}')
    train, test = ([d for d in daten if d['split'] == s] for s in ('train', 'test'))
    doppelt = {d['herkunft'] for d in train if 'herkunft' in d} & {d['herkunft'] for d in test if 'herkunft' in d}
    if doppelt:
        raise ValueError(f'Herkunft in Training und Test: {", ".join(sorted(map(str, doppelt))[:5])}')
    eingabe = (lambda ds: [texte[d['fall']] for d in ds]) if verfahren == 'ngramm' else (lambda ds: np.array([vektoren[d['fall']] for d in ds]))
    aus = {d['fall']: {'fall': d['fall']} for d in test}
    X_test = eingabe(test)
    for ziel in ZIELE:
        tr = [d for d in train if d['labels'].get(ziel) is not None]
        if not tr:
            continue
        y = [d['labels'][ziel] for d in tr]
        if len(set(y)) == 1:
            klassen, P = y[:1], np.ones((len(test), 1))
        else:
            modell = trainiere(verfahren, eingabe(tr), y, [str(d.get('herkunft', d['fall'])) for d in tr])
            klassen, P = list(modell.classes_), modell.predict_proba(X_test)
        for d, p in zip(test, P):
            top = [[klassen[i], round(float(p[i]), 4)] for i in p.argsort()[::-1][:3]]
            aus[d['fall']][ziel] = {'wert': top[0][0], 'p': top[0][1], 'top3': top}
    return aus


def main(argv):
    opt = dict(a[2:].split('=', 1) for a in argv if a.startswith('--'))
    verfahren, variante, texte_datei = [a for a in argv if not a.startswith('--')]
    if verfahren != 'ngramm' and 'vektoren' not in opt:
        raise SystemExit('--vektoren fehlt (vektoren.py)')
    ordner = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'evaluation', 'kettenfix', 'setfit')
    lade = lambda p: [json.loads(z) for z in open(p, encoding='utf8') if z.strip()]
    daten = lade(opt.get('daten', os.path.join(ordner, 'daten.jsonl')))
    texte = {d['fall']: d['text'] for d in lade(texte_datei)}
    vektoren = None
    if 'vektoren' in opt:
        npz = np.load(opt['vektoren'])
        vektoren = dict(zip(npz['faelle'].tolist(), npz['E'].astype(np.float32)))
    aus = lies(verfahren, daten, texte, vektoren)
    with open(os.path.join(ordner, f'vorhersagen-{variante}.jsonl'), 'w', encoding='utf8') as f:
        f.writelines(json.dumps(z, ensure_ascii=False) + '\n' for z in aus.values())
    print(f'{len(aus)} Fälle gelesen → vorhersagen-{variante}.jsonl')


if __name__ == '__main__':
    main(sys.argv[1:])
