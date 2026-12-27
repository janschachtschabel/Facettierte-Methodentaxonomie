import { describe, expect, it } from 'vitest';
import { eingabeText, lernziele, materialJePhase, suchstufen, themaAusPlanung, type Phase, type Treffer } from '../../../scripts/phasentexte/bausteine.mjs';

const phase = (x: Partial<Phase>): Phase => ({
  nr: 1, von: 3, phase: 'Erarbeiten', dauerMin: 15, sozialform: ['Partnerarbeit'], kennung: 'm', methode: 'Lesetandem', kurz: 'Zu zweit lesen.',
  schritte: ['Text lesen', 'Austauschen'], lehrkraft: 'Gibt den Text aus.', lernende: 'Lesen den Text.', brauchtThemenmaterial: true, inhaltstypen: [],
  ...x
});
const treffer = (x: Partial<Treffer>): Treffer => ({ id: 'a', titel: 'Fotosynthese einfach erklärt', beschreibung: null, schlagworte: [], inhaltstyp: 'Video', wwwurl: 'https://a.example', lizenz: 'CC0', ...x });

describe('Thema und Ziele aus der synthetischen Planung', () => {
  it('nimmt den Titel ohne Vorspann, Anführungszeichen und Auszeichnung', () => {
    expect(themaAusPlanung('# Unterrichtsplanung: **„Kaisermacht im Prinzipat“**\n\nText')).toBe('Kaisermacht im Prinzipat');
    expect(themaAusPlanung('## Bildungsangebot: „Platz für alle!“')).toBe('Platz für alle!');
    expect(themaAusPlanung('# Unterrichtsplanung Chemie: Metallbindung')).toBe('Metallbindung');
  });
  it('sucht bei Titeln ohne Thema die Themenzeile', () => {
    expect(themaAusPlanung('# Unterrichtsplanung Geografie – Klasse 5/6\n\n**Thema:** Das Klima am Mittelmeer  \n**Dauer:** 45 Minuten')).toBe('Das Klima am Mittelmeer');
    expect(themaAusPlanung('# Unterrichtsplanung Musik\n| **Stundenthema** | Rondo |\n')).toBe('Rondo');
    expect(themaAusPlanung('# Unterrichtsplanung Mathematik')).toBeNull();
  });
  it('liest höchstens drei Lernziele ohne Auszeichnung', () => {
    const md = '# T\n## 1. Lernziele\nDie Lernenden …\n\n- **erkennen** den Dativ.\n- ordnen Artikel zu;\n- bilden Sätze.\n- lernen mehr.\n\n## 2. Material\n- Karten';
    expect(lernziele(md)).toEqual(['erkennen den Dativ', 'ordnen Artikel zu', 'bilden Sätze']);
    expect(lernziele('# T\n## Ablauf\n- x')).toEqual([]);
  });
});

describe('Suchstufen', () => {
  it('sucht erst mit zwei Begriffen und Filtern, dann ohne Filter, dann mit dem stärksten Begriff', () => {
    expect(suchstufen(['Fotosynthese', 'Blatt'], ['uri:bio'], 'uri:sek1')).toEqual([
      [{ property: 'ngsearchword', values: ['Fotosynthese Blatt'] }, { property: 'virtual:taxonid', values: ['uri:bio'] }, { property: 'ccm:educationalcontext', values: ['uri:sek1'] }],
      [{ property: 'ngsearchword', values: ['Fotosynthese'] }, { property: 'virtual:taxonid', values: ['uri:bio'] }],
      [{ property: 'ngsearchword', values: ['Fotosynthese'] }]
    ]);
  });
  it('wiederholt ohne Filter und mit nur einem Begriff keine Anfrage', () => {
    expect(suchstufen(['Rondo'], [], null)).toHaveLength(1);
    expect(suchstufen([], ['uri:bio'], null)).toEqual([]);
  });
});

describe('Material je Phase (vorläufige Regel)', () => {
  it('lässt Phasen ohne Bedarf an Themenmaterial aus', () => {
    expect(materialJePhase([phase({ brauchtThemenmaterial: false })], [treffer({})], ['Fotosynthese'])).toEqual([[]]);
  });
  it('nimmt nur Treffer mit dem Themenbegriff in Titel oder Schlagwörtern', () => {
    const t = [treffer({ id: 'x', titel: 'Zellatmung', wwwurl: 'https://x.example' }), treffer({ id: 'y', titel: 'Pflanzen', schlagworte: ['Photosynthese'], wwwurl: 'https://y.example' })];
    expect(materialJePhase([phase({})], t, ['Fotosynthese'])[0].map((m) => m.id)).toEqual(['y']);
  });
  it('vergibt jeden Treffer einmal, passende Materialart zuerst', () => {
    const t = [treffer({ id: 'v' }), treffer({ id: 'ab', inhaltstyp: 'Arbeitsblatt', wwwurl: 'https://b.example' })];
    const r = materialJePhase([phase({ inhaltstypen: ['Arbeitsblatt'] }), phase({ nr: 2 }), phase({ nr: 3 })], t, ['Fotosynthese']);
    expect(r.map((l) => l.map((m) => m.id))).toEqual([['ab'], ['v'], []]);
  });
  it('gibt zwei Materialien nur langen Phasen mit zwei Treffern der passenden Art', () => {
    const t = [1, 2, 3].map((i) => treffer({ id: String(i), inhaltstyp: 'Arbeitsblatt', wwwurl: `https://${i}.example` }));
    expect(materialJePhase([phase({ dauerMin: 25, inhaltstypen: ['Arbeitsblatt'] })], t, ['Fotosynthese'])[0]).toHaveLength(2);
    expect(materialJePhase([phase({ dauerMin: 15, inhaltstypen: ['Arbeitsblatt'] })], t, ['Fotosynthese'])[0]).toHaveLength(1);
  });
});

it('baut die Eingabe des Modells aus einer Phase, ihren Nachbarn und dem Material', () => {
  const p = [phase({ nr: 1, phase: 'Einstieg', methode: 'Stummer Impuls', kurz: 'Ein Bild ohne Worte zeigen.' }), phase({ nr: 2 }), phase({ nr: 3, phase: 'Sichern', methode: 'Exit-Ticket', kurz: 'Kurz schreiben.' })];
  const text = eingabeText({ thema: 'Fotosynthese', fach: 'Biologie', stufe: 'Klasse 7', ziele: ['erklären den Vorgang'] }, p, 1, [treffer({ beschreibung: 'Kurzes Video.' })]);
  expect(text).toBe(
    'Thema: Fotosynthese\nFach: Biologie\nStufe: Klasse 7\nZiele: erklären den Vorgang\nPhase 2 von 3: Erarbeiten, 15 Minuten, Partnerarbeit\n' +
      'Methode: Lesetandem. Zu zweit lesen.\nSchritte: 1. Text lesen 2. Austauschen\nLehrkraft: Gibt den Text aus.\nLernende: Lesen den Text.\n' +
      'Material: Fotosynthese einfach erklärt (Video): Kurzes Video.\nDavor: Einstieg mit Stummer Impuls. Ein Bild ohne Worte zeigen.\nDanach: Sichern mit Exit-Ticket. Kurz schreiben.'
  );
  expect(eingabeText({ thema: 'T', fach: null, stufe: null, ziele: [] }, p, 0, [])).toContain('Material: keines');
});
