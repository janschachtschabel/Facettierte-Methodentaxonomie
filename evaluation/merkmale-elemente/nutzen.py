"""Finden die annotierten Merkmale der Elemente die tatsächlich verwendeten Elemente?

Aufruf: python3 nutzen.py EINGANG LESUNGEN AUSGABE.json
        python3 nutzen.py lesen EINGANG LESUNGEN AUSGABE.json AUSWAHL.txt
EINGANG: wlo-stellen.jsonl (nicht im Repo). LESUNGEN: Ordner mit N, P1, P2, P3, M, K, A, merkmale-uebrige und merkmalskandidaten (.jsonl).

Je Stunde und Element zählt ein Merkmal als passend (Kern 1, möglich 0,5) oder widersprechend. Jedes Merkmal hat für alle Elemente
dieselben zwei Gewichte. Damit prüft die Messung die Annotation selbst: Ein Element kann nicht auswendig gelernt werden, nur seine
Häufigkeit geht ein. Fünf Falten nach Anbieter, Bereiche aus gezogenen Anbietern.
"""
import collections, json, sys
from pathlib import Path
import numpy as np
from auswerten import HIER, kern, zeilen

sys.path.insert(0, str(HIER.parents[1] / 'scripts/methodenwahl'))
NEUN = 'ausgangspunkt arbeitsgegenstand hauptarbeitsform stundenprodukt stundenfunktion sozialform vorlauf zielart handlung'.split()
ZWOELF = 'kompetenzbereich facharbeitsweise wissensart verfahren ansatz lernprozess strittigkeit praxis diskurs material problemstruktur aktivitaet'.split()
NAME = {'interaktion': 'wer-mit-wem', 'affektives-ziel': 'begleitziel', 'differenzierung': 'differenzierungsart'}
WERT = {'selbststaendigkeit': {'mittel': 'geuebt', 'hoch': 'geuebt'}, 'gruppenbildung': {'leistung-tempo': 'nach-stand', 'interesse': 'nach-interesse'},
        'differenzierungsart': {'individuell': 'lernweg', 'keine': 'nichts'}}
STELLEN = {'methode': 5, 'grossmethode': 3, 'ansatz': 3, 'kette': 1}


def passung(stunde, element):
    """(Übereinstimmung, Widerspruch) eines Merkmals. Ohne Angabe auf einer Seite zählt nichts."""
    if not stunde or not element:
        return 0, 0
    k, moeglich, gegen = kern(element), {w[1:] for w in element if w[0] == '+'}, {w[1:] for w in element if w[0] == '-'}
    s = set(stunde)
    if s & k:
        return 1, 0
    if s & moeglich:
        return .5, 0
    return 0, int(bool(k) or bool(s & gegen))


def logsoftmax(s):
    s = s - s.max(1, keepdims=True)
    return s - np.log(np.exp(s).sum(1, keepdims=True))


def lerne(X, Y, grund, strafe, runden=12, mit_krumm=False):
    """Bedingtes Logit mit gemeinsamen Gewichten, Newton-Schritte. Y: Fall × Element, 1 für verwendet."""
    P, w = Y / Y.sum(1, keepdims=True), np.zeros(X.shape[2])
    ziel = np.einsum('fe,fem->m', P, X)
    for _ in range(runden):
        q = np.exp(logsoftmax(X @ w + grund))
        mitte = np.einsum('fe,fem->fm', q, X)
        A = (X * np.sqrt(q)[:, :, None]).reshape(-1, X.shape[2])
        H = A.T @ A - mitte.T @ mitte + strafe * np.eye(len(w))
        schritt = np.linalg.solve(H, ziel - mitte.sum(0) - strafe * w)
        w = w + schritt
        if abs(schritt).max() < 1e-3:
            break
    return (w, H) if mit_krumm else w


def ohne(w, Hinv, weg):
    """Gewichte, wenn die Spalten `weg` fehlen: die übrigen übernehmen, was sie können (quadratische Näherung statt neu lernen)."""
    neu = w - Hinv[:, weg] @ np.linalg.solve(Hinv[np.ix_(weg, weg)], w[weg])
    neu[weg] = 0
    return neu


def rang_treffer(S, Y, n):
    """Anteil der verwendeten Elemente unter den ersten n. Gleichstände zählen gegen den Vorschlag."""
    aus = []
    for s, y in zip(S, Y):
        aus.append(np.mean([(s >= s[j]).sum() <= n for j in np.flatnonzero(y)]))
    return np.array(aus)


SONNET = ('N', 'P1', 'P2', 'P3', 'M', 'merkmale-uebrige', 'merkmalskandidaten')
HAIKU = ('D2', 'HP1', 'HP2', 'HP3', 'HS6', 'HS7', 'HM')


def stunden(ordner, dateien=SONNET):
    m = collections.defaultdict(dict)
    dabei = {z['fall'] for z in zeilen(ordner / 'N.jsonl')}
    for datei in dateien:
        for z in zeilen(ordner / f'{datei}.jsonl'):
            if z['fall'] in dabei:
                for k, x in z['m'].items():
                    k = NAME.get(k, k)
                    w = x[0] if x else None
                    w = [WERT.get(k, {}).get(y, y) for y in (w if isinstance(w, list) else [w]) if y and y != 'keine-angabe']
                    if w:
                        m[z['fall']][k] = w
    return m


def bereich(D, gruppen):
    _, inv = np.unique(gruppen, return_inverse=True)
    n = np.bincount(inv).astype(float)
    S = np.bincount(inv, D)
    zug = np.random.default_rng(42).integers(0, len(n), (2000, len(n)))
    lo, hi = np.percentile(S[zug].sum(1) / n[zug].sum(1), [2.5, 97.5])
    return [round(100 * float(x), 1) for x in (D.mean(), lo, hi)]


def tafeln(faelle, elemente, merkmale):
    """X: Fall × Element × (passt, widerspricht) je Merkmal. Y: verwendet."""
    ids = list(elemente)
    ix = {e: i for i, e in enumerate(ids)}
    Y = np.zeros((len(faelle), len(ids)))
    X = np.zeros((len(faelle), len(ids), 2 * len(merkmale)), np.float32)
    for i, (m, v, _) in enumerate(faelle):
        Y[i, [ix[e] for e in v]] = 1
    for j, k in enumerate(merkmale):
        speicher = {}
        for i, (m, _, _) in enumerate(faelle):
            t = tuple(m.get(k, ()))
            if t not in speicher:
                speicher[t] = np.array([passung(t, elemente[e].get(k, [])) for e in ids], np.float32)
            X[i, :, 2 * j:2 * j + 2] = speicher[t]
    return X, Y


def messen(faelle, elemente, merkmale, n, strafe=5., gelesen=None):
    """faelle: [(stunde, verwendete, gruppe)]. Liefert Treffer je Fall für jeden Merkmalssatz.

    gelesen: gleiche Fälle mit den Werten eines anderen Lesers. Gelernt wird dann an `faelle`, geprüft an `gelesen` (None: Fall fehlt dort)."""
    from trainiere import falten
    X, Y = tafeln(faelle, elemente, merkmale)
    Xg = X if gelesen is None else tafeln([(m or {}, v, g) for m, v, g in gelesen], elemente, merkmale)[0]
    ort = falten([{'gruppe': g} for _, _, g in faelle])
    spalten = {k: (2 * j, 2 * j + 1) for j, k in enumerate(merkmale)}


    def lauf(satz, je_fehlend=False):
        """Treffer je Fall. je_fehlend: dazu die Treffer, wenn jeweils ein Merkmal des Satzes fehlt."""
        sp = [s for k in satz for s in spalten[k]]
        aus, fehlt = np.zeros(len(faelle)), {k: np.zeros(len(faelle)) for k in satz}
        for f in range(5):
            t, p = ort != f, ort == f
            grund = np.log(Y[t].sum(0) + .5)
            w, H = lerne(X[t][:, :, sp].astype(float), Y[t], grund, strafe, mit_krumm=True) if sp else (np.zeros(0), None)
            Xp = Xg[p][:, :, sp]
            aus[p] = rang_treffer(Xp @ w + grund, Y[p], n)
            if je_fehlend:
                Hinv = np.linalg.inv(H)
                for j, k in enumerate(satz):
                    fehlt[k][p] = rang_treffer(Xp @ ohne(w, Hinv, [2 * j, 2 * j + 1]) + grund, Y[p], n)
        return (aus, fehlt) if je_fehlend else aus
    return lauf


def daten(eingang, ordner):
    """Merkmale je Stunde, Profile der Elemente, verwendete Elemente und Anbieter."""
    from trainiere import wlo
    m = stunden(ordner)
    profil = collections.defaultdict(dict)
    for b in ('E1', 'E2', 'E3', 'E4'):
        for z in zeilen(HIER / f'lesungen/voll-{b}-1.jsonl'):
            profil[z['fall']].update(z['m'])
    art = {z['id']: z['art'] for z in zeilen(HIER / 'elemente.jsonl')}
    W = [f for f in wlo(eingang) if f['fall'] in m]
    for f in W:
        m[f['fall']].update({k: [f['m'][k]] for k in ('bildungsstufe', 'fachbereich') if f['m'].get(k)})
    gruppe = {f['fall']: f['gruppe'] for f in W}
    kette = {z['fall']: {f"kette:{z['kette']}"} for z in zeilen(ordner / 'K.jsonl') if z['kette']}
    ansatz = {z['fall']: {f"ansatz:{z['m']['erster'][0]}"} for z in zeilen(ordner / 'A.jsonl') if z['m'].get('erster')}
    methode = {f['fall']: {f'methode:{k}' for k in f['methoden']} for f in W}
    merkmale = sorted({k for x in m.values() for k in x})
    aus = {}
    for a, gold in (('kette', kette), ('ansatz', ansatz), ('grossmethode', methode), ('methode', methode)):
        el = {e: p for e, p in profil.items() if art[e] == a}
        aus[a] = el, [(m[f], v & set(el), gruppe.get(f, f), f) for f, v in gold.items() if f in m and v & set(el)]
    return merkmale, aus


def hauptprogramm(eingang, ordner, ausgabe):
    merkmale, alles = daten(eingang, Path(ordner))
    aus = {}
    for a, (el, F) in alles.items():
        g = [x[2] for x in F]
        lauf = messen([x[:3] for x in F], el, merkmale, STELLEN[a])
        basis, (alle, fehlt) = lauf(NEUN), lauf(merkmale, je_fehlend=True)
        nichts, gesetzt = lauf([]), lauf(NEUN + ZWOELF)
        z = {'faelle': len(F), 'elemente': len(el), 'stelle': STELLEN[a], 'saetze': {
            n: {'treffer': bereich(d, g), 'gegen_neun': bereich(d - basis, g)}
            for n, d in (('haeufigste', nichts), ('neun', basis), ('neun und zwoelf', gesetzt), ('alle', alle))}, 'merkmale': {}}
        print(a, z, flush=True)
        for k in merkmale:
            e = {'allein': bereich(lauf([k]) - nichts, g), 'fehlt': bereich(alle - fehlt[k], g)}
            if k not in NEUN:
                e['dazu'] = bereich(lauf(NEUN + [k]) - basis, g)
            z['merkmale'][k] = e
        aus[a] = z
        Path(ausgabe).write_text(json.dumps(aus, ensure_ascii=False, indent=1) + '\n')


def lesevergleich(eingang, ordner, ausgabe, auswahl):
    """Treffer, wenn Haiku die Merkmale der Prüffälle liest. auswahl: Datei mit einem Merkmal je Zeile."""
    merkmale, alles = daten(eingang, Path(ordner))
    haiku = stunden(Path(ordner), HAIKU)
    gewaehlt = [k for k in Path(auswahl).read_text().split() if k in merkmale]
    saetze = {'neun': NEUN, 'neun und zwoelf': NEUN + ZWOELF, 'auswahl': gewaehlt, 'alle': merkmale}
    aus = {'merkmale der auswahl': len(gewaehlt)}
    for a, (el, F) in alles.items():
        da = np.array([f in haiku for *_, f in F])
        g = np.array([x[2] for x in F])
        rahmen = lambda m: {k: m[k] for k in ('bildungsstufe', 'fachbereich') if k in m}  # kommen aus dem Eintrag, nicht aus der Lesung
        G = [({**haiku[f], **rahmen(m)} if f in haiku else None, v, gr) for m, v, gr, f in F]
        aus[a] = {'faelle': len(F), 'faelle_haiku': int(da.sum())}
        for titel, lauf, teil in (('bekannt', messen([x[:3] for x in F], el, merkmale, STELLEN[a]), slice(None)),
                                  ('gelesen von Haiku', messen([x[:3] for x in F], el, merkmale, STELLEN[a], gelesen=G), da)):
            d = {n: lauf(x) for n, x in saetze.items()}
            aus[a][titel] = {n: {'treffer': bereich(x[teil], g[teil]), 'gegen_neun': bereich((x - d['neun'])[teil], g[teil])} for n, x in d.items()}
            aus[a][titel]['alle gegen auswahl'] = bereich((d['alle'] - d['auswahl'])[teil], g[teil])
        print(a, json.dumps(aus[a], ensure_ascii=False), flush=True)
    Path(ausgabe).write_text(json.dumps(aus, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    lesevergleich(*sys.argv[2:]) if sys.argv[1] == 'lesen' else hauptprogramm(*sys.argv[1:])
