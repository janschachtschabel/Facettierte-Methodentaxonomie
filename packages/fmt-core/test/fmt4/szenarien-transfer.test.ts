import { describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../../src/load-data.js';
import { ladeMusterRegister, loadFmt4Data } from '../../src/fmt4/laden.js';
import { pruefeKonsistenz } from '../../src/fmt4/konsistenz.js';
import { musterAnsicht } from '../../src/fmt4/muster.js';

const dir = fileURLToPath(new URL('../../../../data/', import.meta.url));
const d = loadFmtData(dir);
const f = loadFmt4Data(dir);
const reg = ladeMusterRegister(dir);
const view = musterAnsicht(reg, { label: (_, key) => key, methodeName: id => d.bausteine.find(b => b.kennung === id)?.name });

describe('Szenarien – Branch-Vorschläge', () => {
  it('hält Anwendung, gemeinsame Sicherung, Fallwechsel und Einzelnachweis auseinander', () => {
    const m = view.muster.find(x => x.id === 'sequence.application_consolidation_transfer')!;
    expect(m.kette).toBe('anwendung-sicherung-transfer');
    expect(m.schritte.map(s => s.id)).toEqual(['ast1','ast2','ast3','ast4','ast5','ast6']);
    expect(m.schritte[4].funktionen.map(f => f.id)).toContain('problemloesen');
    expect(m.schritte.filter(s => s.nachweis).map(s => s.id)).toEqual(['ast6']);
    expect(m.ansaetze.some(a => a.id === 'approach.gesicherter-transfer')).toBe(true);
    expect(m.schritte.every(s => s.beispielmethoden.length > 0)).toBe(true);
  });
  it('enthält vier erreichbare Profile mit offener Typisierungsprüfung', () => {
    for (const id of ['teach-back','kriterien-kartensortierung','getaktete-ergebnisrunde','stationsrotation-getaktet']) {
      const b = d.bausteine.find(b => b.kennung === id)!;
      expect(b.schrittklasse).toBe(id === 'stationsrotation-getaktet' ? 'grossform' : 'methode');
      const p = f.methoden.find(p => p.kennung === id)!;
      expect(p.aussagen.some(a => a.review === 'freigegeben')).toBe(false);
      const issues = pruefeKonsistenz({ profile: [p], facetten: f.facetten, muster: [] });
      expect(issues.some(i => i.regel === 'K6' && i.text.includes('Freigabe offen'))).toBe(true);
      const missing = { ...p, aussagen: p.aussagen.filter(a => a.facette !== 'method.action_level') };
      expect(pruefeKonsistenz({profile:[missing],facetten:f.facetten,muster:[]}).some(i => i.text === 'Handlungsebene fehlt.')).toBe(true);
    }
  });
});

describe('Szenarien 18', () => {
  it('unterscheidet Abschlussprüfung und Nachsteuerung', () => {
    const end = view.muster.find(x => x.id === 'sequence.comparison_individual_check')!;
    const revise = view.muster.find(x => x.id === 'sequence.diagnosis_follow_up')!;
    expect(end.schritte.at(-1)?.nachweis).toBe(true);
    expect(revise.schritte.at(-2)?.nachweis).toBe(true);
    expect(revise.schritte.at(-1)?.funktionen.map(f=>f.id)).toContain('konsolidierung');
    expect(revise.ansaetze.some(a=>a.id==='approach.rueckmeldegestuetzte-revision')).toBe(true);
  });
  it('weist fünf neue Entwürfe mit eigener ID aus', () => {
    for(const id of ['ablaufkarten','partnerabgleich','revision-zweitversuch','fall-in-etappen','parallelgruppen-synthese']){
      expect(d.bausteine.filter(b=>b.kennung===id)).toHaveLength(1);
      expect(f.methoden.find(p=>p.kennung===id)?.status).toBe('entwurf');
    }
  });
});

describe('Clusterprüfung 19', () => {
  it('sichert die Regel vor der Anwendung und prüft am Ende', () => {
    const m = view.muster.find(x => x.id === 'sequence.consolidate_before_practice')!;
    expect(m.kette).toBe('sicherung-vor-anwendung');
    expect(m.schritte.map(s => s.id)).toEqual(['sva1','sva2','sva3','sva4','sva5']);
    expect(m.schritte[2].funktionen.map(f=>f.id)).toContain('konsolidierung');
    expect(m.schritte[3].funktionen.map(f=>f.id)).toContain('anwendung');
    expect(m.schritte.filter(s=>s.nachweis).map(s=>s.id)).toEqual(['sva5']);
    expect(m.schritte.every(s=>s.beispielmethoden.length>0)).toBe(true);
  });
  it('enthält fünf Methoden und eine Großform mit offener Freigabe', () => {
    for(const id of ['referenz-selbstabgleich','codierendes-lesen','bild-leitfrage','soll-ist-folgerung','wenn-dann-planung','input-anwendungs-wechsel']){
      const p=f.methoden.find(p=>p.kennung===id)!;
      expect(p.status).toBe('entwurf');
      expect(p.aussagen.some(a => a.review === 'freigegeben')).toBe(false);
      expect(d.bausteine.find(b=>b.kennung===id)?.schrittklasse).toBe(id==='input-anwendungs-wechsel'?'grossform':'methode');
      const issues=pruefeKonsistenz({profile:[p],facetten:f.facetten,muster:[]});
      expect(issues.some(i=>i.regel==='K6' && i.text.includes('Freigabe offen'))).toBe(true);
    }
  });
});
