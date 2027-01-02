import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createMatcher, createValidator, planeAblauf, planungsDaten, sucheZweitenPlan, zweiterPlan, type FmtData, type MatchRequest } from '../src/index.js';
import { loadFmtData } from '../src/load-data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D: FmtData = {
  ...loadFmtData(path.join(ROOT, 'data')),
  offeneMerkmale: {
    merkmale: {
      sozialform: { werte: { 'gruppen-gleich': 60, einzeln: 50, partner: 40 } },
      uebung: { werte: { einmal: 50, wiederholt: 30 } },
      material: { werte: { gegenstaende: 40, text: 30 } },
      stundenprodukt: { werte: { urteil: 30, 'eigenes-werk': 20 } },
      ausgangspunkt: { werte: { problemfall: 40, erfahrung: 20 } },
      arbeitsgegenstand: { werte: { versuch: 30, positionen: 20 } }
    }
  }
};
const M = createMatcher(D, createValidator(D));
const anfragen: MatchRequest[] = [
  { text: 'Kurzgeschichten interpretieren, Deutsch Klasse 9, 90 min', stundenfunktion: 'erarbeitung', vorlauf: 'keiner', hauptarbeitsform: 'lesen-deuten', zielart: 'konzepte' },
  { text: 'Photosynthese Biologie Klasse 8, 45 Minuten', stundenfunktion: 'erarbeitung', vorlauf: 'keiner', hauptarbeitsform: 'lesen-deuten', zielart: 'konzepte' },
  { text: 'Klimawandel bewerten, Geografie Klasse 10, 90 Minuten', stundenfunktion: 'erarbeitung', vorlauf: 'keiner', hauptarbeitsform: 'lesen-deuten' }
];
const methoden = (r: { modus: string; schritte?: Array<{ baustein?: string | null }> }) => (r.schritte ?? []).map((s) => s.baustein);

describe('Zweiter Plan nach der offenen Angabe, die am meisten ändert', () => {
  const erste = anfragen.map((a) => planeAblauf(M, a).ergebnis);
  const zweite = anfragen.map((a, i) => zweiterPlan(M, D, a, erste[i]));

  it('findet für mindestens eine Anfrage einen Plan mit anderen Methoden im selben Ablauf', () => {
    expect(zweite.some(Boolean)).toBe(true);
    zweite.forEach((z, i) => {
      if (!z) return;
      const e = erste[i];
      if (e.modus !== 'ablauf' || z.ergebnis.modus !== 'ablauf') throw new Error('kein Ablauf');
      expect(z.ergebnis.kette?.id).toBe(e.kette?.id);
      const neu = new Set(methoden(z.ergebnis).filter((k) => !methoden(e).includes(k)));
      expect(z.geaendert).toBe(neu.size);
      expect(z.geaendert).toBeGreaterThan(0);
    });
  });

  it('nennt die Annahme mit Namen und nimmt nur, was offen ist', () => {
    const z = zweite.find(Boolean)!;
    expect(D.offeneMerkmale!.merkmale[z.merkmal].werte[z.wert]).toBeGreaterThan(0);
    expect(z.merkmalName).toBe(D.elementwahl!.merkmale[z.merkmal].name);
    expect(z.wertName).toBe(D.elementwahl!.merkmale[z.merkmal].werte[z.wert]);
    anfragen.forEach((a, i) => {
      const fest = { ...a, merkmalsverteilung: Object.fromEntries(Object.entries(D.offeneMerkmale!.merkmale).map(([k, v]) => [k, { [Object.keys(v.werte)[0]]: 0.9 }])) };
      const r = planeAblauf(M, fest).ergebnis;
      expect(zweiterPlan(M, D, fest, r), String(i)).toBeNull();
    });
  });

  it('der gezeigte Plan ist genau der Plan mit dieser Annahme', () => {
    zweite.forEach((z, i) => {
      if (!z) return;
      const e = erste[i];
      const a = { ...anfragen[i], zieltyp: e.modus === 'ablauf' ? e.kette?.id : undefined, merkmalsverteilung: { ...(anfragen[i].merkmalsverteilung ?? {}), [z.merkmal]: { [z.wert]: 1 } } };
      expect(methoden(planeAblauf(M, a).ergebnis)).toEqual(methoden(z.ergebnis));
    });
  });

  it('braucht höchstens zehn Planungsläufe und gibt nach jedem ab', () => {
    const lauf = sucheZweitenPlan(M, D, anfragen[0], erste[0]);
    let n = 0;
    while (!lauf.next().done) n++;
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThanOrEqual(10);
  });

  it('ohne Tabelle oder ohne ganzen Ablauf gibt es keinen', () => {
    expect(zweiterPlan(M, { ...D, offeneMerkmale: undefined }, anfragen[0], erste[0])).toBeNull();
    expect(zweiterPlan(M, D, { text: 'Einstieg: Brüche', modus: 'phase' }, planeAblauf(M, { text: 'Einstieg: Brüche' }).ergebnis)).toBeNull();
  });

  it('das Datenpaket der App behält die Tabelle', () => {
    expect(planungsDaten({ ...D } as never).offeneMerkmale).toEqual(D.offeneMerkmale);
  });
});
