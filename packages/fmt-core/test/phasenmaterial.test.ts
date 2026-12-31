import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFmtData } from '../src/load-data.js';
import { brauchtThemenmaterial, brauchtVorlage, materialAnzahl, gehoertZumThema, suchthema, themennaehe, waehlePhasenmaterial, type PhasenmaterialTreffer } from '../src/phasenmaterial.js';

/** Automatische Materialauswahl je Phase (Jan, 27.12.2026): nur wo es Sinn hat, in der Regel eines, höchstens zwei. */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const D = loadFmtData(path.join(ROOT, 'data'));

const t = (id: string, titel: string, extra: Partial<PhasenmaterialTreffer> = {}): PhasenmaterialTreffer => ({
  id,
  titel,
  schlagworte: [],
  inhaltstyp: null,
  wwwurl: `https://example.org/${id}`,
  ...extra
});
const phase = (key: string, methodId: string) => ({ key, methodId });
const ids = (r: Array<{ treffer: PhasenmaterialTreffer[] }>) => r.map((x) => x.treffer.map((y) => y.id));

describe('brauchtThemenmaterial', () => {
  it('ja bei Material zum Thema und bei vorzubereitendem Material mit Materialrolle', () => {
    for (const k of ['stationenlernen', 'gruppenpuzzle', 'erklaervideo', 'experiment', 'reziprokes-lesen', 'laufdiktat', 'planspiel', 'lueckentext']) expect(brauchtThemenmaterial(D, k), k).toBe(true);
  });
  it('nein ohne Material, bei Standardausstattung, reiner Vorlage oder selbst eingebrachtem Themenmaterial', () => {
    for (const k of ['blitzlicht', 'museumsgang', 'lehrervortrag', 'aktives-zuhoeren', 'tps', 'klassenrat', 'partnerabgleich', 'videoprojekt']) expect(brauchtThemenmaterial(D, k), k).toBe(false);
  });
  it('nein bei unbekannter Kennung; frühere Kennungen folgen ihrer Weiterleitung', () => {
    expect(brauchtThemenmaterial(D, 'gibt-es-nicht')).toBe(false);
    expect(brauchtThemenmaterial(D, 'constructor')).toBe(false);
    expect(brauchtThemenmaterial({ ...D, weiterleitungen: { alt: 'stationenlernen' } }, 'alt')).toBe(true);
  });
});

describe('brauchtVorlage', () => {
  it('ja, wenn die Methode Vorbereitetes braucht, aber kein Material zum Thema (Beobachtungsbogen, Karten, Leitfaden)', () => {
    for (const k of ['fishbowl', 'kugellager', 'abc-liste', 'schreibkonferenz']) expect(brauchtVorlage(D, k), k).toBe(true);
  });
  it('nein bei Themenmaterial, Standardausstattung, ohne Material und bei unbekannter Kennung', () => {
    for (const k of ['stationenlernen', 'gruppenpuzzle', 'lehrervortrag', 'marshmallow-challenge', 'stilleuebung', 'gibt-es-nicht']) expect(brauchtVorlage(D, k), k).toBe(false);
    const n = D.bausteine.filter((b) => brauchtVorlage(D, b.kennung)).length;
    expect(n).toBeGreaterThan(40);
    expect(n).toBeLessThan(200);
  });
});

describe('Daten ohneVorschlag und mehrere', () => {
  const r = D.wloMaterialrollen!;
  const kennungen = new Set(D.bausteine.map((b) => b.kennung));
  it('nennen bekannte Methoden, Gründe und widersprechen einander und den Rollen nicht', () => {
    for (const [k, grund] of Object.entries(r.ohneVorschlag!)) {
      expect(kennungen.has(k), k).toBe(true);
      expect(grund.length, k).toBeGreaterThan(10);
      expect(r.methoden[k], k).toBeUndefined();
      expect(D.materialEntwurf!.auszeichnung.methoden[k].herkunft, k).toContain('thema');
    }
    for (const k of r.mehrere!) expect(brauchtThemenmaterial(D, k), k).toBe(true);
    expect(new Set(r.mehrere).size).toBe(r.mehrere!.length);
  });
  it('materialAnzahl: zwei nur für Methoden mit mehreren Materialien nebeneinander', () => {
    expect(materialAnzahl(D, 'stationenlernen')).toBe(2);
    expect(materialAnzahl(D, 'erklaervideo')).toBe(1);
    expect(materialAnzahl(D, 'blitzlicht')).toBe(0);
  });
});

describe('themennaehe', () => {
  it('erkennt Beugung, Umlaute, Schreibvarianten und Komposita', () => {
    expect(themennaehe('Addition von Brüchen', t('a', 'Brüche: Addition und Subtraktion'))).toBe(1);
    expect(themennaehe('Photosynthese', t('a', 'Wie Fotosynthese funktioniert'))).toBe(1);
    expect(themennaehe('Vulkane', t('a', 'Vulkanausbruch auf Island'))).toBe(1);
    expect(themennaehe('Klimawandel', t('a', 'Treibhauseffekt', { schlagworte: ['Klimawandel'] }))).toBe(1);
  });
  it('kurze Wörter zählen nur am Wortanfang, Füllwörter gar nicht', () => {
    expect(themennaehe('Eis', t('a', 'Der Kreis'))).toBe(0);
    expect(themennaehe('Einführung in das Thema Magnetismus', t('a', 'Einführung in die Optik'))).toBe(0);
  });
  it('ohne Themenwort gibt es keine Nähe', () => {
    expect(themennaehe('', t('a', 'Irgendwas'))).toBe(0);
    expect(themennaehe('Einführung', t('a', 'Einführung'))).toBe(0);
  });
});

describe('gehoertZumThema', () => {
  it('das tragende Wort zählt mehr als Beiwort und kurzes Wort', () => {
    expect(gehoertZumThema('Elektrischer Stromkreis', t('a', 'Stromkreise bauen'))).toBe(true);
    expect(gehoertZumThema('Elektrischer Stromkreis', t('a', 'Elektrische Spannung'))).toBe(false);
    expect(gehoertZumThema('Simple Past', t('a', 'Past Progressive'))).toBe(false);
    expect(gehoertZumThema('Gesetzgebung Bundestag', t('a', 'Gesetzgebung einfach erklärt'))).toBe(true);
    expect(gehoertZumThema('Gesetzgebung Bundestag', t('a', 'Bundestagswahl'))).toBe(false);
  });
  it('bei langen Themen genügen zwei Wörter', () => {
    const thema = 'Ursachen und Folgen des Klimawandels für die Landwirtschaft in Norddeutschland';
    expect(gehoertZumThema(thema, t('a', 'Klimawandel und Landwirtschaft'))).toBe(true);
    expect(gehoertZumThema(thema, t('a', 'Ursachen des Ersten Weltkriegs'))).toBe(false);
  });
});

describe('waehlePhasenmaterial', () => {
  const rahmen = { thema: 'Photosynthese', bildungsstufe: 'sek1' };

  it('lässt Phasen ohne Bedarf aus und nennt den Grund', () => {
    const r = waehlePhasenmaterial(D, [phase('a', 'blitzlicht'), phase('b', 'erklaervideo')], rahmen, { treffer: [t('1', 'Photosynthese')] });
    expect(ids(r)).toEqual([[], ['1']]);
    expect(r[0]).toMatchObject({ key: 'a', luecke: 'kein-bedarf' });
    expect(r[1].luecke).toBeUndefined();
  });

  it('hängt nichts an, was nicht zum Thema gehört', () => {
    const r = waehlePhasenmaterial(D, [phase('a', 'erklaervideo')], rahmen, { treffer: [t('1', 'Zellatmung', { inhaltstyp: 'Video' })] });
    expect(r[0]).toMatchObject({ treffer: [], luecke: 'kein-treffer' });
  });

  it('gibt jedes Material nur einmal, das typgerechte an die Phase, deren Methode es braucht', () => {
    const treffer = [t('blatt', 'Photosynthese Aufgaben', { inhaltstyp: 'Arbeitsblatt' }), t('video', 'Photosynthese', { inhaltstyp: 'Video' })];
    expect(ids(waehlePhasenmaterial(D, [phase('a', 'erklaervideo'), phase('b', 'einzelarbeit-uebung')], rahmen, { treffer }))).toEqual([['video'], ['blatt']]);
    expect(ids(waehlePhasenmaterial(D, [phase('a', 'erklaervideo'), phase('b', 'erklaervideo')], rahmen, { treffer: treffer.slice(1) }))).toEqual([['video'], []]);
  });

  it('gleicher Link oder gleicher Titel zählt als dasselbe Material', () => {
    const treffer = [t('1', 'Photosynthese'), t('2', 'Photosynthese'), t('3', 'Photosynthese B', { wwwurl: 'https://example.org/1' })];
    expect(ids(waehlePhasenmaterial(D, [phase('a', 'erklaervideo'), phase('b', 'stationenlernen')], rahmen, { treffer }))).toEqual([['1'], []]);
  });

  it('erst jede Phase eines, dann das zweite; nie mehr als zwei', () => {
    const treffer = [1, 2, 3, 4, 5].map((n) => t(String(n), `Photosynthese ${n}`));
    const phasen = [phase('a', 'stationenlernen'), phase('b', 'erklaervideo')];
    expect(ids(waehlePhasenmaterial(D, phasen, rahmen, { treffer }))).toEqual([['1', '3'], ['2']]);
    expect(ids(waehlePhasenmaterial(D, phasen, rahmen, { treffer: treffer.slice(0, 2) }))).toEqual([['1'], ['2']]);
    expect(ids(waehlePhasenmaterial(D, phasen, rahmen, { treffer, hoechstens: 1 }))).toEqual([['1'], ['2']]);
  });

  it('Material der genannten Bildungsstufe geht vor; ohne Angabe gilt ein Treffer nicht als unpassend', () => {
    const treffer = [t('sek2', 'Photosynthese', { bildungsstufe: ['Sekundarstufe II'] }), t('sek1', 'Photosynthese kurz', { bildungsstufe: ['Sekundarstufe I'] })];
    expect(ids(waehlePhasenmaterial(D, [phase('a', 'erklaervideo')], rahmen, { treffer }))).toEqual([['sek1']]);
    expect(ids(waehlePhasenmaterial(D, [phase('a', 'erklaervideo')], rahmen, { treffer: [t('x', 'Photosynthese'), treffer[1]] }))).toEqual([['x']]);
  });

  it('das Thema im Titel geht vor einem bloßen Schlagwort, auch bei anderer Materialart', () => {
    const treffer = [t('kw', 'Algen', { schlagworte: ['Photosynthese'], inhaltstyp: 'Video' }), t('ti', 'Photosynthese', { inhaltstyp: 'Bild' })];
    expect(ids(waehlePhasenmaterial(D, [phase('a', 'erklaervideo')], rahmen, { treffer }))).toEqual([['ti']]);
  });

  it('nimmt eigene Trefferlisten je Phase und schon Zugeordnetes nicht noch einmal', () => {
    const a = { ...phase('a', 'erklaervideo'), treffer: [t('1', 'Photosynthese A')] };
    const b = { ...phase('b', 'einzelarbeit-uebung'), treffer: [t('1', 'Photosynthese A'), t('2', 'Photosynthese B')] };
    expect(ids(waehlePhasenmaterial(D, [a, b], rahmen))).toEqual([['1'], ['2']]);
    expect(ids(waehlePhasenmaterial(D, [a, b], rahmen, { vergeben: ['https://example.org/1'] }))).toEqual([[], ['2']]);
  });

  it('nennt bis zu drei Alternativen, die im Plan nicht vergeben sind; ohne Bedarf keine', () => {
    const treffer = [1, 2, 3, 4, 5, 6].map((n) => t(String(n), `Photosynthese ${n}`));
    const r = waehlePhasenmaterial(D, [phase('a', 'erklaervideo'), phase('b', 'blitzlicht'), phase('c', 'erklaervideo')], rahmen, { treffer });
    expect(ids(r)).toEqual([['1'], [], ['2']]);
    expect(r.map((x) => x.alternativen.map((y) => y.id))).toEqual([['3', '4', '5'], [], ['3', '4', '5']]);
  });

  it('ohne Thema gibt es keine Vorschläge', () => {
    expect(waehlePhasenmaterial(D, [phase('a', 'erklaervideo')], { thema: '' }, { treffer: [t('1', 'x')] })[0]).toMatchObject({ treffer: [], luecke: 'kein-thema' });
    // Nur der Fachname ist kein Thema.
    expect(waehlePhasenmaterial(D, [phase('a', 'erklaervideo')], { thema: 'Mathematik', fach: 'Mathematik' }, { treffer: [t('1', 'Mathematik')] })[0].luecke).toBe('kein-thema');
  });
});

describe('Stundentitel mit Untertitel', () => {
  const t = (titel: string, ...schlagworte: string[]) => ({ titel, schlagworte });

  it('der Titelteil genügt, der Untertitel allein nicht', () => {
    expect(gehoertZumThema('Wildbienen – kleine Helfer der Pflanzen', t('Nistplätze für Wildbienen schaffen'))).toBe(true);
    expect(gehoertZumThema('Schneesturm: Wie entsteht ein Blizzard?', t('Schneesturm in Norddeutschland'))).toBe(true);
    expect(gehoertZumThema('Wildbienen – kleine Helfer der Pflanzen', t('Pflanzen bestimmen'))).toBe(false);
    expect(gehoertZumThema('Keine Buchung ohne Beleg – Vorschriften sicher anwenden', t('Vorschriften im Verkehr'))).toBe(false);
    expect(gehoertZumThema('Dunkle Energie – beschleunigte Expansion im Universum', t('Erneuerbare Energie im Alltag'))).toBe(false);
  });

  it('ein Bindestrich im Wort trennt nicht', () => {
    expect(suchthema('Rate-Monotonic-Scheduling in Echtzeitsystemen mit festen Prioritäten')).toBe('Rate-Monotonic-Scheduling in Echtzeitsystemen mit festen Prioritäten');
  });

  it('gesucht wird bei langen Titeln mit dem Titelteil, bei kurzen mit dem ganzen Thema', () => {
    expect(suchthema('Wildbienen – kleine Helfer der Pflanzen')).toBe('Wildbienen');
    expect(suchthema('Fotosynthese – Lichtreaktion')).toBe('Fotosynthese – Lichtreaktion');
    expect(suchthema('Bruchrechnung')).toBe('Bruchrechnung');
    expect(suchthema('Einführung: Brüche addieren, kürzen, erweitern und vergleichen')).toBe('Einführung: Brüche addieren, kürzen, erweitern und vergleichen');
  });

  it('der genauere Treffer steht vor dem allgemeinen', () => {
    const treffer = [
      { id: 'a', titel: 'Fotosynthese', schlagworte: [], wwwurl: 'https://a' },
      { id: 'b', titel: 'Fotosynthese: die Lichtreaktion', schlagworte: [], wwwurl: 'https://b' }
    ];
    const [r] = waehlePhasenmaterial(D, [{ key: '1', methodId: 'einzelarbeit-uebung' }], { thema: 'Fotosynthese – Lichtreaktion im Detail betrachten' }, { treffer });
    expect(r.treffer.map((x) => x.id)).toEqual(['b']);
    expect(r.alternativen.map((x) => x.id)).toEqual(['a']);
  });
});

describe('Von selbst nur Sicheres, Unsicheres zur Wahl', () => {
  const eins = (treffer: PhasenmaterialTreffer, rahmen: Parameters<typeof waehlePhasenmaterial>[2]) => waehlePhasenmaterial(D, [phase('a', 'einzelarbeit-uebung')], rahmen, { treffer: [treffer] })[0];
  const sicher = (r: ReturnType<typeof eins>) => {
    expect(r.treffer.length + r.alternativen.length).toBe(1);
    expect(r.luecke).toBe(r.treffer.length ? undefined : 'unsicher');
    return r.treffer.length === 1;
  };

  it('ein anderer Fachbereich ist unsicher, außer das ganze mehrteilige Thema steht im Titel', () => {
    expect(sicher(eins(t('1', 'Die Aufklärung', { fach: ['Geschichte'] }), { thema: 'Aufklärung', fach: 'Sexualerziehung', fachbereich: 'nawi-technik' }))).toBe(false);
    expect(sicher(eins(t('1', 'Triton', { fach: ['Musik'] }), { thema: 'Triton', fach: 'Physik' }))).toBe(false);
    expect(sicher(eins(t('1', 'Triton', { fach: ['Musik', 'Chemie'] }), { thema: 'Triton', fach: 'Physik' }))).toBe(true);
    expect(sicher(eins(t('1', 'Exponentielles Wachstum', { fach: ['Biologie'] }), { thema: 'Exponentielles Wachstum', fach: 'Mathematik' }))).toBe(true);
  });

  it('ohne Fachangabe, bei übergreifenden Fächern und im Sachunterricht widerspricht nichts', () => {
    for (const [fach, material] of [['Physik', []], ['Physik', ['Allgemein']], ['Sachunterricht', ['Geschichte']], ['Unbekanntes Fach', ['Musik']]] as Array<[string, string[]]>) {
      expect(sicher(eins(t('1', 'Triton', { fach: material }), { thema: 'Triton', fach })), `${fach}/${material}`).toBe(true);
    }
  });

  it('eine weit entfernte Bildungsstufe ist unsicher, die Nachbarstufe nicht', () => {
    const mit = (...bildungsstufe: string[]) => sicher(eins(t('1', 'Photosynthese', { bildungsstufe }), { thema: 'Photosynthese', bildungsstufe: 'primar' }));
    expect(mit('Sekundarstufe II')).toBe(false);
    expect(mit('Hochschule', 'Sekundarstufe II')).toBe(false);
    expect(mit('Sekundarstufe I')).toBe(true);
    expect(mit('Sekundarstufe II', 'Primarstufe')).toBe(true);
    expect(mit('Schule')).toBe(true);
  });

  it('ein einzelnes Themenwort nur im Schlagwort genügt erst mit Beschreibung und gleichem Fachbereich', () => {
    const rahmen = { thema: 'Reprise', fach: 'Musik' };
    const kw = (extra: Partial<PhasenmaterialTreffer>) => sicher(eins(t('1', 'Die Sonate', { schlagworte: ['Reprise'], ...extra }), rahmen));
    expect(kw({})).toBe(false);
    expect(kw({ fach: ['Musik'] })).toBe(false);
    expect(kw({ beschreibung: 'Aufbau mit Exposition und Reprise.' })).toBe(false);
    expect(kw({ fach: ['Musik'], beschreibung: 'Aufbau mit Exposition und Reprise.' })).toBe(true);
    expect(sicher(eins(t('1', 'Vulkanismus', { schlagworte: ['Lithosphäre', 'Asthenosphäre'] }), { thema: 'Lithosphäre und Asthenosphäre' }))).toBe(true);
  });

  it('ein gemeinsames Grundwort macht aus einem anderen Thema kein sicheres', () => {
    const titel = (thema: string, name: string, fach = '') => waehlePhasenmaterial(D, [phase('a', 'einzelarbeit-uebung')], { thema, fach }, { treffer: [t('1', name)] })[0].treffer.length === 1;
    for (const [thema, name] of [
      ['Erster Weltkrieg', 'Der Zweite Weltkrieg'],
      ['Ursachen, Verlauf und Folgen des Ersten Weltkriegs', 'Zweiter Weltkrieg: Ursachen, Verlauf, Folgen'],
      ['Französische Revolution', 'Die Industrielle Revolution'],
      ['Lineare Funktionen', 'Quadratische Funktionen'],
      ['Weimarer Republik', 'Römische Republik'],
      ['Dunkle Energie', 'Erneuerbare Energie'],
      ['Deutsche Einheit', 'Deutsche Kolonien in Afrika'],
      ['Wetter', 'Wettbewerb Jugend forscht'],
      ['Karten', 'Kartoffelanbau'],
      ['Daten', 'Soldaten im Krieg'],
      ['Recht', 'Rechtschreibung üben'],
      ['Mathe 7: Brüche', 'Mathematik: Satz des Pythagoras'],
      ['Mathematik 7: Brüche addieren', 'Mathematik für alle'],
      ['Bio: Die Zelle', 'Biologie der Vögel'],
      ['KI', 'Kinder und Medien'],
      ['Brüche addieren', 'Brüche multiplizieren']
    ]) expect(titel(thema, name), `${thema} ← ${name}`).toBe(false);
    for (const [thema, name] of [
      ['Erster Weltkrieg', 'Der Erste Weltkrieg im Überblick'],
      ['Französische Revolution', 'Ursachen der Französischen Revolution'],
      ['Lineare Funktionen', 'Eine lineare Funktion zeichnen'],
      ['Deutsche Einheit', 'Der Weg zur deutschen Einheit'],
      ['Wetter', 'Das Wetter'],
      ['Karten lesen', 'Eine Karte lesen'],
      ['Atome', 'Das Atom'],
      ['Vulkane', 'Vulkanausbruch auf Island'],
      ['Mathe 7: Brüche', 'Brüche vergleichen'],
      ['Doppelkonsonanten erkennen und schreiben', 'Übung zu Doppelkonsonanten'],
      ['Lesen', 'Lesen üben'],
      ['KI', 'Was ist KI?'],
      ['Die EU', 'Wie funktioniert die EU?']
    ]) expect(titel(thema, name), `${thema} ← ${name}`).toBe(true);
  });

  it('Sicheres steht vor Unsicherem, auch wenn dieses dem Thema näher ist', () => {
    const treffer = [t('fern', 'Photosynthese im Detail', { bildungsstufe: ['Hochschule'] }), t('nah', 'Photosynthese kurz')];
    const [r] = waehlePhasenmaterial(D, [phase('a', 'einzelarbeit-uebung')], { thema: 'Photosynthese im Detail', bildungsstufe: 'primar' }, { treffer });
    expect(ids([r])).toEqual([['nah']]);
    expect(r.alternativen.map((x) => x.id)).toEqual(['fern']);
  });
});
