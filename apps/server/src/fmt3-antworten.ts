import { fmt3 } from '@fmt/core';
import type { Fmt3Store } from './catalog-store.js';

/**
 * Antwortbausteine für die MCP-Werkzeuge von FMT 3.0 (D6): kompakte Suchantwort, Eingabevertrag, Merkmale, Methode im
 * Klartext. Alle Texte zu Klassen, Ursachen, Datengrundlage und Rückfragen kommen wörtlich aus ui_texte_3.1.json.
 */

const OPERATOR: Record<string, string> = { ne: 'nicht', eq: 'gleich', ge: 'mindestens', le: 'höchstens', contains: 'enthält' };
const WERT_KLARTEXT: Record<string, string> = { none: 'kein Vorwissen', solid: 'solides Vorwissen', primar: 'Primarstufe' };
const GELTUNG_KLARTEXT: Record<string, string> = { 'phase:zuhause': 'Zeitfenster zu Hause', 'phase:praesenz': 'Zeitfenster in Präsenz' };

const schluesselName = fmt3.merkmalKlartext;

type Ui = fmt3.UiTexte;
type Eintrag = fmt3.Fmt3Listeneintrag;

function wertText(f3: Fmt3Store, wert: unknown): string {
  if (Array.isArray(wert)) return wert.map((w) => wertText(f3, w)).join(', ');
  if (typeof wert === 'string') return WERT_KLARTEXT[wert] ?? (/^[a-z]+\.[a-z_]+$/.test(wert) ? fmt3.begriffLabel(wert, f3.data) : wert);
  return JSON.stringify(wert);
}

/** Die Angabe der Anfrage, aus der eine Anforderung der Anfrage stammt („kategorie: wert“), sonst das Merkmal. */
function wunschText(f3: Fmt3Store, e: Eintrag, anforderung: string): string {
  const schritt = e.entscheidungsnachweis.find((s) => s.ziele.includes(anforderung));
  if (schritt) return `${schritt.kategorie}: ${wertText(f3, schritt.wert)}`;
  const n = e.nachweise.find((x) => x.anforderung === anforderung);
  return n ? schluesselName(n.merkmal) : anforderung;
}

/** Bedingung des Methodenkatalogs im Klartext, z. B. „Stufe oder Bildungsbereich: nicht Primarstufe“. */
function katalogHinweis(f3: Fmt3Store, e: Eintrag, anforderung: string): string {
  const r = f3.bedingungen.get(anforderung);
  if (!r) {
    const n = e.nachweise.find((x) => x.anforderung === anforderung);
    return n ? schluesselName(n.merkmal) : anforderung;
  }
  return `${schluesselName(r.key)}: ${OPERATOR[r.operator] ?? r.operator} ${wertText(f3, r.expected)}`.replace(' gleich ', ' ');
}

const vorlage = (text: string, werte: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, k: string) => werte[k] ?? `{${k}}`);

/**
 * Die Angabe der Anfrage, die eine Anforderung stellt oder in ihre Prüfung eingeht („kategorie: wert“), sonst undefined.
 * Grundlage ist der Entscheidungsnachweis des Kerns (Ziele und Befunde je Angabe).
 */
function angabeZu(f3: Fmt3Store, e: Eintrag, id: string): string | undefined {
  const schritt = e.entscheidungsnachweis.find((s) => s.ziele.includes(id) || s.befunde.some((b) => b.befund === id));
  return schritt ? `${schritt.kategorie}: ${wertText(f3, schritt.wert)}` : undefined;
}

/**
 * Offene Punkte eines Eintrags im Klartext. Hat die Anfrage die Angabe gemacht, ist der Punkt offen, weil die
 * Katalogangabe der Methode ungeprüft ist oder fehlt: „Noch offen: …“ mit der Angabe, keine Rückfrage. Nur wenn die
 * Angabe fehlt, steht der Rückfragetext je Merkmal aus ui_texte (wie naechste_frage, die nur Ungenanntes erfragt).
 */
function offenText(f3: Fmt3Store, ui: Ui, e: Eintrag): string[] {
  const texte = e.offen.map((id) => {
    const n = e.nachweise.find((x) => x.anforderung === id);
    const merkmal = n?.merkmal ?? id;
    const angabe = angabeZu(f3, e, id);
    const gegeben = angabe !== undefined || n?.herkunft === 'request' || (n?.fakt_quelle ?? []).some((q) => q.startsWith('scenario:'));
    if (gegeben) {
      const zusatz = angabe !== undefined ? `Angabe der Anfrage ${angabe}; ` : '';
      // Bei einer Anforderung der Anfrage zeigt fakt_quelle, ob der Katalog zur Methode überhaupt eine Angabe trägt.
      // Bei einer verlangten Tätigkeit zählt der Wert: Nennt der Katalog nur andere Tätigkeiten, steht das da.
      const andere = n?.merkmal === 'actions' && taetigkeitImKatalog(f3, e).some((b) => b.stand === 'andere' && angabe?.startsWith(`${b.kategorie}: `));
      const stand =
        n?.herkunft !== 'request' ? 'ist ungeprüft oder fehlt' : andere ? 'nennt eine andere Tätigkeit und ist ungeprüft' : n.fakt_quelle?.length ? 'ist ungeprüft' : 'fehlt';
      return vorlage(ui.ursachen.offen.vorlage, { bedingung: `${schluesselName(merkmal)} (${zusatz}die Katalogangabe der Methode ${stand})` });
    }
    // Eine Bedingung mit Geltung (z. B. Zeitfenster zu Hause) fragt nicht nach der allgemeinen Angabe, die ui_texte erfragt.
    const geltung = Object.values(f3.bedingungen.get(id)?.scope ?? {}).filter((g): g is string => typeof g === 'string');
    if (geltung.length) {
      return vorlage(ui.ursachen.offen.vorlage, { bedingung: `${schluesselName(merkmal)} (Geltung: ${geltung.map((g) => GELTUNG_KLARTEXT[g] ?? g).join(', ')})` });
    }
    return ui.rueckfragen[merkmal] ?? vorlage(ui.ursachen.offen.vorlage, { bedingung: schluesselName(merkmal) });
  });
  return [...new Set(texte)];
}

/** Vorbehalte nach Ursache (Wunsch nicht erfüllt, Hinweis aus dem Methodenkatalog, Wunsch nicht belegt). */
function vorbehalte(f3: Fmt3Store, ui: Ui, e: Eintrag) {
  const u = ui.ursachen;
  return [
    ...e.praeferenzkonflikte.map((id) => ({ ursache: u.praeferenzkonflikte.label, text: vorlage(u.praeferenzkonflikte.vorlage, { wunsch: wunschText(f3, e, id) }) })),
    ...e.katalogvorbehalte.map((id) => ({ ursache: u.katalogvorbehalte.label, text: vorlage(u.katalogvorbehalte.vorlage, { hinweis: katalogHinweis(f3, e, id) }) })),
    ...e.wuensche_unbelegt.map((id) => ({ ursache: u.wuensche_unbelegt.label, text: vorlage(u.wuensche_unbelegt.vorlage, { wunsch: wunschText(f3, e, id) }) }))
  ];
}

/** Stand einer verlangten Tätigkeit im Katalog: genannt, nur andere Tätigkeiten genannt, oder keine anwendbare Angabe. */
export type TaetigkeitStand = 'genannt' | 'andere' | 'keine_angabe';
export interface TaetigkeitBefund {
  kategorie: string;
  verlangt: string;
  stand: TaetigkeitStand;
  /** Tätigkeiten, die der Katalog für die Variante nennt (ungeprüft). */
  katalog: string[];
}

/**
 * Je verlangter Tätigkeit der Lernenden (handlung, handlung2, handlung_zuhause): Nennt der Katalog für diese Variante
 * genau diese Tätigkeit? Verglichen wird der Wert, nicht das bloße Vorhandensein einer Angabe. `fakt_quelle` des
 * Nachweises zeigt, ob überhaupt eine für die Anforderung geltende Katalogangabe vorliegt (zu Hause meist keine).
 * Ohne verlangte Tätigkeit: leere Liste.
 */
export function taetigkeitImKatalog(f3: Fmt3Store, e: Eintrag): TaetigkeitBefund[] {
  const fakten = (f3.variantenById.get(e.variant_id)?.variante.facts ?? []).filter((f) => f.key === 'actions');
  const katalog = [
    ...new Set(
      fakten.flatMap((f) => (Array.isArray(f.value) ? f.value : [])).flatMap((w) => {
        const a = (w as { actor?: unknown; action?: unknown } | null) ?? {};
        return a.actor === 'learners' && typeof a.action === 'string' ? [a.action] : [];
      })
    )
  ];
  return e.entscheidungsnachweis
    .filter((s) => s.kategorie.startsWith('handlung') && typeof s.wert === 'string')
    .flatMap((s) => {
      const n = e.nachweise.find((x) => s.ziele.includes(x.anforderung) && x.merkmal === 'actions' && x.herkunft === 'request');
      if (!n) return [];
      const anwendbar = (n.fakt_quelle ?? []).length > 0;
      const stand: TaetigkeitStand = !anwendbar ? 'keine_angabe' : katalog.includes(s.wert as string) ? 'genannt' : 'andere';
      return [{ kategorie: s.kategorie, verlangt: s.wert as string, stand, katalog: anwendbar ? katalog : [] }];
    });
}

const TAETIGKEIT_ORT: Record<string, string> = { handlung_zuhause: ' (zu Hause)' };

export const TAETIGKEIT_TEXTE = {
  genannt: (t: string) => `Verlangt ${t}: Der Katalog nennt diese Tätigkeit für die Methode (ungeprüfte Angabe).`,
  andere: (t: string, katalog: string) =>
    `Verlangt ${t}: Der Katalog nennt sie für die Methode nicht; er nennt ${katalog} (ungeprüfte Angabe).`,
  keine_angabe: (t: string) => `Verlangt ${t}: Der Katalog trägt dazu für die Methode keine Angabe.`,
  ohneBezug: 'Der Platz in der Liste sagt nichts über die Tätigkeit.',
  abdeckung: (alle: number, teil: number, gesamt: number, mehrere: boolean) =>
    `Nur für ${alle} von ${gesamt} Einträgen nennt der Katalog ${mehrere ? 'alle verlangten Tätigkeiten' : 'die verlangte Tätigkeit'} (ungeprüft)` +
    (mehrere ? `, für ${teil} weitere einen Teil davon` : '') +
    `; erkennbar am Feld taetigkeit. Alle übrigen sind nach Durchführbarkeit und Vorbereitungszeit gereiht, nicht nach der Tätigkeit. Für Ideen nach Stichwort: absicht "suche" mit text.`
} as const;

/** Satz je verlangter Tätigkeit; nennt der Katalog keine davon, folgt der Hinweis zum Listenplatz. */
function taetigkeitText(f3: Fmt3Store, befunde: TaetigkeitBefund[]): string {
  const saetze = befunde.map((b) => {
    const t = `${wertText(f3, b.verlangt)}${TAETIGKEIT_ORT[b.kategorie] ?? ''}`;
    if (b.stand === 'genannt') return TAETIGKEIT_TEXTE.genannt(t);
    if (b.stand === 'andere') return TAETIGKEIT_TEXTE.andere(t, wertText(f3, b.katalog));
    return TAETIGKEIT_TEXTE.keine_angabe(t);
  });
  if (!befunde.some((b) => b.stand === 'genannt')) saetze.push(TAETIGKEIT_TEXTE.ohneBezug);
  return saetze.join(' ');
}

/** Kompakte Antwort der Methodensuche für search_methods im modus lernhandlung (die ersten `limit` Einträge). */
export function fmt3SucheKompakt(f3: Fmt3Store, antwort: fmt3.Fmt3Antwort32, limit: number) {
  const ui = f3.data.uiTexte;
  const hinweise = fmt3.fmt3KiHinweise(f3.alleUngeprueft);
  const schicht32 = { quittung_3_2: antwort.quittung_3_2, ...(antwort.rueckfragen.length ? { rueckfragen: antwort.rueckfragen } : {}) };
  if (antwort.ergebnis === 'rueckfrage') {
    return { ergebnis: antwort.ergebnis, frage: antwort.frage, anfrage: antwort.anfrage, ...schicht32, hinweise };
  }
  const befunde = antwort.liste.map((e) => taetigkeitImKatalog(f3, e));
  const mitFrage = befunde.filter((b) => b.length);
  const abdeckung = mitFrage.length
    ? TAETIGKEIT_TEXTE.abdeckung(
        mitFrage.filter((b) => b.every((x) => x.stand === 'genannt')).length,
        mitFrage.filter((b) => b.some((x) => x.stand === 'genannt') && !b.every((x) => x.stand === 'genannt')).length,
        antwort.liste.length,
        mitFrage.some((b) => b.length > 1)
      )
    : undefined;
  return {
    ergebnis: antwort.ergebnis,
    anfrage: antwort.anfrage,
    hinweise,
    naechste_frage: antwort.naechste_frage,
    zusagegrenzen: antwort.zusagegrenzen,
    katalogstand: { modus: antwort.katalogstand.modus, varianten: antwort.katalogstand.varianten },
    ...schicht32,
    gleichstand_spitze: antwort.gleichstand_spitze,
    ...(antwort.hinweis_gleichstand ? { hinweis_gleichstand: antwort.hinweis_gleichstand } : {}),
    liste_gesamt: antwort.liste.length,
    ...(abdeckung ? { katalogabdeckung: abdeckung } : {}),
    liste: antwort.liste.slice(0, limit).map((e, i) => {
      const v = f3.variantenById.get(e.variant_id);
      const klasse = ui.klassen[e.klasse];
      const r = e as typeof e & { platz?: number; gleichrang?: number };
      return {
        kennung: e.variant_id,
        methode: e.variant_id.split(':')[0],
        platz: r.platz,
        ...(r.gleichrang && r.gleichrang > 1 ? { gleichrang: r.gleichrang } : {}),
        name: v?.methode.name ?? e.variant_id,
        ...(v && v.variante.label !== v.methode.name ? { variante: v.variante.label } : {}),
        klasse: { name: e.klasse, label: klasse?.label ?? e.klasse, erklaerung: klasse?.erklaerung ?? '' },
        datengrundlage: ui.datengrundlage[e.datengrundlage] ?? e.datengrundlage,
        ...(befunde[i].length ? { taetigkeit: taetigkeitText(f3, befunde[i]) } : {}),
        offen: offenText(f3, ui, e),
        vorbehalte: vorbehalte(f3, ui, e)
      };
    })
  };
}

/**
 * Neutrale Meldung für Fehler, die nicht an der Eingabe liegen (REST 500, MCP isError). Ihr Text verrät keine internen
 * Details (Kurationsaussage, Pfade, Prüferzeilen); die liegen nur im Log.
 */
export function fmt3InterneMeldung(e: unknown): string {
  if (e instanceof fmt3.Fmt3KurationFehler) return 'Die Kurationsdaten des Katalogs sind fehlerhaft; die Suche ist derzeit nicht möglich. Der Fehler ist protokolliert.';
  if (e instanceof fmt3.Fmt3PrueferFehler) return 'Die Prüfung der Anfrage ist intern fehlgeschlagen; die Anfrage selbst ist gültig. Der Fehler ist protokolliert.';
  return 'Die Anfrage konnte wegen eines internen Fehlers nicht bearbeitet werden. Der Fehler ist protokolliert.';
}

/** Eingabevertrag für describe_vocabulary (feld suchvertrag): Kategorien mit Typ, Werten, Hinweis; Lernhandlungen mit Label und Definition. */
export function fmt3Vertrag(f3: Fmt3Store) {
  const v = f3.data.eingabevertrag;
  const actions = f3.data.vokabulare.find((x) => x.id === 'actions');
  return {
    version: v.version,
    zweck: v.zweck,
    grundsaetze: v.grundsaetze,
    form: '{ id, text?, absicht?, angaben: { kategorie: wert, … } }; id: 1–80 Zeichen aus A–Z a–z 0–9 . _ : -; text höchstens 4000 Zeichen; unbekannte Felder und Kategorien sind Eingabefehler.',
    absicht: v.absicht,
    kategorien: Object.fromEntries(
      Object.entries(v.kategorien).map(([k, c]) => [
        k,
        {
          typ: c.typ,
          ...(c.werte !== undefined ? { werte: c.werte } : {}),
          ...(c.min !== undefined ? { min: c.min } : {}),
          ...(c.max !== undefined ? { max: c.max } : {}),
          ...(c.einheit !== undefined ? { einheit: c.einheit } : {}),
          ...(c.muster !== undefined ? { muster: c.muster } : {}),
          ...(c.hinweis ? { hinweis: c.hinweis } : {})
        }
      ])
    ),
    widersprueche: v.widersprueche,
    lernhandlungen: (actions?.terms ?? []).map((t) => ({ id: t.id, label: t.pref_label_de, definition: t.definition_de })),
    beispiel: f3.data.beispiele[0]?.eingabe,
    ergaenzung_3_2: ergaenzungKompakt(f3)
  };
}

const VERBINDLICHKEIT_TEXT: Record<string, string> = {
  bedingung: 'muss erfüllt sein (Prüfung wie Vertrag 3.0)',
  wunsch: 'wäre schön: wird nicht geprüft, reiht Methoden mit belegtem Wert nach vorn',
  kontext: 'weitergegeben, nicht geprüft',
  rueckfrage: 'unklar: wird nicht geprüft, die Antwort fragt nach (rueckfragen)'
};

function verbindlichkeitTeil() {
  return {
    werte: Object.fromEntries(fmt3.FMT3_VERBINDLICHKEITEN.map((w) => [w, VERBINDLICHKEIT_TEXT[w] ?? w])),
    standard: { ...fmt3.FMT3_VERBINDLICHKEIT_STANDARD, sonst: 'bedingung' },
    wunsch_moeglich: fmt3.FMT3_WUNSCH_MOEGLICH
  };
}

/** Kurzfassung der Ergänzung 3.2 für den Suchvertrag: neue Kategorien, neue Werte, Verbindlichkeit, Gleichstand. */
function ergaenzungKompakt(f3: Fmt3Store) {
  const e = f3.data.suche32?.vertragErgaenzung as { kategorien?: Record<string, Record<string, unknown>>; rangfolge?: { gleichstand?: string } } | undefined;
  const k = e?.kategorien ?? {};
  return {
    form: '{ id, text?, absicht?, angaben: { …, lernort?, zweck? }, verbindlichkeit?: { kategorie: bedingung | wunsch | kontext | rueckfrage } }',
    lernort: { werte: Object.keys(fmt3.FMT3_LERNORTE), hinweis: 'Ortsprofil: setzt raum (und je nach Ort geraete, netz, teilnahme_ort, wenn nicht genannt)' },
    zweck: { werte: Object.keys(fmt3.FMT3_ZWECKE), hinweis: 'wirkt auf die Rangfolge; diagnose setzt zusätzlich nachweis_zweck diagnose als Bedingung (dann nachweis_zweck nicht selbst angeben)' },
    feine_handlungen: { ...fmt3.FMT3_FEINE_HANDLUNGEN, hinweis: 'geprüft als die bisherige Handlung, Rangfolge bevorzugt Methoden mit der feinen Handlung' },
    neue_werte: Object.fromEntries(
      Object.entries(k)
        .filter(([, v]) => Array.isArray(v.neue_werte))
        .map(([n, v]) => [n, v.neue_werte])
    ),
    verbindlichkeit: verbindlichkeitTeil(),
    gleichstand: e?.rangfolge?.gleichstand ?? ''
  };
}

/** GET /api/v3/vertrag/ergaenzung: die gelieferte Ergänzung 3.2 und die Verbindlichkeit der Suchschicht. */
export function fmt3VertragErgaenzung(f3: Fmt3Store) {
  return { ...(f3.data.suche32?.vertragErgaenzung ?? {}), suche_version: fmt3.SUCHE32_VERSION, verbindlichkeit: verbindlichkeitTeil() };
}

/** Merkmale kompakt (optional gefiltert nach Sicht oder Kennung); nur noch REST /api/v3. */
export function fmt3Merkmale(f3: Fmt3Store, filter: { sicht?: string; id?: string }) {
  const zuordnung = new Map(f3.data.sichten.assignments.map((z) => [z.attribute_id, z]));
  const views = f3.data.sichten.views as Record<string, { label: string; w: string[] }>;
  const merkmale = f3.data.merkmale
    .filter((m) => !filter.id || m.id === filter.id)
    .filter((m) => !filter.sicht || zuordnung.get(m.id)?.default_view === filter.sicht)
    .map((m) => {
      const z = zuordnung.get(m.id);
      const s = z ? views[z.default_view] : undefined;
      return {
        id: m.id,
        label: m.label_de,
        sicht: z ? { id: z.default_view, label: s?.label ?? z.default_view } : null,
        ...(z?.additional_views.length ? { weitere_sichten: z.additional_views } : {}),
        w_fragen: s?.w ?? [],
        traeger: m.subject_types,
        definition: m.definition_de,
        ...(m.value_type?.vocabulary_id ? { vokabular: m.value_type.vocabulary_id } : {})
      };
    });
  return {
    sichten: fmt3.SICHT_REIHENFOLGE.map((id) => ({ id, label: views[id].label, w: views[id].w })),
    merkmale
  };
}

/** Ein Vokabular kompakt (describe_vocabulary für Vokabulare, die das Register noch nicht führt). */
export function fmt3Vokabular(f3: Fmt3Store, id: string) {
  const v = f3.data.vokabulare.find((x) => x.id === id);
  if (!v) return null;
  return {
    id: v.id,
    label: v.label_de,
    ...(v.notes_de ? { hinweis: v.notes_de } : {}),
    begriffe: v.terms.map((t) => ({ id: t.id, label: t.pref_label_de, definition: t.definition_de }))
  };
}

const ALLE_UNGEPRUEFT =
  'Alle Aussagen sind ungeprüft (Prüfstand „ungeprüft“ oder „Vorschlag“); sie sind Katalogangaben vor der Kuration, keine Aussage über Lernwirksamkeit.';
const TEILS_GEPRUEFT = 'Die Aussagen sind nur zum Teil geprüft; der Prüfstand steht bei jeder Aussage. Keine Aussage über Lernwirksamkeit.';

/** Hinweis, wenn eine frühere Kennung angefragt wurde (REST GET /api/v3/methoden/:kennung und MCP get_methods gleich). */
export function fmt3KennungHinweis(m: fmt3.Methode3, angefragt: string): { angefragt?: string; hinweis_kennung?: string } {
  return angefragt !== m.kennung ? { angefragt, hinweis_kennung: `„${angefragt}“ ist in „${m.kennung}“ aufgegangen oder umbenannt.` } : {};
}

/** Die 3.0-Aussagen einer Methode im Klartext, nach Sichten gruppiert (REST; MCP get_methods nimmt daraus den Prüfstand). */
export function fmt3Methode(f3: Fmt3Store, m: fmt3.Methode3, angefragt: string) {
  const d = f3.data;
  return {
    kennung: m.kennung,
    ...fmt3KennungHinweis(m, angefragt),
    name: m.name,
    alternativnamen: m.alternativnamen,
    kurzbeschreibung: m.kurzbeschreibung,
    suchfaehig: { wert: m.suchfaehig, text: fmt3.suchfaehigKlartext(m.suchfaehig), hinweis: 'Feld aus der Datenbank 3.0, veraltet; den Stand der Lernhandlung nach 3.2.7 nennt suchstand.' },
    // Stand der Lernhandlung nach den Aussagen 3.2.7 (das gelieferte Feld suchfaehig stammt aus 3.0).
    suchstand: { wert: fmt3.suchstand(m), text: fmt3.suchstandKlartext(fmt3.suchstand(m)) },
    lernhandlungen: fmt3.lernhandlungen(m).map((l) => ({ id: l.handlung, label: fmt3.begriffLabel(l.handlung, d), status: l.status })),
    ...(d.typisierung?.methoden[m.kennung] ? { typisierung: typisierungKlartext(d.typisierung, d.typisierung.methoden[m.kennung]) } : {}),
    // Aus den Daten der Methode abgeleitet: „alle ungeprüft“ nur, solange keine ihrer Angaben geprüft ist.
    hinweis: fmt3.methodeAlleUngeprueft(m, d.kuratiert) ? ALLE_UNGEPRUEFT : TEILS_GEPRUEFT,
    sichten: fmt3.aussagenNachSicht(m, d).map((s) => ({
      sicht: s.sicht,
      label: s.label,
      w: s.w,
      merkmale: s.merkmale.map((mm) => ({
        id: mm.id,
        label: mm.label,
        aussagen: mm.aussagen.map((a) => ({
          wert: fmt3.wertKlartext(a, d),
          rolle: fmt3.rolleKlartext(a.rolle),
          ...(a.kraft ? { kraft: fmt3.kraftKlartext(a.kraft) } : {}),
          pruefstand: a.status === 'vorschlag' ? 'Vorschlag, ungeprüft' : fmt3.reviewKlartext(a.review),
          herkunft: fmt3.statusKlartext(a.status),
          ...(a.hinweis ? { hinweis: a.hinweis } : {})
        }))
      }))
    })),
    kuration_offen: m.kuration_offen,
    ...(m.evidenz.length
      ? { evidenz: m.evidenz.map((e) => ({ grad: e.grad, befund: e.befund, geltung: e.geltung, richtung_vorschlag: e.richtung_vorschlag, pruefstand: fmt3.reviewKlartext(e.review) })) }
      : {})
  };
}

/** Hinweis zur Typisierung 3.2.9 in jeder Antwort, die sie nennt. */
export const TYPISIERUNG_HINWEIS =
  'Typisierung der Planungsinstrumente 3.2.9: Vorschlag einer KI, von keiner Fachperson geprüft. Sie dient Anzeige und Filter und ändert die Rangfolge der Suche nicht.';

/** Typisierung einer Methode mit Bezeichnungen: Art, Einsatzzwecke (der erste ist der Hauptzweck), Ebene, Ansatz. */
export function typisierungKlartext(t: fmt3.TypisierungDaten, e: fmt3.Typisierung3) {
  const mit = (id: string) => ({ id, label: fmt3.typLabel(t, id) });
  return {
    klasse: mit(e.klasse),
    zwecke: e.zwecke.map((z) => ({ ...mit(z), gruende: e.zweck_gruende[z] ?? [] })),
    zweck_quelle: e.zweck_quelle,
    ebene: mit(e.ebene),
    ...(e.ansatz ? { ansatz: mit(e.ansatz) } : {}),
    review: e.review,
    hinweis: TYPISIERUNG_HINWEIS
  };
}

/**
 * Typisierung 3.2.9 für REST GET /api/typisierung: Bezeichnung, Entscheidungsregel, Vokabulare und die Zuordnung der
 * angezeigten Methoden, auf Wunsch gefiltert (ein Zweck trifft in jeder Position). Unbekannte Filterwerte sind ein Fehler.
 */
export type TypisierungFehler =
  | { art: 'fehlt' }
  | { art: 'wert'; fehler: 'EingabeFehler'; meldung: string; kategorie: fmt3.TypFilterFeld; erlaubt: string[] };

export function fmt3Typisierung(f3: Fmt3Store, filter: fmt3.TypFilter): TypisierungFehler | Record<string, unknown> {
  const t = f3.data.typisierung;
  if (!t) return { art: 'fehlt' };
  for (const feld of ['klasse', 'zweck', 'ebene'] as const) {
    const w = filter[feld];
    const erlaubt = fmt3.typWerte(t, feld).map((b) => b.id);
    if (w && !erlaubt.includes(w)) return { art: 'wert', fehler: 'EingabeFehler', meldung: `Unbekannter Wert „${w}“ für ${feld}.`, kategorie: feld, erlaubt };
  }
  // Nur Methoden mit Typisierung: eine neue Methode ohne Eintrag fehlt hier, statt die Antwort scheitern zu lassen.
  const methoden = f3.data.methoden.flatMap((m) => {
    const e = t.methoden[m.kennung];
    return !m.aufgegangenIn && e && fmt3.passtZuTypFilter(e, filter) ? [{ kennung: m.kennung, name: m.name, ...typisierungKlartext(t, e) }] : [];
  });
  return {
    version: t.version,
    stand: t.stand,
    review: t.review,
    hinweis: TYPISIERUNG_HINWEIS,
    bezeichnung: t.label_de,
    synonyme: t.alt_labels_de,
    entscheidungsregel: t.entscheidungsregel,
    felder: t.felder,
    vokabulare: t.vokabulare,
    filter,
    anzahl: methoden.length,
    methoden
  };
}
