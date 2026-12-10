import { istHilfe, type Baustein, type CatalogBundle, type fmt4 } from '@fmt/core';
import { belegZahlen, gradZeile } from './belege.js';
import { TEILGRUPPE_NAME } from './teilgruppenNamen.js';

/** Wert der Typisierung „Klasse“ für Großformen (Ablaufgerüst), wie ihn der Klasse-Filter im Katalog nutzt. */
export const KLASSE_GERUEST = 'klasse.geruest';

export type ArtId =
  | 'methoden'
  | 'belege'
  | 'grossformen'
  | 'hilfen'
  | 'ablaufmuster'
  | 'ansaetze'
  | 'teilgruppen'
  | 'facetten'
  | 'regeln';

/** Eine Art des Katalogs mit Zahl, Satz und Beispielen; die Zahlen kommen nur aus dem geladenen Bündel. */
export interface KatalogArt {
  id: ArtId;
  titel: string;
  pfad: string;
  satz: string;
  /** null, solange das Bündel lädt. */
  anzahl: number | null;
  /** Was die Zahl zählt („Evidenzaussagen“); mit Einheit lautet die Kennzahlenzeile „<Zahl> <Einheit> · <Zusatz>“. */
  einheit?: string;
  /** Prüfstand: wie viele der Einträge kuratiert sind. */
  geprueft?: { anzahl: number; von: number; text: string };
  zusatz?: string;
  beispiele: string[];
}

export interface KatalogArtenQuelle {
  bundle: CatalogBundle | null;
  muster: fmt4.MusterAnsicht | null;
  profile: fmt4.ProfilBuendel | null;
  /**
   * Ist die Methode eine Großform (Typisierung Gerüst)? Der Aufrufer entscheidet, woher das kommt. null, solange
   * diese Quelle lädt; dann steht auch bei den Großformen noch keine Zahl.
   */
  istGeruest: ((kennung: string) => boolean) | null;
  /** Zahl der Lernvoraussetzungen der Matrix; ohne Angabe steht sie nicht bei den Teilgruppen. */
  lernvoraussetzungen?: number;
}

const erste = (namen: Array<string | undefined>, n = 3): string[] => namen.filter((x): x is string => !!x).slice(0, n);

export function katalogArten(q: KatalogArtenQuelle): KatalogArt[] {
  const { bundle, muster, profile, istGeruest, lernvoraussetzungen } = q;
  const methoden: Baustein[] = bundle ? bundle.bausteine.filter((b) => !istHilfe(b)) : [];
  const hilfen: Baustein[] = bundle ? bundle.bausteine.filter(istHilfe) : [];
  const grossformen = istGeruest ? methoden.filter((b) => istGeruest(b.kennung)) : [];
  const kuratiert = methoden.filter((b) => b.status === 'kuratiert').length;
  const aktiv = muster ? muster.muster.filter((m) => m.status === 'aktiv').length : 0;
  const teilgruppen = bundle?.teilgruppen.merkmale ?? [];
  // Ältere Bündel aus dem Browser-Cache kennen die Listen noch nicht.
  const planungsregeln = bundle?.regeln ?? [];
  const pruefungen = bundle?.rules ?? [];
  const beleg = belegZahlen(bundle);

  const art = (id: ArtId, titel: string, satz: string, anzahl: number | null, beispiele: string[], rest: Partial<KatalogArt> = {}): KatalogArt => ({
    id,
    titel,
    pfad: `/katalog/${id}`,
    satz,
    anzahl,
    beispiele: anzahl === null ? [] : beispiele,
    ...rest
  });

  return [
    art('methoden', 'Methoden', 'Unterrichtsmethoden mit Ablauf, Eignung und Belegen', bundle ? methoden.length : null, erste(methoden.map((b) => b.name)), {
      geprueft: bundle ? { anzahl: kuratiert, von: methoden.length, text: `${kuratiert} von ${methoden.length} kuratiert` } : undefined
    }),
    art('belege', 'Quellen & Belege', 'Evidenzaussagen und Quellen, auf die sich die Einträge stützen', bundle ? beleg.aussagen : null, [], {
      einheit: 'Evidenzaussagen',
      zusatz: bundle ? gradZeile(beleg) : undefined
    }),
    art('grossformen', 'Großformen', 'Formen über mehrere Termine, etwa Projekt oder Flipped Classroom', bundle && istGeruest ? grossformen.length : null, erste(grossformen.map((b) => b.name))),
    art('hilfen', 'Hilfen', 'Begleiten eine Methode, etwa für Lernende mit Förderbedarf', bundle ? hilfen.length : null, erste(hilfen.map((b) => b.name))),
    art('ablaufmuster', 'Ablaufmuster', 'Phasenfolgen, nach denen der Baukasten plant', muster ? muster.muster.length : null, erste((muster?.muster ?? []).map((m) => m.label)), {
      zusatz: muster ? `${aktiv} aktiv, ${muster.muster.length - aktiv} Entwurf` : undefined
    }),
    art('ansaetze', 'Ansätze', 'Didaktische Orientierungen, Prinzipien und Rahmen', muster ? muster.ansaetze.length : null, erste((muster?.ansaetze ?? []).map((a) => a.name)), {
      zusatz: muster ? `${muster.arten.length} Arten` : undefined
    }),
    art('teilgruppen', 'Teilgruppen', 'Was sich für eine Teilgruppe ändert: Tausch oder Hilfe', bundle ? teilgruppen.length : null, erste(teilgruppen.map((m) => TEILGRUPPE_NAME[m.id] ?? m.id)), {
      einheit: 'Teilgruppen-Regeln',
      zusatz: bundle && lernvoraussetzungen !== undefined ? `${lernvoraussetzungen} Lernvoraussetzungen` : undefined
    }),
    art('facetten', 'Facetten', 'Die Facetten, mit denen jede Methode beschrieben ist', profile ? profile.facetten.length : null, erste((profile?.facetten ?? []).map((f) => f.label)), {
      zusatz: profile ? `in ${profile.wFelder.length} W-Feldern` : undefined
    }),
    art('regeln', 'Regeln', 'Regeln, nach denen der Baukasten Methoden zuordnet und Abläufe prüft', bundle ? planungsregeln.length + pruefungen.length : null, erste(planungsregeln.map((r) => r.name)), {
      einheit: 'Regeln',
      zusatz: bundle ? `${planungsregeln.length} Planungsregeln, ${pruefungen.length} Ablaufprüfungen` : undefined
    })
  ];
}
