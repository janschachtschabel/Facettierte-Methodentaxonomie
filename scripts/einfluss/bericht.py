"""Schreibt aus den Ergebnissen die Tabellen (Markdown) und die Abbildung des Berichts.

  python scripts/einfluss/bericht.py <zusammenhang.json> <eingriff.json> <abbildung.svg> <weitere-merkmale.json> > tabellen.md

Braucht matplotlib nur für die Abbildung.
"""
import json
import sys

# Cohens Kappa zweier Lesungen: Haiku gegen Fable (200 Fälle), Zielart und Lernhandlung gegen das Parameter-Gold (755/702 Fälle),
# Rahmen Haiku gegen Parameter-Gold (Profil nur 44 Fälle).
KAPPA = {'zielart': 0.71, 'handlung': 0.60, 'ausgangspunkt': 0.77, 'arbeitsgegenstand': 0.72, 'hauptarbeitsform': 0.72, 'stundenprodukt': 0.60,
         'stundenfunktion': 0.72, 'sozialform': 0.59, 'vorlauf': 1.0, 'bildungsstufe': 1.0, 'fachbereich': 0.97, 'planungsprofil': 1.0}
NAMEN = {'zielart': 'Zielart', 'handlung': 'Lernhandlung', 'ausgangspunkt': 'Ausgangspunkt', 'arbeitsgegenstand': 'Arbeitsgegenstand',
         'hauptarbeitsform': 'Hauptarbeitsform', 'stundenprodukt': 'Stundenprodukt', 'stundenfunktion': 'Stundenfunktion', 'sozialform': 'Sozialform',
         'vorlauf': 'Vorlauf', 'bildungsstufe': 'Bildungsstufe', 'fachbereich': 'Fachbereich', 'planungsprofil': 'Planungsprofil',
         'lernzielniveau': 'Lernzielniveau', 'weltbezug': 'Weltbezug', 'repraesentation': 'Repräsentation', 'vorwissen': 'Vorwissen',
         'ansatz': 'Ansatz', 'anleitung': 'Anleitungsgrad'}
SAETZE = {'synth': 'synthetisch', 'wlo-praxis': 'WLO-Praxis', 'wlo-gold': 'WLO-Gold'}


def zahl(x, stellen=1):
    return f'{100 * x:.{stellen}f}'.replace('.', ',').replace('-', '−')


def spanne(b, i=None):
    w, t, h = [b[k] if i is None else b[k][i] for k in ('wert', 'tief', 'hoch')]
    return f'{zahl(w)} ({zahl(t)} bis {zahl(h)})'


def tabelle(kopf, zeilen):
    print('| ' + ' | '.join(kopf) + ' |\n|---' + '|---:' * (len(kopf) - 1) + '|')
    for z in zeilen:
        print('| ' + ' | '.join(z) + ' |')
    print()


def zusammenhang(z):
    P = z['parameter']
    for ziel, titel in (('kette', 'Kettenwahl'), ('methoden', 'Methodenwahl')):
        saetze = [s for s in SAETZE if f'{s}|{ziel}' in z['saetze']]
        a = {s: z['saetze'][f'{s}|{ziel}'] for s in saetze}
        print(f'### {titel}: Anteil je Parameter (Shapley, Prozentpunkte erklärter Streuung)\n')
        folge = sorted(range(len(P)), key=lambda i: -a['synth']['anteil']['shapley']['wert'][i])
        zeilen = [[NAMEN[P[i]], *[spanne(a[s]['anteil']['shapley'], i) for s in saetze], f'{KAPPA[P[i]]:.2f}'.replace('.', ',')] for i in folge]
        zeilen.append(['**zusammen**', *[spanne(a[s]['anteil']['gesamt']) for s in saetze], ''])
        tabelle(['Parameter', *[f"{SAETZE[s]} ({a[s]['faelle']})" for s in saetze], 'Kappa'], zeilen)
        for mass, name in (('allein', 'Allein'), ('zuletzt', 'Zuletzt hinzu (Verlust beim Weglassen)')):
            print(f'{name}:\n')
            tabelle(['Parameter', *[SAETZE[s] for s in saetze]], [[NAMEN[P[i]], *[spanne(a[s]['anteil'][mass], i) for s in saetze]] for i in folge])
        print('Gruppen (Shapley; allein; zuletzt hinzu):\n')
        tabelle(['Gruppe', *[SAETZE[s] for s in saetze]],
                [[g, *['; '.join(zahl(a[s]['anteil'][m]['wert'][k]) for m in ('gruppe_shapley', 'gruppe_allein', 'gruppe_zuletzt')) for s in saetze]]
                 for k, g in enumerate(z['gruppen'])])
        if ziel == 'kette':
            print('Trefferquote passende Kette (logistische Regression, Prozent):\n')
            tabelle(['Merkmale', *[SAETZE[s] for s in saetze]], [[art, *[zahl(a[s]['trefferquote'][art]) for s in saetze]] for art in a['synth']['trefferquote']])
        else:
            print('Methoden: Parameter und Kette (Prozent erklärter Streuung):\n')
            tabelle(['Bekannt', *[SAETZE[s] for s in saetze]], [[n, *[spanne(a[s]['ueber_kette'][k]) for s in saetze]] for k, n in
                    (('kette', 'nur Kette'), ('parameter', 'nur Parameter'), ('beide', 'beide'))])
            print('Zusatz je Parameter, wenn die Kette schon bekannt ist:\n')
            tabelle(['Parameter', *[SAETZE[s] for s in saetze]], [[NAMEN[P[i]], *[spanne(a[s]['ueber_kette']['zusatz_je_parameter'], i) for s in saetze]] for i in folge])
    b = z['saetze']
    print('### Gemeinsamer Blick (768 Gold-Fälle, Merkmale von Haiku)\n')
    tabelle(['Kette von', 'erklärt'], [['Haiku', spanne(b['blick-haiku|kette']['anteil']['gesamt'])], ['Fable', spanne(b['blick-fable|kette']['anteil']['gesamt'])],
                                       ['Differenz', spanne(z['gemeinsamer_blick']['gesamt'])]])


def eingriff(e):
    for text in ('mit', 'ohne'):
        t = e[f'{text}_text']
        print(f"### Eingriff in der App, {text} Text ({t['faelle']} Pläne, passende Kette {zahl(t['passende_kette'])} %)\n")
        f = t['felder']
        folge = sorted(f, key=lambda k: -f[k].get('tausch', f[k]['weg'])['andere_methoden']['wert'])
        for art, titel in (('tausch', 'Fremder Wert'), ('weg', 'Feld weggelassen')):
            print(f'{titel} (Prozent der Fälle bzw. Schritte):\n')
            tabelle(['Feld', 'Fälle', 'andere Kette', 'andere Methoden', 'davon bei fester Kette', 'passende Kette (Punkte)'],
                    [[k, str(f[k]['faelle']), *[spanne(f[k][art][m]) for m in ('andere_kette', 'andere_methoden', 'andere_methoden_feste_kette', 'passende_kette_differenz')]]
                     for k in folge if art in f[k]])
        g = t['methoden_gold']
        print(f"Methoden-Gold ({g['szenarien']} Szenarien, feste Gold-Kette, Ausgang {zahl(g['ausgang'])} % akzeptabel), Änderung in Punkten:\n")
        tabelle(['Feld', 'Szenarien', 'weggelassen', 'fremder Wert'], [[k, str(v['szenarien']), *[spanne(v[a]) if a in v else '–' for a in ('weg', 'tausch')]] for k, v in
                                                                       sorted(g['felder'].items(), key=lambda x: x[1].get('tausch', x[1]['weg'])['wert'])])


def weitere(d):
    S, spalten = d['saetze'], {'synth|kette': 'Kette, synthetisch', 'synth|methoden': 'Methoden, synthetisch', 'wlo-gold|kette': 'Kette, WLO-Gold'}
    alle, neu = S['synth|kette']['parameter'], d['neu']

    def zelle(name, mass, p, ab=0):
        pp = S[name]['parameter']
        return spanne(S[name]['anteil'][mass], pp.index(p) - ab) if p in pp else '–'

    print('### Sechs weitere Merkmale\n\nShapley über alle 18 Parameter (WLO-Gold: 17):\n')
    folge = sorted(alle, key=lambda p: -S['synth|kette']['anteil']['shapley']['wert'][alle.index(p)])
    tabelle(['Parameter', *spalten.values()], [[NAMEN[p] + (' (neu)' if p in neu else ''), *[zelle(n, 'shapley', p) for n in spalten]] for p in folge])
    print('Neue Merkmale allein und als Zusatz zu den zwölf bekannten:\n')
    tabelle(['Merkmal', *[f'{t}: {a}' for t in spalten.values() for a in ('allein', 'Zusatz')]],
            [[NAMEN[p], *[zelle(n, m, p, ab) for n in spalten for m, ab in (('allein', 0), ('zusatz_einzeln', len(alle) - len(neu)))]] for p in neu])
    print('Zusammen (Prozent erklärter Streuung):\n')
    tabelle(['Bekannt', *spalten.values()], [[t, *[spanne(S[n]['anteil'][m]) if m in S[n]['anteil'] else '–' for n in spalten]] for m, t in (
        ('zwoelf', 'zwölf Parameter'), ('nur_neu', 'nur die neuen'), ('gesamt', 'alle'), ('zusatz_neu', 'Zusatz der neuen'),
        ('kette_zwoelf', 'zwölf und Kette'), ('kette_alle', 'alle und Kette'), ('kette_zusatz_neu', 'Zusatz der neuen, Kette bekannt'))])
    f = max(x for n in S for x in S[n]['fehler_reihenfolgen'])
    print(f'Größter Standardfehler durch die Ziehung der Reihenfolgen: {zahl(f, 2)} Punkte.')


def abbildung(z, pfad):
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 9, 'svg.fonttype': 'path', 'svg.hashsalt': 'fmt'})
    P, farben = z['parameter'], {'synth': '#257de0', 'wlo-praxis': '#f47230', 'wlo-gold': '#00b894'}
    marken = {'synth': 'o', 'wlo-praxis': 's', 'wlo-gold': 'D'}
    fig, achsen = plt.subplots(1, 2, figsize=(9.5, 5.4), sharey=True)
    folge = sorted(range(len(P)), key=lambda i: z['saetze']['synth|kette']['anteil']['shapley']['wert'][i])
    for ax, (ziel, titel) in zip(achsen, (('kette', 'Kettenwahl'), ('methoden', 'Methodenwahl'))):
        saetze = [s for s in SAETZE if f'{s}|{ziel}' in z['saetze']]
        for j, s in enumerate(saetze):
            b = z['saetze'][f'{s}|{ziel}']['anteil']['shapley']
            y = [n + 0.24 * (len(saetze) / 2 - 0.5 - j) for n in range(len(P))]
            w = [100 * b['wert'][i] for i in folge]
            # Der Bereich kann den Punktwert knapp ausschließen (Bootstrap); Balken dann ohne negative Länge.
            ax.errorbar(w, y, xerr=[[max(0, v - 100 * b['tief'][i]) for v, i in zip(w, folge)], [max(0, 100 * b['hoch'][i] - v) for v, i in zip(w, folge)]],
                        fmt=marken[s], ms=5.5, lw=1.4, color=farben[s], mec='white', mew=0.8, label=SAETZE[s])
        ax.axvline(0, color='#999999', lw=0.8)
        ax.set_title(titel, loc='left', fontsize=10, color='#191919')
        ax.set_xlabel('Prozentpunkte erklärter Streuung', color='#666666')
        ax.xaxis.set_major_formatter(lambda x, _: f'{x:g}'.replace('.', ',').replace('-', '−'))
        ax.set_yticks(range(len(P)), [NAMEN[P[i]] for i in folge])
        ax.grid(axis='x', color='#e8e8e8', lw=0.7)
        ax.set_axisbelow(True)
        ax.tick_params(length=0, colors='#444444')
        for r in ax.spines.values():
            r.set_visible(False)
    achsen[0].legend(loc='lower right', frameon=False)
    fig.tight_layout()
    fig.savefig(pfad, metadata={'Date': None} if pfad.endswith('.svg') else None, dpi=200)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf8')
    z, e = [json.load(open(p, encoding='utf8')) for p in sys.argv[1:3]]
    zusammenhang(z)
    eingriff(e)
    abbildung(z, sys.argv[3])
    weitere(json.load(open(sys.argv[4], encoding='utf8')))
