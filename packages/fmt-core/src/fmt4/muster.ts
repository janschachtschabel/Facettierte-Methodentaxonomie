/**
 * Ablaufmuster (data/fmt4/ablaufmuster.json) und didaktische Ansätze (data/fmt4/ansatzregister.json) als Ansicht für die
 * Seite „Ablaufmuster und Ansätze“, REST und MCP. Reine Funktion ohne Dateizugriff; der Lader `ladeMusterRegister` liegt in
 * `laden.ts`. Ändert keine Daten: Klartext kommt aus den Vokabularen, Methodennamen aus dem Katalog.
 */

/** Rohdaten beider Register, so wie sie in data/fmt4 stehen (nur die gelesenen Felder). */
export interface MusterRegister {
  regeln: Record<string, unknown>;
  muster: Array<{
    id: string;
    label: string;
    status: string;
    kette_2_1?: string | null;
    zielart?: string[];
    ansatz?: string[];
    ereignisse: Array<{
      id: string;
      label: string;
      funktionen?: string[];
      erzeugt?: string;
      rolle?: string;
      zeitanteil?: number;
      pflicht?: boolean;
      wissensart?: string[];
      methoden?: string[];
    }>;
    nachweis?: { ereignis?: string; luecke?: string; begruendung?: string; stand?: string };
    soll_4_0?: string[];
    varianten?: string[];
  }>;
  arten: Record<string, string>;
  ansaetze: Array<{
    id: string;
    name: string;
    bereich: string;
    art: string;
    muster?: string[];
    methoden?: string[];
    beschreibung?: string;
    kennzeichen?: string[];
  }>;
}

export interface MusterKontext {
  /** Klartext eines Codes aus einem Schema von data/vocab.json (zielart, lernfunktion, lernzustand, ansatz). */
  label(schema: string, code: string): string | undefined;
  /** Name einer Methode im Katalog; undefined, wenn die Kennung dort fehlt (dann wird sie weggelassen). */
  methodeName(kennung: string): string | undefined;
}

export interface Begriff {
  id: string;
  label: string;
}
export interface MethodeVerweis {
  kennung: string;
  name: string;
}

export interface MusterSchritt {
  id: string;
  label: string;
  funktionen: Begriff[];
  erzeugt?: Begriff;
  /** Hauptschritt, Randschritt oder Sicherung. */
  rolle?: string;
  /** Anteil an der Zeit in Prozent. */
  zeitanteil: number;
  pflicht: boolean;
  wissensarten: string[];
  /** In diesem Schritt zeigt sich der Lernerfolg. */
  nachweis: boolean;
  beispielmethoden: MethodeVerweis[];
}

export interface AblaufmusterAnsicht {
  id: string;
  label: string;
  status: 'aktiv' | 'entwurf';
  /** Nutzt der Baukasten das Muster heute? */
  imBaukasten: boolean;
  /** Kennung der Kette im Baukasten (Zieltyp), nur bei aktiven Mustern. */
  kette?: string;
  zielarten: Begriff[];
  schritte: MusterSchritt[];
  /** Kein Schritt, in dem sich der Lernerfolg zeigt. */
  nachweisLuecke: boolean;
  /** Warum sich der Lernerfolg im Nachweisschritt zeigt; nachgetragen: regelbasiert ergänzt, noch nicht fachlich geprüft. */
  nachweisBegruendung?: string;
  nachweisNachgetragen?: boolean;
  varianten: string[];
  /** Beim Umbau des Planers vorgesehene Änderungen. */
  geplant: string[];
  /** Ansatzwerte des Katalogfilters. */
  katalogAnsaetze: Begriff[];
  /** Ansätze des Registers, die dieses Muster nennen. */
  ansaetze: Array<Begriff & { art: string }>;
}

export interface AnsatzAnsicht {
  id: string;
  name: string;
  bereich: string;
  art: string;
  artLabel: string;
  /** Kurzbeschreibung in ein bis zwei Sätzen (Entwurf, fachlich ungeprüft); fehlt sie, gibt es keine. */
  beschreibung?: string;
  /** Drei Kennzeichen, an denen man den Ansatz im Unterricht erkennt (Entwurf, fachlich ungeprüft). */
  kennzeichen: string[];
  muster: Array<{ id: string; label: string; imBaukasten: boolean }>;
  methoden: MethodeVerweis[];
}

export interface MusterAnsicht {
  /** Allgemeine Regeln aller Muster als Sätze. */
  regeln: string[];
  muster: AblaufmusterAnsicht[];
  ansaetze: AnsatzAnsicht[];
  /** Arten der Ansätze in fester Reihenfolge. */
  arten: Begriff[];
}

const ROLLE: Record<string, string> = { haupt: 'Hauptschritt', rand: 'Randschritt', sicherung: 'Sicherung' };
const WISSENSART: Record<string, string> = {
  fakten: 'Fakten',
  konzepte: 'Konzepte',
  prozeduren: 'Prozeduren',
  psychomotorik: 'Psychomotorik',
  einstellungen: 'Einstellungen'
};

export function musterAnsicht(reg: MusterRegister, k: MusterKontext): MusterAnsicht {
  const begriff = (schema: string) => (code: string): Begriff => ({ id: code, label: k.label(schema, code) ?? code });
  const methoden = (ks: string[] | undefined): MethodeVerweis[] =>
    (ks ?? []).flatMap((kennung) => {
      const name = k.methodeName(kennung);
      return name ? [{ kennung, name }] : [];
    });
  const artLabel = (art: string) => reg.arten[art] ?? art;

  const muster: AblaufmusterAnsicht[] = reg.muster.map((m) => {
    const aktiv = m.status === 'aktiv' && Boolean(m.kette_2_1);
    const nachweisId = m.nachweis?.ereignis;
    return {
      id: m.id,
      label: m.label,
      status: m.status === 'aktiv' ? 'aktiv' : 'entwurf',
      imBaukasten: aktiv,
      ...(aktiv ? { kette: m.kette_2_1 as string } : {}),
      zielarten: (m.zielart ?? []).map(begriff('zielart')),
      schritte: m.ereignisse.map((e) => ({
        id: e.id,
        label: e.label,
        funktionen: (e.funktionen ?? []).map(begriff('lernfunktion')),
        ...(e.erzeugt ? { erzeugt: begriff('lernzustand')(e.erzeugt) } : {}),
        ...(e.rolle ? { rolle: ROLLE[e.rolle] ?? e.rolle } : {}),
        zeitanteil: e.zeitanteil ?? 0,
        pflicht: e.pflicht !== false,
        wissensarten: (e.wissensart ?? []).map((w) => WISSENSART[w] ?? w),
        nachweis: e.id === nachweisId,
        beispielmethoden: methoden(e.methoden)
      })),
      nachweisLuecke: !nachweisId,
      ...(m.nachweis?.begruendung ? { nachweisBegruendung: m.nachweis.begruendung } : {}),
      ...(m.nachweis?.stand?.startsWith('regelbasiert') ? { nachweisNachgetragen: true } : {}),
      varianten: m.varianten ?? [],
      geplant: m.soll_4_0 ?? [],
      katalogAnsaetze: (m.ansatz ?? []).map(begriff('ansatz')),
      ansaetze: reg.ansaetze.filter((a) => (a.muster ?? []).includes(m.id)).map((a) => ({ id: a.id, label: a.name, art: artLabel(a.art) }))
    };
  });

  const musterVon = new Map(muster.map((m) => [m.id, m]));
  const ansaetze: AnsatzAnsicht[] = reg.ansaetze.map((a) => ({
    id: a.id,
    name: a.name,
    bereich: a.bereich,
    art: a.art,
    artLabel: artLabel(a.art),
    ...(a.beschreibung ? { beschreibung: a.beschreibung } : {}),
    kennzeichen: a.kennzeichen ?? [],
    muster: (a.muster ?? []).flatMap((id) => {
      const m = musterVon.get(id);
      return m ? [{ id, label: m.label, imBaukasten: m.imBaukasten }] : [];
    }),
    methoden: methoden(a.methoden)
  }));

  const regeln = Object.values(reg.regeln).filter((r): r is string => typeof r === 'string');
  return { regeln, muster, ansaetze, arten: Object.entries(reg.arten).map(([id, label]) => ({ id, label })) };
}
