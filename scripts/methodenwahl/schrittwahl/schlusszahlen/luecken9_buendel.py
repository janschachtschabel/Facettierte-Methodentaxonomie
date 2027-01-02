"""Auftrag 9: wirkliche Lücken (Ursache v aus 7.2) nach Handlung bündeln und mit dem Katalog vergleichen; dazu aus Ursache (i) die 30
häufigsten passenden, aber nicht zugeordneten Katalogmethoden. Bündeln und Vergleichen: claude-opus-5-5 (Aufwand medium), je ein Aufruf.
Abläufe hochgerechnet wie zaehlen72.py (Gewicht je Zelle), WLO ungewichtet.
  python auftrag9.py <aufgaben-ordner> <daten> <bausteine-ordner> <ausordner> [--nur-zaehlen]"""
import collections, json, os, re, shutil, subprocess, sys, tempfile
import numpy as np
AO, DD, BS, O = sys.argv[1:5]; NUR = '--nur-zaehlen' in sys.argv
MODELL = 'claude-opus-5-5'
src = open(os.path.join(AO, 'zaehlen72.py'), encoding='utf8').read().split("fs = [f for f in A if f in E]")[0]
src = src.replace("D, EIN, AUS72, BS, NEU, OUT = sys.argv[1:]", "D, EIN, AUS72, NEU, OUT = DD, os.path.join(AO, 'ein72.jsonl'), os.path.join(AO, 'aus72.jsonl'), os.path.join(AO, 'neu29-liste.txt'), None")
exec(src)
fs = [f for f in A if f in E]
ist_ab = lambda f: E[f]['quelle'] == 'ablauf' and E[f]['art'] == 'luecke'
NZ = collections.Counter(E[f]['zelle'] for f in fs if ist_ab(f))
gew = lambda f: ZN[E[f]['zelle']] / NZ[E[f]['zelle']] if ist_ab(f) else 0.0
lab = lambda f: ' '.join(str(A[f].get('handlung') or '').lower().split())
V = [f for f in fs if ursache(E[f], A[f]) == 'v_wirkliche_luecke' and (ist_ab(f) or E[f]['quelle'] == 'wlo')]
L = sorted({lab(f) for f in V}); LID = {l: i for i, l in enumerate(L)}
def rufe(anweisung, text, aufwand='medium'):
    leer = tempfile.mkdtemp(); p = os.path.join(leer, 'anweisung.md'); open(p, 'w', encoding='utf8').write(anweisung)
    r = subprocess.run([shutil.which('claude'), '-p', '--model', MODELL, '--effort', aufwand, '--safe-mode', '--strict-mcp-config', '--tools', '',
                        '--no-session-persistence', '--output-format', 'json', '--system-prompt-file', p], input=text, capture_output=True, text=True, encoding='utf8', cwd=leer, timeout=3000)
    d = json.loads(r.stdout); t = d['result']; i = t.find('{'); return json.loads(t[i:t.rfind('}') + 1]), d.get('usage')
os.makedirs(O, exist_ok=True)
pB = os.path.join(O, 'buendel.json')
if not NUR and not os.path.exists(pB):
    info = collections.defaultdict(lambda: [0, collections.Counter(), collections.Counter()])
    for f in V:
        x = info[lab(f)]; x[0] += 1; x[1][E[f]['zelle'].split('|')[0] if ist_ab(f) else 'wlo'] += 1; x[2][E[f]['zelle'].split('|')[2] if ist_ab(f) else 'wlo'] += 1
    zeilen = [f"{LID[l]} | {l} | {info[l][0]} | {','.join(k for k, _ in info[l][1].most_common(2))} | {','.join(k for k, _ in info[l][2].most_common(2))}" for l in L]
    anw = ('Du bekommst Handlungsbezeichnungen aus Unterrichtsphasen, für die der Methodenkatalog keine passende Methode hat. Je Zeile: Nummer | Handlung | '
           'Anzahl | häufigste Stufen | häufigste Aufgaben im Ablauf. Bündle sie nach gleicher Handlung (was Lernende oder Lehrkraft tun) zu höchstens 60 Bündeln. '
           'Jede Nummer gehört zu genau einem Bündel. Gib je Bündel eine neutrale Bezeichnung mit zwei bis sechs Wörtern (ohne Fach, ohne Thema) und ob es '
           'organisatorisch ist (keine Lernaktivität, etwa Ablauf ansagen, Material verteilen, Übergang) oder eine Lernhandlung trägt. '
           'Antworte nur mit JSON: {"buendel": [{"name": "…", "organisatorisch": false, "nummern": [0, 5, …]}]}')
    b, u = rufe(anw, '\n'.join(zeilen)); json.dump({'modell': MODELL, 'verbrauch': u, **b}, open(pB, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
B = json.load(open(pB, encoding='utf8'))
ZU = {}
for i, bb in enumerate(B['buendel']):
    for n in bb['nummern']: ZU.setdefault(int(n), i)
fehlend = [l for l in L if LID[l] not in ZU]
# Kennzahlen je Bündel
je = collections.defaultdict(list)
for f in V: je[ZU.get(LID[lab(f)], -1)].append(f)
def kennzahlen(fl):
    ab = [f for f in fl if ist_ab(f)]; mi = [E[f]['minuten'] for f in ab if E[f].get('minuten') is not None]
    st = collections.Counter(); fa = collections.Counter(); au = collections.Counter()
    for f in ab: s, fb, a = E[f]['zelle'].split('|'); g = gew(f); st[s] += g; fa[fb] += g; au[a] += g
    return {'phasen_ablaeufe_stichprobe': len(ab), 'phasen_ablaeufe_hochgerechnet': round(sum(gew(f) for f in ab)), 'wlo_phasen': sum(E[f]['quelle'] == 'wlo' for f in fl),
            'je_stufe': {k: round(v) for k, v in st.most_common()}, 'je_fachbereich': {k: round(v) for k, v in fa.most_common()}, 'aufgabe': {k: round(v) for k, v in au.most_common()},
            'minuten': {'median': float(np.median(mi)), 'p25': float(np.percentile(mi, 25)), 'p75': float(np.percentile(mi, 75))} if mi else None}
out_b = []
for i, bb in enumerate(B['buendel']):
    out_b.append({'bezeichnung': bb['name'], 'organisatorisch': bb['organisatorisch'], **kennzahlen(je.get(i, []))})
out_b.sort(key=lambda x: -x['phasen_ablaeufe_hochgerechnet'])
# Vergleich mit dem Katalog
pK = os.path.join(O, 'vergleich.json')
if not NUR and not os.path.exists(pK):
    kat = open(os.path.join(AO, 'anweisung72.md'), encoding='utf8').read().split('METHODEN (Kennung: Name (Mindest–Höchstdauer) – kurz)')[1]
    beisp = {i: [l for l, _ in collections.Counter(lab(f) for f in je.get(i, [])).most_common(6)] for i in range(len(B['buendel']))}
    txt = '\n'.join(f"{i} | {bb['name']} | Beispiele: {'; '.join(beisp[i])} | Minuten: {(kennzahlen(je.get(i, []))['minuten'] or {}).get('median')}" for i, bb in enumerate(B['buendel']))
    anw = ('Du bekommst Bündel von Unterrichtshandlungen, für die keine Katalogmethode passte (Nummer | Bezeichnung | Beispiele | übliche Minuten), und den '
           'Methodenkatalog. Nenne je Bündel die zwei ähnlichsten Katalogmethoden (Kennung) und in einem Satz, warum sie nicht passen. Gib an, ob eine dieser Methoden '
           'das Bündel mit kleiner Ergänzung abdecken würde (weiterer Name, Synonym, kürzere Mindestdauer) und welche Ergänzung. Antworte nur mit JSON: '
           '{"vergleich": [{"nummer": 0, "aehnlich": ["kennung1", "kennung2"], "warum_nicht": "…", "kleine_ergaenzung": false, "ergaenzung": null}]}\n\nKATALOG\n' + kat)
    k, u = rufe(anw, txt); json.dump({'modell': MODELL, 'verbrauch': u, **k}, open(pK, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
if os.path.exists(pK):
    K = {int(x['nummer']): x for x in json.load(open(pK, encoding='utf8'))['vergleich']}
    for i, bb in enumerate(B['buendel']):
        x = next(o for o in out_b if o['bezeichnung'] == bb['name'])
        k = K.get(i, {}); x.update({'aehnlichste_methoden': k.get('aehnlich'), 'warum_nicht': k.get('warum_nicht'), 'kleine_ergaenzung': k.get('kleine_ergaenzung'), 'ergaenzung': k.get('ergaenzung')})
for x in out_b:
    x['fuer_vorschlagsliste'] = x['phasen_ablaeufe_hochgerechnet'] >= 100 and x['wlo_phasen'] > 0 and not x.get('kleine_ergaenzung')
# Ursache (i): die 30 häufigsten passenden Methoden
I = [f for f in fs if ursache(E[f], A[f]) == 'i_nur_nicht_zugeordnet' and ist_ab(f)]
c = collections.Counter(); ce = collections.Counter()
for f in I: m = A[f]['methode']; c[m] += gew(f); ce[m] += gew(f) * (A[f]['passung'] == 'entspricht')
top_i = [{'methode': m, 'phasen_hochgerechnet': round(n), 'anteil_entspricht': round(100 * ce[m] / n, 1)} for m, n in c.most_common(30)]
out = {'zweck': __doc__.split('\n')[0], 'modell_buendeln_vergleich': MODELL, 'phasen_v': len(V), 'davon_wlo': sum(E[f]['quelle'] == 'wlo' for f in V),
       'handlungen_verschieden': len(L), 'ohne_buendel': len(fehlend), 'regel_vorschlagsliste': 'hochgerechnet ≥ 100 Phasen in den Abläufen, in WLO-Phasen vorhanden, nicht durch kleine Ergänzung gedeckt',
       'buendel': out_b, 'kleine_ergaenzung': [x['bezeichnung'] for x in out_b if x.get('kleine_ergaenzung')], 'vorschlagsliste': [x['bezeichnung'] for x in out_b if x['fuer_vorschlagsliste']],
       'ursache_i_top30': top_i}
json.dump(out, open(os.path.join(O, 'auftrag9.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps({k: out[k] for k in ('phasen_v', 'davon_wlo', 'handlungen_verschieden', 'ohne_buendel', 'vorschlagsliste', 'kleine_ergaenzung')}, ensure_ascii=False))
