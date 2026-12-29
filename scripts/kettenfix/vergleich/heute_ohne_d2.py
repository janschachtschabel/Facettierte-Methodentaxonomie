"""Heutige Ansatztabelle (Bauart von PR 180) ohne D2 gelernt: Grundtabelle ohne D2 + Aufsatz und Elementteil nur an den Lernfällen."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import aufsatz as A
from ansatz_messen import ansatzfaelle
from merkmale_messen import FELDER, lies
from neue_merkmale_kette import ergaenze, zusammen
from parameter_messen import lade
ordner, sechs, sieben, ansatzordner, basis, ziel, erlaubt, sonnet, haiku = sys.argv[1:10]
neu = [m['id'] for d in erlaubt.split(',') for m in json.load(open(d, encoding='utf8'))]
S, H, D2 = zusammen(sonnet), zusammen(haiku), lies(ordner, 'D2.jsonl')
alt = lade(ordner, sechs, sieben)
alle = [*FELDER, 'ansatz', *[m for m in neu if m != 'ansatz']]
tab = A.Tabelle(json.load(open(os.path.join(basis, 'ansatzwerte.json'), encoding='utf8')), 'ansatz')
faelle = ergaenze(ansatzfaelle(alt, lies(ansatzordner, 'A.jsonl')), S, neu)
lern = [d for d in faelle if d['fall'] not in D2]
auch_haiku = ergaenze([d for d in lern if d['fall'] in H], H, neu)
profile, el = A.profile_laden('ansatz')
a = A.lernen(tab, lern, auch_haiku, alle, profile, el)
os.makedirs(ziel, exist_ok=True)
A.tabelle_schreiben(tab, a, os.path.join(ziel, 'ansatzwerte.json'))
gew = {m: [round(float(a['w'][2 * j]), 3), round(float(a['w'][2 * j + 1]), 3)] for j, m in enumerate(el) if abs(a['w'][2 * j]) >= 1e-3 or abs(a['w'][2 * j + 1]) >= 1e-3}
json.dump(gew, open(os.path.join(ziel, 'elementgewichte-ansatz.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(a['lernfaelle'], 'Lernfälle', len(a['namen']), 'neue Spalten', 'Strafe', a['strafe'], len(gew), 'Elementgewichte')
