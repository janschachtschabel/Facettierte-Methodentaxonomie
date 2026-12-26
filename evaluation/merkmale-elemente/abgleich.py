"""Vergleicht die Lesungen der Methoden mit den Angaben, die der Katalog schon enthält.

Aufruf: python3 abgleich.py DATEI ...
Eine Abweichung kann ein Lesefehler, eine alte Angabe im Katalog oder ein Unterschied der Begriffe sein.
"""
import collections, json, sys
from auswerten import HIER, kern, lies

# Merkmal: (Facette, Katalogwert -> eigene Werte, mehrere mit Leerzeichen). None: gleiche Schreibweise.
ABBILDUNG = {
    'ansatz': ('method.approach', None),
    'handlung': ('performance.action', None),
    'aktivitaet': ('engagement.icap', None),
    'lernfunktion': ('method.function', None),
    'weltbezug': ('world.reference', None),
    'fachbereich': ('subject.area', None),
    'repraesentation': ('representation.form', None),
    'anleitung': ('guidance.level', None),
    'raumbedarf': ('requirements.space', None),
    'wissensart': ('task.knowledge_type', {'fakten': 'fakten', 'konzepte': 'konzept', 'prozeduren': 'verfahren', 'metakognitiv': 'strategie', 'einstellungen': 'haltung'}),
    'anforderungsbereich': ('task.demand_level', {'afb1': 'eins', 'afb2': 'zwei', 'afb3': 'drei'}),
    'verteilung': ('sequencing.spacing', {'massiert': 'am-stueck', 'verteilt': 'verteilt'}),
    'aufgabenmischung': ('sequencing.blocking', {'geblockt': 'gleichartig', 'verschachtelt': 'gemischt'}),
    'reihenfolge': ('sequencing.order', {'instruktion-vor-problem': 'erklaerung-zuerst', 'problem-vor-instruktion': 'aufgabe-zuerst'}),
    'loesungsweg': ('task.solution_path', {'path.prescribed': 'vorgegeben', 'path.selectable': 'waehlbar', 'path.develop': 'selbst-entwickeln'}),
    'problemstruktur': ('task.structure', {'wohlstrukturiert': 'eine-loesung', 'schlecht-strukturiert': 'mehrere-loesungen offen keine-loesung'}),
    'rolle': ('teacher.role', {'instrukteur': 'anleiten', 'moderator': 'moderieren', 'coach': 'begleiten'}),
    'rueckmeldung': ('feedback.source', {'fb-lehrkraft': 'lehrkraft', 'peer': 'peer', 'selbstkontrolle': 'selbst', 'system': 'programm'}),
    'rueckmeldezeit': ('feedback.timing', {'unmittelbar': 'sofort', 'verzoegert': 'spaeter'}),
    'rueckmeldebezug': ('feedback.level', {'aufgabenebene': 'aufgabe', 'prozessebene': 'vorgehen', 'selbstregulationsebene': 'selbststeuerung'}),
    'bezugsnorm': ('assessment.norm', {'bn-individuell': 'eigener-fortschritt', 'bn-kriterial': 'kriterien'}),
    'nachweisart': ('evidence.method', {'evidence.response': 'antwort', 'evidence.self_report': 'selbstauskunft', 'evidence.work_sample': 'arbeitsprobe'}),
    'technik': ('requirements.technology', {'t-keine': 'keine', 't-einzeln': 'je-person', 't-geteilt': 'je-gruppe projektion'}),
}


def vergleiche(katalog, lesung, werte):
    """Zählt je Element: Katalogwert ist Kern, nur möglich, widersprochen oder die Lesung legt sich nicht fest."""
    aus = {'kern': 0, 'moeglich': 0, 'widerspruch': [], 'leer': 0}
    for e, vorhanden in katalog.items():
        if e not in lesung:
            continue
        soll = {z for w in vorhanden for z in (werte[w].split() if werte and w in werte else [] if werte else [w])}
        if not soll:
            continue
        genannt = {w.lstrip('+') for w in lesung[e] if w[0] != '-'}
        if kern(lesung[e]) & soll:
            aus['kern'] += 1
        elif genannt & soll:
            aus['moeglich'] += 1
        elif not genannt:
            aus['leer'] += 1
        else:
            aus['widerspruch'].append(e)
    return aus


def katalogwerte():
    """Je Facette und Methode die Werte, die der Katalog heute nennt."""
    katalog = collections.defaultdict(dict)
    for pfad in (HIER.parents[1] / 'data/fmt4/methoden').glob('*.json'):
        m = json.loads(pfad.read_text())
        for a in m['aussagen']:
            w = a['wert'] if isinstance(a['wert'], list) else [a['wert']]
            katalog[a['facette']].setdefault(f"methode:{m['kennung']}", set()).update(x for x in w if isinstance(x, str))
    return katalog


def main(dateien):
    lesung = lies(dateien)
    katalog = katalogwerte()
    print('| Merkmal | Methoden | ist Kern | ist möglich | keine Festlegung | widerspricht | Beispiele |\n|---|---:|---:|---:|---:|---:|---|')
    for k, (facette, werte) in ABBILDUNG.items():
        e = vergleiche(katalog[facette], {x: m[k] for x, m in lesung.items() if k in m}, werte)
        n = e['kern'] + e['moeglich'] + e['leer'] + len(e['widerspruch'])
        if n:
            print(f"| {k} | {n} | {100 * e['kern'] / n:.0f} % | {100 * e['moeglich'] / n:.0f} % | {100 * e['leer'] / n:.0f} % | "
                  f"{100 * len(e['widerspruch']) / n:.0f} % | {', '.join(x.split(':')[1] for x in e['widerspruch'][:4])} |")


if __name__ == '__main__':
    main(sys.argv[1:])
