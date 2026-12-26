import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
import { loadCatalogStore } from '../src/catalog-store.js';
import { anfrageMitSignalen, textsignale } from '../src/llm/textsignale.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const TEXT = 'Mathematik, Klasse 7, 45 Minuten. Thema: Bruchrechnung.';
const LESUNG = {
  ausgangspunkt: { wert: 'sachfrage', p: 0.9 },
  arbeitsgegenstand: { wert: 'versuch', p: 0.9 },
  hauptarbeitsform: { wert: 'experimentieren', p: 0.9 },
  stundenfunktion: { wert: 'erarbeitung', p: 0.9 },
  zielart: { wert: 'problemloesen', p: 0.9 },
  fach: { wert: 'Mathematik', p: 0.9, werte: ['Mathematik'] },
  ansatz: { wert: 'forschend', p: 0.3, werte: [] },
  vorwissen: { wert: 'keine-angabe', p: 0.9 },
  sozialform: { wert: 'partner', p: 0.4 }
};
let gelesen = 0;
const LESER = { modelId: 'test', koepfe: { ziele: [], klassen: {}, max_len: 8 }, lies: async () => (gelesen++, LESUNG) };

describe('Stundenleser auf allen Wegen ohne Sprachmodell', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  const store = loadCatalogStore(path.join(ROOT, 'dist-data'));
  beforeAll(async () => {
    store.textmodell = null;
    store.stundenleser = LESER;
    app = await buildApp({ distDataDir: path.join(ROOT, 'dist-data'), textmodell: null, stundenleser: LESER as never });
  });
  afterAll(() => app.close());
  const post = async (url: string, payload: object) => (await app.inject({ method: 'POST', url, payload })).json();

  it('der Plan nennt Großformen mit Gründen; FMT_METHODENWERTE=aus schaltet sie ab', async () => {
    const plan = await post('/api/plan', { text: TEXT });
    expect(plan.grossformen).toHaveLength(3);
    expect(plan.grossformen[0]).toMatchObject({ baustein: expect.any(String), dauerMin: expect.any(Number) });
    process.env.FMT_METHODENWERTE = 'aus';
    try {
      expect(loadCatalogStore(path.join(ROOT, 'dist-data')).data.methodenwerte).toBeUndefined();
    } finally {
      delete process.env.FMT_METHODENWERTE;
    }
  });

  it('Plan und Match nennen die nächstbesten Abläufe mit Gründen und melden eine knappe Wahl', async () => {
    const plan = await post('/api/plan', { text: TEXT });
    const match = await post('/api/match', { text: TEXT });
    expect(plan.weitereKetten.length).toBeGreaterThan(0);
    expect(plan.weitereKetten[0]).toMatchObject({ id: expect.any(String), label: expect.any(String), gruende: expect.any(Array) });
    expect(plan.weitereKetten.map((k: { id: string }) => k.id)).not.toContain(plan.maschinenlesbar.arrangement.zieltyp);
    expect(plan.weitereKetten).toEqual(match.weitereKetten.filter((k: { p?: number }) => k.p !== undefined));
    expect(plan.kettenWahlKnapp).toBe(match.kettenWahlKnapp);
  });

  it('der Plan nennt zwei passende Ansätze des Registers mit Gründen; FMT_ANSATZWERTE=aus schaltet sie ab', async () => {
    const plan = await post('/api/plan', { text: TEXT, stundenprodukt: 'ergebnissicherung', handlung: 'act.investigate' });
    expect(plan.ansatzVorschlaege).toHaveLength(2);
    const { ansaetze } = (await app.inject({ url: '/api/ansaetze' })).json();
    for (const a of plan.ansatzVorschlaege) {
      expect(ansaetze.find((x: { id: string }) => x.id === a.id)?.name).toBe(a.label);
      expect(a.gruende.length).toBeGreaterThan(0);
    }
    process.env.FMT_ANSATZWERTE = 'aus';
    try {
      expect(loadCatalogStore(path.join(ROOT, 'dist-data')).data.ansatzwerte).toBeUndefined();
    } finally {
      delete process.env.FMT_ANSATZWERTE;
    }
  });

  it('Merkmale eines Sprachmodells und des Stundenlesers zählen je zur Hälfte, vom Nutzer gewählte ganz', async () => {
    const mitVerteilung = Object.fromEntries(Object.entries(LESUNG).map(([f, l]) => [f, { ...l, verteilung: { [l.wert]: l.p } }]));
    store.stundenleser = { ...LESER, lies: async () => mitVerteilung } as never;
    try {
      const werte = { text: TEXT, hauptarbeitsform: 'zuhoeren-erarbeiten' };
      const gewaehlt = await anfrageMitSignalen(store, werte);
      expect(gewaehlt.merkmalsverteilung?.hauptarbeitsform).toBeUndefined();
      const gelesenVomLlm = await anfrageMitSignalen(store, { ...werte, merkmaleAusText: true });
      expect(gelesenVomLlm.merkmalsverteilung?.hauptarbeitsform).toEqual({ experimentieren: 0.45, 'zuhoeren-erarbeiten': 0.5 });
      expect(gelesenVomLlm.hauptarbeitsform).toBe('zuhoeren-erarbeiten');
    } finally {
      store.stundenleser = LESER as never;
    }
  });

  it('der gelesene Ansatz geht mit Wahrscheinlichkeit in die Kettenwahl, füllt aber kein Feld', async () => {
    store.stundenleser = { ...LESER, lies: async () => ({ ...LESUNG, ansatz: { wert: 'forschend', p: 0.9, werte: ['forschend'], verteilung: { forschend: 0.9, offen: 0.0204 } } }) } as never;
    try {
      const anfrage = await anfrageMitSignalen(store, { text: TEXT });
      expect(anfrage.merkmalsverteilung?.ansatz).toEqual({ forschend: 0.9, offen: 0.02 });
      expect(anfrage.ansatz).toBeUndefined();
      // Von Nutzenden gewählt: gilt allein.
      expect((await anfrageMitSignalen(store, { text: TEXT, ansatz: ['uebung'] })).merkmalsverteilung?.ansatz).toBeUndefined();
    } finally {
      store.stundenleser = LESER as never;
    }
  });

  it('eine vorgegebene Zielart bleibt, die übrigen Merkmale liest das Modell', async () => {
    const sig = await textsignale(store, { text: TEXT, gelesen: {}, vorgegeben: true, gesetzt: { zielart: 'konzepte' } });
    expect(sig.felder).toMatchObject({ arbeitsgegenstand: 'versuch', hauptarbeitsform: 'experimentieren' });
    expect(sig.felder?.zielart).toBeUndefined();
  });

  it('/api/match wählt für einen Ablauf dieselbe Kette wie /api/plan', async () => {
    const plan = await post('/api/plan', { text: TEXT });
    const match = await post('/api/match', { text: TEXT });
    expect(match.kriterien.arbeitsgegenstand).toBe('versuch');
    expect(match.kette.id).toBe(plan.maschinenlesbar.arrangement.zieltyp);
  });

  it('eine Phase und eine Anfrage ohne Text bleiben, wie sie sind', async () => {
    gelesen = 0;
    for (const a of [{ text: 'Einstieg: Mathe, Klasse 7, 10 Minuten' }, { text: TEXT, modus: 'phase' as const }, { bildungsstufe: 'sek1' }]) {
      expect((await anfrageMitSignalen(store, a)).hauptarbeitsform).toBeUndefined();
    }
    expect(gelesen).toBe(0);
  });

  it('eine vorgegebene Kette bleibt; die gelesenen Merkmale wirken nur auf die Methodenwahl', async () => {
    const wahl = { text: TEXT, zieltyp: 'konzeptaufbau' };
    const plan = await post('/api/plan', wahl);
    expect(plan.maschinenlesbar.arrangement.zieltyp).toBe('konzeptaufbau');
    expect(plan.grossformen).toHaveLength(3);
    const match = await post('/api/match', wahl);
    expect(match.kette.id).toBe('konzeptaufbau');
    expect(match.kriterien.arbeitsgegenstand).toBe('versuch');
    // The reader's goal kind and its distribution belong to the choice of the chain, which is made.
    const anfrage = await anfrageMitSignalen(store, wahl);
    expect(anfrage.zielart).toBeUndefined();
    expect(anfrage.merkmalsverteilung).toBeUndefined();
    // Stated features win over the reading.
    expect((await anfrageMitSignalen(store, { ...wahl, arbeitsgegenstand: 'aufgaben' })).arbeitsgegenstand).toBe('aufgaben');
  });

  it('der Rückfall von /api/assistant/translate liest wie /api/match', async () => {
    const r = await post('/api/assistant/translate', { text: TEXT });
    expect(r.quelle).toBe('regeln-fallback');
    expect(r.ergebnis.kriterien.arbeitsgegenstand).toBe('versuch');
  });

  it('/api/classify nennt die gelesenen Merkmale mit Wahrscheinlichkeit, unsichere nicht', async () => {
    const m = (await post('/api/classify', { text: TEXT })).merkmaleAusModell;
    expect(m.modell).toBe('test');
    expect(m.merkmale.fach).toEqual({ werte: ['Mathematik'], p: 0.9 });
    expect(m.merkmale.zielart).toEqual({ wert: 'problemloesen', p: 0.9 });
    expect(Object.keys(m.merkmale)).not.toEqual(expect.arrayContaining(['ansatz']));
    expect(m.merkmale.vorwissen).toBeUndefined();
    expect(m.merkmale.sozialform).toBeUndefined();
  });

  it('/api/text-signals gibt die ganze Lesung mit, auch unsichere Werte', async () => {
    const r = await post('/api/text-signals', { text: TEXT });
    expect(r.lesung).toEqual({ modell: 'test', schwelle: 0.5, merkmale: LESUNG });
    expect(r.felder.sozialform).toBeUndefined();
  });

  it('ohne Stundenleser fehlt der Block', async () => {
    const ohne = await buildApp({ distDataDir: path.join(ROOT, 'dist-data'), textmodell: null, stundenleser: null as never });
    expect((await ohne.inject({ method: 'POST', url: '/api/classify', payload: { text: TEXT } })).json().merkmaleAusModell).toBeUndefined();
    await ohne.close();
  });
});
