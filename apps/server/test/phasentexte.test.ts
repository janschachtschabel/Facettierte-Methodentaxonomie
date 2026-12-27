import { describe, expect, it } from 'vitest';
import { eingabeText, lernziele, mitMaterialzeile, stichprobe, suchstufen, teilNachThema, themaAusPlanung, type Material, type Phase, type Zeile } from '../../../scripts/phasentexte/bausteine.mjs';

const phase = (x: Partial<Phase>): Phase => ({
  nr: 1, von: 3, phase: 'Erarbeiten', dauerMin: 15, sozialform: ['Partnerarbeit'], kennung: 'm', methode: 'Lesetandem', kurz: 'Zu zweit lesen.',
  schritte: ['Text lesen', 'Austauschen'], lehrkraft: 'Gibt den Text aus.', lernende: 'Lesen den Text.',
  ...x
});
const video: Material = { titel: 'Fotosynthese einfach erklärt', inhaltstyp: 'Video', beschreibung: 'Kurzes Video.' };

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

describe('Materialzeile', () => {
  const laut: Material = { titel: '🍅🥕 Erntezeit: Karotten & Kohl #kinderautos #animation', inhaltstyp: 'Video', beschreibung: '⭐ Leo der Lastwagen erntet.\nMehr: https://a.de/x?y=1 🛒 Beet Nr. #3' };
  it('lässt Links, Schlagwortmarken und Bildzeichen weg', () => {
    const e = eingabeText({ thema: 'Ernte', fach: null, stufe: null, ziele: [] }, [phase({})], 0, [laut]);
    expect(e).toContain('Material: Erntezeit: Karotten & Kohl (Video): Leo der Lastwagen erntet. Mehr: Beet Nr. #3');
  });
  it('erneuert die Zeile einer fertigen Eingabe, auch wenn sie Umbrüche enthält', () => {
    const alt = 'Thema: Ernte\nMaterial: 🍅 Alt\nzweite Zeile\nDanach: Üben mit X. Y.';
    expect(mitMaterialzeile(alt, [laut])).toBe('Thema: Ernte\nMaterial: Erntezeit: Karotten & Kohl (Video): Leo der Lastwagen erntet. Mehr: Beet Nr. #3\nDanach: Üben mit X. Y.');
    expect(mitMaterialzeile('Thema: Ernte\nMaterial: 🍅 Alt', [])).toBe('Thema: Ernte\nMaterial: keines');
  });
});

describe('Suchstufen', () => {
  const wort = (w: string) => ({ property: 'ngsearchword', values: [w] });
  const bio = { property: 'virtual:taxonid', values: ['uri:bio'] };
  it('sucht mit zwei Begriffen, dann einzeln im Fach, zuletzt mit dem stärksten Begriff ohne Fach', () => {
    expect(suchstufen(['Fotosynthese', 'Blatt', 'Licht'], ['uri:bio'])).toEqual([[wort('Fotosynthese Blatt')], [wort('Fotosynthese'), bio], [wort('Blatt'), bio], [wort('Fotosynthese')]]);
  });
  it('wiederholt ohne Fach oder mit nur einem Begriff keine Anfrage', () => {
    expect(suchstufen(['Rondo'], [])).toEqual([[wort('Rondo')]]);
    expect(suchstufen(['Rondo', 'Form'], [])).toEqual([[wort('Rondo Form')], [wort('Rondo')]]);
    expect(suchstufen([], ['uri:bio'])).toEqual([]);
  });
});

it('baut die Eingabe des Modells aus einer Phase, ihren Nachbarn und dem Material', () => {
  const p = [phase({ nr: 1, phase: 'Einstieg', methode: 'Stummer Impuls', kurz: 'Ein Bild ohne Worte zeigen.' }), phase({ nr: 2 }), phase({ nr: 3, phase: 'Sichern', methode: 'Exit-Ticket', kurz: 'Kurz schreiben.' })];
  const text = eingabeText({ thema: 'Fotosynthese', fach: 'Biologie', stufe: 'Klasse 7', ziele: ['erklären den Vorgang'] }, p, 1, [video]);
  expect(text).toBe(
    'Thema: Fotosynthese\nFach: Biologie\nStufe: Klasse 7\nZiele: erklären den Vorgang\nPhase 2 von 3: Erarbeiten, 15 Minuten, Partnerarbeit\n' +
      'Methode: Lesetandem. Zu zweit lesen.\nSchritte: 1. Text lesen 2. Austauschen\nLehrkraft: Gibt den Text aus.\nLernende: Lesen den Text.\n' +
      'Material: Fotosynthese einfach erklärt (Video): Kurzes Video.\nDavor: Einstieg mit Stummer Impuls. Ein Bild ohne Worte zeigen.\nDanach: Sichern mit Exit-Ticket. Kurz schreiben.'
  );
  expect(eingabeText({ thema: 'T', fach: null, stufe: null, ziele: [] }, p, 0, [])).toContain('Material: keines');
});

describe('Aufteilung und Stichprobe', () => {
  it('legt Abläufe zum selben Thema in denselben Teil, etwa 90/5/5', () => {
    expect(teilNachThema('Photosynthese')).toBe(teilNachThema('Fotosynthese'));
    const teile = Array.from({ length: 2000 }, (_, i) => teilNachThema(`Thema${i}`));
    expect(teile.filter((t) => t === 'training').length / 2000).toBeCloseTo(0.9, 1);
    expect(new Set(teile)).toEqual(new Set(['training', 'auswahl', 'test']));
  });
  it('verteilt gleich auf die Bereiche und begrenzt Abläufe und Methoden', () => {
    const zeilen: Zeile[] = Array.from({ length: 4000 }, (_, i) => ({
      id: `z${i}`, fall: `f${i >> 2}`, teil: (['training', 'auswahl', 'test'] as const)[(i >> 2) % 3], bereich: (i >> 2) % 2 ? 'A' : 'B', methode: `m${i % 40}`, material: i % 5 ? [] : [1]
    }));
    const s = stichprobe(zeilen, { training: 200, auswahl: 20, test: 21 }, 0.5, 10);
    const zahl = (f: (z: Zeile) => boolean) => s.filter(f).length;
    expect([zahl((z) => z.teil === 'training'), zahl((z) => z.teil === 'auswahl'), zahl((z) => z.teil === 'test')]).toEqual([200, 20, 21]);
    expect(zahl((z) => z.teil === 'training' && z.bereich === 'A')).toBe(100);
    expect(Math.max(...zeilen.map((z) => zahl((x) => x.fall === z.fall)))).toBeLessThanOrEqual(2);
    expect(Math.max(...Array.from({ length: 40 }, (_, i) => zahl((z) => z.methode === `m${i}`)))).toBeLessThanOrEqual(10);
    expect(s).toEqual(stichprobe([...zeilen].reverse(), { training: 200, auswahl: 20, test: 21 }, 0.5, 10));
  });
});
