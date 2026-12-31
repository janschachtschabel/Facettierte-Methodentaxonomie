import { Klappe, oeffneZiel } from '../components/Klappe.js';
import { useEffect, useMemo, type ReactNode } from 'react';
import { suchkern } from '@fmt/core';
import { useSuchdaten } from '../data/SuchdatenContext.js';
import { useProfile } from '../data/ProfileContext.js';
import { useCatalog } from '../data/CatalogContext.js';
import { VertraegeGrafik, type VertraegeDaten } from '../components/suchkern/grafik/VertraegeGrafik.js';
import { ZusageklasseGrafik, type ZusageklasseDaten } from '../components/suchkern/grafik/ZusageklasseGrafik.js';
import { DifferenzierungGrafik, type DifferenzierungDaten } from '../components/suchkern/grafik/DifferenzierungGrafik.js';
import { SuchfaehigkeitBalken } from '../components/suchkern/grafik/BestandGrafik.js';
import { GesamtbildGrafik } from '../components/suchkern/grafik/GesamtbildGrafik.js';
import { AussageGrafik, type AussageGrafikDaten, type AussageTeil } from '../components/suchkern/grafik/AussageGrafik.js';
import { AufbauGrafik, type AufbauKasten } from '../components/suchkern/grafik/AufbauGrafik.js';
import { EvidenzGrafik } from '../components/suchkern/grafik/EvidenzGrafik.js';
import { TaxonomieUebersicht, type WFeldPlanung } from '../components/profil/TaxonomieUebersicht.js';
import { AUSSAGEART_KLARTEXT, ROLLE_KLARTEXT, WERTTYP_KLARTEXT } from '../components/profil/klartext.js';
import {
  ALTE_SEITEN,
  aussageBeispiel,
  aussageHerkunft,
  profilBestand,
  neueSprungmarke,
  type AussageBeispiel,
  type ProfilBestand
} from '../components/profil/systematikDaten.js';
import { Vokabulare } from '../components/suchkern/systematik/Vokabulare.js';
import { MaterialEntwurfAbschnitt, SkosVerzeichnis } from '../components/systematik/MaterialEntwurf.js';
import { PflegeAbschnitt } from '../components/systematik/PflegeAbschnitt.js';
import { WahlInhalt } from '../components/systematik/WahlAbschnitt.js';
import { Ablaufplanung } from '../components/suchkern/systematik/Ablaufplanung.js';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { InfoKnopf } from '../components/InfoKnopf.js';
import { EVIDENZGRAD_TEXT } from '../components/EvidenceBadge.js';
import { useKatalogArten } from '../data/useKatalogArten.js';
import { belegZahlen } from '../data/belege.js';
import { useMethodenProfil } from '../data/methodenProfil.js';
import { HERKUNFT_TEXT, herkunftArt, reviewText } from '../data/eintragPruefstand.js';
import { PLAN_STATUS_KLARTEXT, bestand, planStatus, verbindlichkeiten } from '../components/suchkern/systematik/daten.js';

export { zuordnungsStufen, GRUNDLAGE_TEXT } from '../components/suchkern/systematik/Ablaufplanung.js';

type Bundle = suchkern.SuchkernBundle;
type suchkernProfil = NonNullable<ReturnType<typeof useProfile>['buendel']>;

const zahl = (n: number) => n.toLocaleString('de-DE');

/**
 * Sprungziele der Seite in ihrer Reihenfolge: zuerst die vier Schaubilder, dann die Vertiefung und der Bezug zur
 * Forschung, am Ende Stand und Grenzen.
 */
export const ABSCHNITTE: Array<[string, string]> = [
  ['gesamtbild', 'Das Gesamtbild'],
  ['wahl', 'Wie der Baukasten wählt'],
  ['w-felder', 'Neun W-Felder'],
  ['aussage', 'Anatomie einer Aussage'],
  ['evidenz', 'Evidenzgrade'],
  ['pflege', 'Pflege und Prüfung'],
  ['vertraege', 'Drei Verträge'],
  ['zusageklasse', 'Zusageklassen'],
  ['differenzierung', 'Binnendifferenzierung'],
  ['ablaufplanung', 'Ablaufplanung'],
  ['vokabulare', 'Vokabulare'],
  ['forschung', 'Bezug zur Forschung'],
  ['bestand', 'Stand der Datenbank'],
  ['grenzen', 'Grenzen und offene Punkte']
];

const abschnittStil = { marginTop: 44, paddingTop: 30, borderTop: '1px solid var(--rule)' } as const;
const text = { maxWidth: 'var(--prosa)' } as const;

/** Abschnitt der Seite. Mit `kurz` steht er zugeklappt da: Die vier Schaubilder oben erklären das Nötige, der Rest ist Vertiefung. */
function Abschnitt({ id, titel, kurz, children }: { id: string; titel: string; kurz?: string; children: ReactNode }) {
  if (kurz)
    return (
      <section id={id} aria-labelledby={`${id}-h`} style={{ marginTop: 12 }}>
        <Klappe kopf={<h2 id={`${id}-h`}>{titel}</h2>} kurz={kurz}>
          {children}
        </Klappe>
      </section>
    );
  return (
    <section id={id} aria-labelledby={`${id}-h`} style={abschnittStil}>
      <h2 id={`${id}-h`}>{titel}</h2>
      {children}
    </section>
  );
}

/** Klartext der drei Rollen einer Aussage im Methodenprofil. */
const ROLLEN: Array<{ id: string; label: string; text: string }> = [
  { id: 'bedingung', label: 'Bedingung', text: 'Was gegeben sein muss, damit die Methode durchführbar ist, etwa Gruppengröße oder Mindestdauer. Eine Bedingung ist hart (bindet) oder weich (ergibt höchstens einen Vorbehalt).' },
  { id: 'angebot', label: 'Angebot', text: 'Was die Methode bietet, etwa eine Lernhandlung, eine Gruppierung oder eine Darstellungsform. Ein Angebot schließt nichts aus.' },
  { id: 'hinweis', label: 'Hinweis', text: 'Ordnet oder warnt, schließt nie aus, etwa die Mindestzahl der Termine oder eine Bildungsstufe, für die die Methode nicht gedacht ist.' }
];

const ANPASSUNG_KLARTEXT: Record<string, string> = {
  zugang: 'Zugang',
  unterstuetzung: 'Unterstützung',
  rolle: 'Rolle',
  methodenwechsel: 'Methodenwechsel'
};
const ZIELWIRKUNG_KLARTEXT: Record<string, string> = { erhalten: 'erhalten', verändert: 'verändert', unbekannt: 'unbekannt' };
const ACHSWERT: Record<string, string> = {
  verletzt: 'verletzt',
  vorbehalt: 'Vorbehalt',
  offen: 'offen',
  erfüllt: 'erfüllt',
  ohne_befund: 'ohne Befund',
  kein_bekannter_vorbehalt: 'kein bekannter Vorbehalt'
};

/**
 * Bezüge zur Forschung. Jede Quelle ist an Verlagsseite oder Volltext geprüft; Zuordnungen, die sich dort nicht fanden,
 * stehen hier nicht.
 */
const FORSCHUNG_QUELLEN: Array<{ kurz: string; titel: string; doi: string }> = [
  { kurz: 'Pizard und Vallespir 2020', titel: 'Developing a Taxonomy for Software Engineering Education Through an Empirical Approach. CLEI Electronic Journal', doi: '10.19153/cleiej.23.2.5' },
  { kurz: 'Miller-Young u. a. 2025', titel: 'A Systems-Inspired Taxonomy of SoTL Research. Teaching & Learning Inquiry', doi: '10.20343/teachlearninqu.13.55' },
  { kurz: 'Nind und Lewthwaite 2019', titel: 'A conceptual-empirical typology of social science research methods pedagogy. Research Papers in Education', doi: '10.1080/02671522.2019.1601756' },
  { kurz: 'Emin, Pernin und Guéraud 2009', titel: 'Model and Tool to Clarify Intentions and Strategies in Learning Scenarios Design. EC-TEL, Springer', doi: '10.1007/978-3-642-04636-0_44' },
  { kurz: 'Sundstrom u. a. 2026', titel: 'Beyond named methods: A typology of active learning based on classroom observation networks. Physical Review Physics Education Research', doi: '10.1103/ylsr-968q' }
];

/* ---------- Daten der Grafiken ---------- */

/** Prüfstand und Herkunft der Beispielaussage: „…“ beim Laden, „nicht verfügbar“, wenn der Abruf scheitert. */
type HerkunftStand = { laedt: true } | { fehler: true } | { review?: string; quelle?: string } | null;

/** Anatomie einer Aussage: eine echte Aussage aus den Profilen mit ihren Bestandteilen im Klartext. */
function aussageDaten(pb: suchkernProfil, x: AussageBeispiel | undefined, arten: Array<{ id: string; aussage: string }>, herkunft: HerkunftStand): AussageGrafikDaten | null {
  if (!x) return null;
  const pruefstand =
    herkunft && 'laedt' in herkunft ? '…' : herkunft && 'fehler' in herkunft ? 'nicht verfügbar' : reviewText(herkunft?.review);
  const quelle =
    herkunft && 'laedt' in herkunft ? '…' : herkunft && 'fehler' in herkunft ? 'nicht verfügbar' : HERKUNFT_TEXT[herkunftArt(herkunft?.quelle)];
  const wName = new Map(pb.wFelder.map((w) => [w.id, w.name]));
  const rolleText: Record<string, string> = {
    bedingung: 'Muss gegeben sein, damit die Methode durchführbar ist.',
    angebot: 'Was die Methode bietet; schließt nichts aus.',
    hinweis: 'Ordnet oder warnt; schließt nie aus.'
  };
  const art = arten.find((a) => a.id === x.aussageart);
  const teile: AussageTeil[] = [
    {
      feld: 'Wert',
      wert: JSON.stringify(x.roh),
      mono: true,
      erklaerung: `Gespeichert als ${WERTTYP_KLARTEXT[x.werttyp ?? ''] ?? 'Wert'}; die Oberfläche zeigt den Klartext.`
    },
    { feld: 'Rolle', wert: ROLLE_KLARTEXT[x.rolle ?? ''] ?? 'keine', erklaerung: rolleText[x.rolle ?? ''] ?? '' },
    {
      feld: 'Kraft',
      wert: x.kraft === 'hart' ? 'hart' : x.kraft === 'weich' ? 'weich' : 'keine (nur Bedingungen haben eine Kraft)',
      erklaerung: 'Hart bindet: geprüft und verletzt heißt „Konflikt“. Weich ergibt höchstens einen Vorbehalt.'
    },
    {
      feld: 'Aussageart',
      wert: AUSSAGEART_KLARTEXT[x.aussageart ?? ''] ?? 'ohne Angabe',
      erklaerung: art ? `Sagt, ${art.aussage}.` : 'Was für eine Angabe die Aussage ist.'
    },
    {
      feld: 'W-Feld',
      wert: x.wFelder.map((w) => wName.get(w) ?? w).join(', ') || 'ohne W-Feld',
      erklaerung: 'Wo die Aussage gezeigt wird. Die Aussage selbst gibt es nur einmal.'
    },
    {
      feld: 'Stand',
      wert: x.vorschlag ? 'Vorschlag' : 'aktiv',
      erklaerung: 'Aktive Aussagen wirken in Suche und Baukasten; ein Vorschlag wirkt erst nach Freigabe.'
    },
    {
      feld: 'Prüfstand',
      wert: pruefstand,
      erklaerung:
        'Wie weit die Aussage durchgesehen ist. Redaktionell kuratiert heißt: durchgesehen, aber noch nicht fachlich geprüft. Nur eine fachlich geprüfte Aussage kann eine Zusage tragen.'
    },
    {
      feld: 'Herkunft',
      wert: quelle,
      erklaerung: 'Woher der Wert stammt, etwa aus dem bisherigen Katalog, einer KI-Kuration oder einer Freigabe nach Durchsicht.'
    }
  ];
  return { methode: x.methode, facetteId: x.facetteId, facetteLabel: x.facetteLabel, wFeld: teile[4].wert, wert: x.wert, teile };
}

function vertraegeDaten(b: Bundle, best: ProfilBestand): VertraegeDaten {
  const v = verbindlichkeiten(b);
  const status = planStatus(b).map((s) => PLAN_STATUS_KLARTEXT[s] ?? s);
  return {
    spalten: [
      {
        wer: 'Lehrkraft',
        titel: 'Anfrage',
        satz: 'Sagt, was verlangt ist und was gegeben ist.',
        punkte: [
          { titel: 'Anforderungen', text: 'Was die Methode leisten soll, etwa die Lernhandlung „erklären“.' },
          { titel: 'Fakten', text: 'Was gegeben ist, etwa 26 Lernende, 15 Minuten, Schreibplätze.' },
          { titel: 'Kontext', text: 'Fach, Unterrichtssprache, Zielhaltung: weitergereicht, nicht geprüft.' }
        ]
      },
      {
        wer: 'Methodenkatalog',
        titel: 'Katalog',
        satz: 'Sagt, was eine Methode bietet und was sie braucht.',
        punkte: [
          { titel: 'Angebote', text: `${zahl(best.rollen.angebot ?? 0)} Aussagen, etwa Lernhandlung, Gruppierung, Darstellung.` },
          { titel: 'Bedingungen', text: `${zahl(best.rollen.bedingung ?? 0)} Aussagen, etwa Gruppengröße, Mindestdauer, Raum.` },
          { titel: 'Hinweise', text: `${zahl(best.rollen.hinweis ?? 0)} Aussagen; sie schließen nie aus.` }
        ]
      },
      {
        wer: 'Baukasten',
        titel: 'Plan',
        satz: 'Würde sagen, was ein Ablauf zusagt.',
        offen: true,
        punkte: [
          { titel: 'Aussagen des Plans', text: `je Anspruch: ${status.join(', ') || 'Status je Anspruch'}.` },
          { titel: 'Stand', text: 'Stufe 2 ist spezifiziert (K1–K9), aber nicht umgesetzt. Es gibt keine Planzusage.' }
        ]
      }
    ],
    pfeile: [
      ['Prüfung', 'Anforderung ↔ Angebot', 'Bedingung ↔ Fakt'],
      ['Komposition', '(nicht umgesetzt)']
    ],
    verbindlichkeiten: [
      { titel: 'verbindlich (hart)', zahl: `${v.hart} von ${v.kategorien} Kategorien`, text: 'Bindet: die Bedingung ist erfüllt, offen oder verletzt.', strich: 'voll' },
      { titel: 'Präferenz (weich)', zahl: `${v.weich} von ${v.kategorien} Kategorien`, text: 'Ordnet. Ein nicht erfüllter oder nicht belegter Wunsch ergibt einen Vorbehalt.', strich: 'fein' },
      { titel: 'Kontext', zahl: `${v.kontext} von ${v.kategorien} Kategorien`, text: 'Wird weitergereicht und nicht geprüft.', strich: 'strich' },
      { titel: 'ungeklärt', zahl: 'jede fehlende Angabe', text: 'Ist nie ein Fehler und schließt nie aus: die Bedingung bleibt offen, die Antwort stellt eine Rückfrage.', strich: 'punkt' }
    ]
  };
}

function zusageDaten(b: Bundle): ZusageklasseDaten {
  const suche = b.regeln.suche as {
    gate?: { regel?: string };
    zusageklassen?: { reihenfolge?: string[] };
    achsen?: Record<string, { werte?: string[]; bezeichnung?: string }>;
  };
  const reihenfolge = suche.zusageklassen?.reihenfolge ?? Object.keys(b.uiTexte.klassen);
  const achsen = suche.achsen ?? {};
  const werte = (k: string) => (achsen[k]?.werte ?? []).map((w) => ACHSWERT[w] ?? w).join(', ');
  return {
    schritte: [
      { titel: 'Eingabe prüfen', text: 'Der Eingabevertrag ist geschlossen: unbekannte Kategorien, Werte und Typen sind Fehler. Nichts wird repariert.' },
      { titel: 'Anfragevertrag bilden', text: 'Jede Angabe wird nach der Projektion abgebildet; die Quittung nennt je Angabe Art und Ziel.' },
      { titel: 'Gate nach Absicht', text: suche.gate?.regel ?? 'Zählt nur ausdrücklich genannte Lernhandlungen der Lernenden.' },
      { titel: 'Katalog binden', text: 'Gegenstand, Geräte je Person und Teilgruppen werden an die Anfrage gebunden.' },
      { titel: 'Prüfen je Bedingung', text: 'Jede Bedingung in ihrem Geltungsbereich; ungeprüfte harte Katalogbedingungen bleiben offen.' },
      { titel: 'Klasse, Achsen, Rang', text: 'Je Methode Zusageklasse, drei Achsen, Nachweise je Bedingung und benannte Rangbestandteile.' }
    ],
    abzweige: [
      { nach: 0, titel: 'Eingabefehler (HTTP 422)', text: 'Die Antwort nennt den Fehler. Es gibt keine Liste und keine stille Korrektur.' },
      {
        nach: 2,
        titel: 'Keine Lernhandlung angegeben',
        text: `Absicht „suche“: Liste mit der Klasse „Idee“. Absicht „zielpassung“: Rückfrage „${b.uiTexte.rueckfragen.actions ?? ''}“`
      }
    ],
    klassen: reihenfolge.filter((k) => b.uiTexte.klassen[k]).map((k) => ({ id: k, label: b.uiTexte.klassen[k].label, erklaerung: b.uiTexte.klassen[k].erklaerung })),
    achsen: [
      { label: 'Zielpassung', text: `Tätigkeit der Lernenden, Nachweis, Wahl, Gruppierung. Werte: ${werte('zielpassung')}.` },
      { label: 'Durchführbarkeit', text: `Personenzahl, Zeit, Raum, Geräte, Netz, Lesen und Schreiben, Sicherheit, Aufsicht. Werte: ${werte('durchfuehrbarkeit')}.` },
      { label: 'Didaktische Hinweise und Vorbehalte', text: `Vorwissen, Bildungsstufe, weiche Hinweise des Katalogs; keine didaktische Eignungsprüfung. Werte: ${werte('didaktik')}.` }
    ],
    rueckfrage: {
      titel: 'Nächste Rückfrage',
      text: `Fehlt eine Angabe, nennt die Antwort die Frage, die die meisten Methoden offen hält, etwa „${b.uiTexte.rueckfragen.supports_writing ?? ''}“, und bis zu drei weitere.`
    }
  };
}

/** Klartext für Codes, die in Regeltexten ohne Klammer stehen. */
const CODE_KLARTEXT: Record<string, string> = { E50: 'die Reihenfolge der Anpassungen', F22: 'die Zulässigkeit von Hilfen' };

/** Entfernt Merkmalscodes wie „(F25, F40)“ aus Regeltexten der Daten; die Oberfläche nennt keine Codes. */
export const ohneCodes = (t: string) =>
  t
    .replace(/\bnach E50\b/g, 'in der Reihenfolge der Anpassungen')
    .replace(/\s*\([^()]*\b[FE]\d\d\b[^()]*\)/g, '')
    .replace(/\b[FE]\d\d\b/g, (c) => CODE_KLARTEXT[c] ?? '')
    .replace(/\s+([,.;])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();

function differenzierungDaten(b: Bundle): DifferenzierungDaten {
  const bd = (b.regeln.baukasten as { binnendifferenzierung?: Record<string, unknown> }).binnendifferenzierung ?? {};
  const stufen = ((bd.reihenfolge_E50 as string[] | undefined) ?? []).map((s) => {
    const [id, ...rest] = s.split(':');
    return { titel: ANPASSUNG_KLARTEXT[id.trim()] ?? id.trim(), text: ohneCodes(rest.join(':')) };
  });
  const bef = (bd.befunde_je_teilgruppe as Record<string, string> | undefined) ?? {};
  const zw = (bd.zielwirkung_F50 as Record<string, string> | undefined) ?? {};
  return {
    stufen,
    befunde: [
      { titel: 'Zielerhaltung', text: ohneCodes(bef.zielerhaltung ?? '') },
      { titel: 'Durchführbarkeit', text: ohneCodes(bef.durchfuehrbarkeit ?? '') },
      { titel: 'Fachliche Eignung', text: ohneCodes(bef.fachliche_eignung ?? '') }
    ],
    zusage: `Zusage für die Teilgruppe ${bef.zusage ?? 'nur, wenn alle drei gegeben sind'}.`,
    sonst: 'Fehlt einer, bleibt die Teilgruppe „zu klären“; die Ausgabe nennt die Gründe.',
    zielwirkung: Object.entries(zw).map(([k, v]) => ({ titel: ZIELWIRKUNG_KLARTEXT[k] ?? k, text: ohneCodes(v) }))
  };
}

/* ---------- Seite ---------- */

export function SystematikPage() {
  const { suchkern: b, loading, error } = useSuchdaten();
  const profile = useProfile();
  const pb = profile.buendel;
  const { bundle: katalog, valuesOf } = useCatalog();
  const katalogArten = useKatalogArten();
  const ort = useLocation();
  const navigate = useNavigate();

  const abgeleitet = useMemo(() => {
    if (!b || !pb) return null;
    const best = profilBestand(pb);
    return { best, such: bestand(b), vertraege: vertraegeDaten(b, best), zusage: zusageDaten(b), diff: differenzierungDaten(b) };
  }, [b, pb]);
  const beleg = useMemo(() => belegZahlen(katalog), [katalog]);

  // Prüfstand und Herkunft der Beispielaussage stehen nur im vollständigen Profil der Methode.
  const beispiel = useMemo(() => (pb ? aussageBeispiel(pb) : undefined), [pb]);
  const beispielProfil = useMethodenProfil(beispiel?.kennung);
  const herkunft: HerkunftStand = beispielProfil.fehler
    ? { fehler: true }
    : beispielProfil.laedt
      ? { laedt: true }
      : beispiel
        ? aussageHerkunft(beispielProfil.profil, beispiel)
        : null;

  // Frühere Sprungmarken: Facetten und Merkmale stehen heute im Katalog; #sichten und #einstieg führen zu Abschnitten.
  const seite = ALTE_SEITEN[ort.hash.replace(/^#/, '')];
  useEffect(() => {
    if (seite) navigate(seite, { replace: true });
  }, [seite, navigate]);
  useEffect(() => {
    if (!abgeleitet) return;
    const neu = neueSprungmarke(ort.hash);
    if (!neu) return;
    navigate({ pathname: ort.pathname, search: ort.search, hash: `#${neu}` }, { replace: true });
  }, [abgeleitet, ort.hash, ort.pathname, ort.search, navigate]);
  useEffect(() => {
    if (!abgeleitet || !ort.hash) return;
    oeffneZiel(ort.hash.slice(1));
  }, [abgeleitet, ort.hash, ort.key]);

  if (error || profile.error) return <div className="page-section">{error || profile.error}</div>;
  if (!b || !pb || !abgeleitet) return <div className="page-section">{loading || profile.loading ? 'Lade Systematik …' : 'Die Daten der Systematik fehlen.'}</div>;

  const { best, such } = abgeleitet;
  const planung: Record<string, WFeldPlanung | undefined> = Object.fromEntries((katalog?.wfelder ?? []).map((w) => [w.id, w.planung]));
  const uiT = b.uiTexte;
  const bk = b.regeln.baukasten as { binnendifferenzierung?: { regeln?: Array<{ id: string; regel: string }> }; zusagegrenzen?: { darf_nicht?: string[] } };
  const begriffe = b.vokabulare.reduce((n, v) => n + v.terms.length, 0);
  const klassenZahl = abgeleitet.zusage.klassen.length;
  const arten = katalog?.arten ?? [];
  const aussage = aussageDaten(pb, beispiel, arten, herkunft);
  const nF = pb.facetten.length;
  const nW = pb.wFelder.length;

  const anzahl = (id: string) => katalogArten.find((a) => a.id === id)?.anzahl ?? null;
  const kaesten: AufbauKasten[] = [
    { id: 'szenario', titel: 'Szenario', text: 'Was die Lehrkraft vorhat: Ziel, Lerngruppe, Zeit, Raum', to: '/' },
    { id: 'ablaufmuster', titel: 'Ablaufmuster', zahl: anzahl('ablaufmuster'), text: 'Welche Schritte ein Ablauf braucht', to: '/katalog/ablaufmuster' },
    { id: 'methoden', titel: 'Methoden', zahl: anzahl('methoden'), text: 'Was in einem Schritt geschieht', to: '/katalog/methoden' },
    { id: 'hilfen', titel: 'Hilfen', zahl: anzahl('hilfen'), text: 'Begleiten eine Methode', to: '/katalog/hilfen' },
    { id: 'teilgruppen', titel: 'Binnendifferenzierung', zahl: anzahl('teilgruppen'), text: 'Tausch oder Hilfe für einen Teil der Klasse', to: '/katalog/differenzierung' }
  ];

  const ungeprueft = such.geprueft === 0 ? 'fachlich ungeprüft' : `fachlich ungeprüft, bis auf ${zahl(such.geprueft)}`;
  const wName = new Map(pb.wFelder.map((w) => [w.id, w.name]));

  return (
    <div className="page-section suchkern-systematik">
      <header className="suchkern-kopf">
        <div>
          <h1>Systematik: wie die Taxonomie Unterricht beschreibt</h1>
          <p className="muted" style={{ fontFamily: 'var(--display)', fontSize: 19, marginTop: 6 }}>
            Facettierte Methodentaxonomie · {nF} Methodenfacetten · {pb.szenarioFacetten.length} Szenariofacetten · {nW} W-Felder · {b.vokabulare.length} Vokabulare
          </p>
          <p className="suchkern-kopf-lede">
            Die Taxonomie beschreibt jede Methode in Facetten. Jede Facette gehört zu einem oder mehreren der neun W-Felder, die
            den didaktischen W-Fragen folgen. Dieselben W-Felder ordnen die Anfrage einer Lehrkraft und die Methoden im Katalog.
          </p>
          <nav aria-label="Abschnitte der Seite" className="card suchkern-kopf-nav" style={{ padding: '12px 14px' }}>
            <ol>
              {ABSCHNITTE.map(([id, t]) => (
                <li key={id}>
                  <a href={`#${id}`} onClick={() => oeffneZiel(id)}>
                    {t}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </header>

      {/* 1 Gesamtbild */}
      <Abschnitt id="gesamtbild" titel="Das Gesamtbild">
        <p className="suchkern-text">
          Die Datenbank beschreibt Unterricht in drei Ebenen: Aus dem Szenario der Lehrkraft wählt der Baukasten ein Ablaufmuster
          und füllt dessen Schritte mit Methoden. Hilfen begleiten eine Methode, Teilgruppen-Regeln sagen, was sich für einen Teil
          der Klasse ändert.
        </p>
        <AufbauGrafik kaesten={kaesten} />
        <p className="suchkern-text">
          Im Katalog nachschlagen:{' '}
          {katalogArten.map((a, i) => (
            <span key={a.id}>
              {i > 0 && ' · '}
              <Link to={a.pfad}>{a.titel}</Link>
            </span>
          ))}
        </p>
        <div className="suchkern-zusagen-reihe">
          <div className="card" style={{ padding: 16 }}>
            <h3 style={{ marginTop: 0 }}>Was die Taxonomie kann</h3>
            <ul className="suchkern-kartenliste">
              <li>Methoden nach einem geschlossenen Eingabevertrag suchen und je Methode eine Zusageklasse mit Gründen nennen.</li>
              <li>Offene Punkte, Vorbehalte mit ihrer Ursache und die eine nächste Rückfrage benennen.</li>
              <li>Anpassungen für Teilgruppen in fester Reihenfolge prüfen, mit drei getrennten Befunden.</li>
              <li>Jede Angabe an einer Methode mit Rolle, Aussageart und W-Feld ausweisen.</li>
            </ul>
          </div>
          <div className="card" style={{ padding: 16 }}>
            <h3 style={{ marginTop: 0 }}>Was die Taxonomie nicht zusagt</h3>
            <ul aria-label="Zusagegrenzen" className="suchkern-kartenliste">
              {Object.entries(uiT.zusagegrenzen).map(([k, v]) => (
                <li key={k}>{k === 'profil' ? `Profil: ${v}.` : v}</li>
              ))}
              <li>
                Alle {zahl(best.aussagen)} Aussagen der Methodenprofile sind {ungeprueft}.
              </li>
            </ul>
          </div>
        </div>
      </Abschnitt>

      {/* Wie der Baukasten wählt: Merkmale der Stunde und der Elemente in jeder Wahl (31.12.2026) */}
      <Abschnitt id="wahl" titel="Wie der Baukasten wählt">
        <WahlInhalt />
      </Abschnitt>

      {/* 2 W-Felder */}
      <Abschnitt id="w-felder" titel={`${nW === 9 ? 'Neun' : nW} W-Felder`}>
        <p className="suchkern-text">
          Die W-Felder ordnen die Facetten nach den Fragen der Unterrichtsplanung. Eine Facette steht in dem W-Feld, zu dessen
          Frage sie etwas sagt, manche in zweien. Ein Klick auf ein W-Feld zeigt seine Facetten im Katalog.{' '}
          <InfoKnopf thema="W-Felder">
            Eine Aussage gibt es nur einmal: Sie steht an der Methode. Das W-Feld ändert nur, wo sie gezeigt wird, nicht was sie
            sagt. Für Lernziele, Lerninhalte und Zeit sagt vor allem die Anfrage etwas, die Methode nur wenig.
          </InfoKnopf>
        </p>
        <TaxonomieUebersicht buendel={pb} planung={planung} vokabulare={b.vokabulare.length} begriffe={begriffe} />
      </Abschnitt>
      {/* 3 Anatomie einer Aussage */}
      <Abschnitt id="aussage" titel="Anatomie einer Aussage">
        <p className="suchkern-text">
          Eine Aussage ist mehr als ein Wert. Ihre Aussageart sagt, was für eine Angabe sie ist, ihre Rolle, wie sie in der Suche
          wirkt. Eine Bedingung hat zudem eine Kraft: hart bindet, weich ergibt höchstens einen Vorbehalt. Das Beispiel stammt
          unverändert aus den Methodenprofilen.
        </p>
        {aussage && <AussageGrafik daten={aussage} />}
        <p className="suchkern-text">
          Alle Facetten mit ihren Definitionen stehen im Katalog unter <Link to="/katalog/facetten">Facetten</Link>, alle Methoden
          unter <Link to="/katalog/methoden">Methoden</Link>. Den Prüfstand jeder Methode zeigt ihre Seite unter „Prüfstand dieses
          Eintrags“.
        </p>
        <div className="suchkern-nebeneinander">
          <div>
            <h3>Die {arten.length === 5 ? 'fünf' : arten.length} Aussagearten</h3>
            <dl aria-label="Aussagearten" className="suchkern-dl">
              {arten.map((x) => (
                <div key={x.id} style={{ display: 'contents' }}>
                  <dt>
                    {x.name}
                    <div className="muted" style={{ fontWeight: 400, fontSize: 13 }}>
                      {pb.facetten.filter((f) => f.aussageart === x.id).length} Facetten · {zahl(best.arten[x.id] ?? 0)} Aussagen
                    </div>
                  </dt>
                  <dd>
                    Sagt, <span data-daten>{x.aussage}</span>. Wirkung: <span data-daten>{x.wirkung}</span>.
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h3>Die drei Rollen</h3>
            <dl aria-label="Rollen einer Aussage" className="suchkern-dl">
              {ROLLEN.map((r) => (
                <div key={r.id} style={{ display: 'contents' }}>
                  <dt>
                    {r.label}
                    <div className="muted" style={{ fontWeight: 400, fontSize: 13 }}>
                      {zahl(best.rollen[r.id] ?? 0)} Aussagen
                    </div>
                  </dt>
                  <dd>{r.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <div className="card suchkern-merke suchkern-merke--h3" style={{ marginTop: 12 }}>
          <h3 style={{ marginTop: 0 }}>Warum ungeprüfte Angaben nie eine Zusage tragen</h3>
          <p>
            Eine Angabe aus dem Katalog bestätigt eine Bedingung nur, wenn sie fachlich geprüft ist. Weil heute{' '}
            {such.geprueft === 0 ? 'alle Aussagen fachlich ungeprüft sind' : 'fast alle Aussagen fachlich ungeprüft sind'}, gibt die Suche keiner
            Methode die Klasse „gestützt“.{' '}
            <InfoKnopf thema="Symmetrisches Vertrauen" rechts>
              Umgekehrt schließt eine ungeprüfte harte Bedingung des Katalogs eine Methode nicht aus: Sie bleibt offen statt
              verletzt (symmetrisches Vertrauen). Weiche Vorbehalte des Katalogs stufen auch ungeprüft herab. Eine Zusage soll
              nie auf Daten ruhen, die niemand geprüft hat.
            </InfoKnopf>
          </p>
        </div>
      </Abschnitt>

      {/* 4 Evidenzgrade */}
      <Abschnitt id="evidenz" titel="Evidenzgrade">
        <p className="suchkern-text">
          Zu jeder Methode nennt der Katalog Befunde mit einem Grad. Der Bezug sagt, ob der Befund der Methode selbst, ihrem
          Wirkprinzip oder ganzen Programmen gilt.
        </p>
        <EvidenzGrafik daten={{ aussagen: beleg.aussagen, jeGrad: beleg.jeGrad, gradBezug: beleg.gradBezug, gradText: EVIDENZGRAD_TEXT }} />
        <p className="suchkern-text">
          Die Grade A, B und C sind die heutige Einstufung. Vorgeschlagen sind vier Vertrauensstufen; sie stehen noch nicht in den
          Daten. <Link to="/katalog/belege">Alle Quellen &amp; Belege</Link>
        </p>
      </Abschnitt>

      <h2 className="suchkern-vertiefung">Zum Vertiefen</h2>
      <p className="suchkern-text">Die Abschnitte darunter erklären die Regeln im Einzelnen. Zum Planen brauchst du sie nicht.</p>

      {/* 3a Pflege und Prüfung (Literaturprüfung 11.12.2026) */}
      <Abschnitt id="pflege" kurz="Welche Facetten von Hand gepflegt, abgeleitet oder zusammengelegt sind und wie sie geprüft werden." titel="Wie Facetten gepflegt und geprüft werden">
        <PflegeAbschnitt facetten={pb.facetten} />
      </Abschnitt>

      {/* 5 Verträge */}
      <Abschnitt id="vertraege" kurz="Wer was sagt: die Lehrkraft in der Anfrage, der Katalog über die Methode, der Plan über den Ablauf." titel="Drei Verträge: Anfrage, Katalog, Plan">
        <div className="suchkern-einstieg">
          <p className="suchkern-text">
            Die Systematik trennt, wer etwas sagt. Die Lehrkraft sagt in der Anfrage, was verlangt und was gegeben ist. Die
            Methodenprofile sagen, was eine Methode bietet und braucht. Ein Plan würde sagen, was ein ganzer Ablauf zusagt. Alle
            drei verwenden dieselben W-Felder; deshalb lassen sie sich gegeneinander prüfen. Das Bild daneben zeigt alle Teile
            der Systematik auf einen Blick; jeder Kasten führt zu seinem Abschnitt.
          </p>
          <div className="suchkern-vorgehen-bild">
            <GesamtbildGrafik
              daten={{
                facetten: nF,
                wFelder: pb.wFelder.map((w) => ({ id: w.id, name: w.name, planung: planung[w.id] })),
                vokabulare: b.vokabulare.length,
                eintraege: best.methoden,
                aussagen: best.aussagen,
                geprueft: such.geprueft,
                klassen: klassenZahl,
                stufen: abgeleitet.diff.stufen.map((x) => x.titel),
                ketten: katalog?.ketten.length,
                lernzustaende: katalog ? valuesOf('lernzustand').length : undefined
              }}
            />
          </div>
        </div>
        <VertraegeGrafik daten={abgeleitet.vertraege} />
      </Abschnitt>

      {/* 6 Zusageklasse */}
      <Abschnitt id="zusageklasse" kurz="Wie die Methodensuche aus deinen Angaben eine Klasse von „gestützt“ bis „Konflikt“ bildet." titel="Von der Angabe zur Zusageklasse">
        <p className="suchkern-text">
          Die Methodensuche läuft in festen Schritten. Am Ende steht für jede Methode eine von {klassenZahl} Zusageklassen. Nur
          „gestützt“ beschreibt eine Passung. Fehlende Angaben sind nie ein Fehler und schließen nie aus; sie halten Bedingungen
          offen und führen zu einer Rückfrage.
        </p>
        <ZusageklasseGrafik daten={abgeleitet.zusage} />
        <h3>Die Zusageklassen im Wortlaut der Oberfläche</h3>
        <dl aria-label="Zusageklassen" className="suchkern-dl suchkern-dl--breit">
          {abgeleitet.zusage.klassen.map((k) => (
            <div key={k.id} style={{ display: 'contents' }}>
              <dt>{k.label}</dt>
              <dd>{k.erklaerung}</dd>
            </div>
          ))}
        </dl>
        <p className="muted" style={{ ...text, fontSize: 14 }}>
          Die Reihenfolge der Klassen ist zugleich der erste Schlüssel der Rangfolge.{' '}
          <InfoKnopf thema="Rangfolge">
            Nach der Klasse zählen Konflikte, Vorbehalte und nicht belegte Wünsche, erfüllte Wünsche, offene Klärungen und erst
            zuletzt die Textnähe zum Originaltext. Evidenz ist kein Rangbonus, und ein Methodenname begründet keine Eignung.
          </InfoKnopf>
        </p>
      </Abschnitt>

      {/* 7 Binnendifferenzierung */}
      <Abschnitt id="differenzierung" kurz="Erst Zugang, dann Hilfe, dann Rolle, zuletzt eine andere Methode: die feste Reihenfolge und ihre Regeln." titel="Binnendifferenzierung: Reihenfolge der Anpassungen und Zielwirkung">
        <div className="suchkern-nebeneinander">
          <p className="suchkern-text" style={{ marginTop: 0 }}>
            Braucht eine Teilgruppe etwas anderes, gilt eine feste Reihenfolge: zuerst ein anderer Zugang, dann eine Hilfe, dann
            eine Rolle, die weiter zur verlangten Handlung beiträgt, und erst zuletzt eine andere Methode. Eine Anpassung darf den
            Lernanspruch nicht still absenken. Teilgruppen gibt es nur als Anzahl mit Bedarf, nie als Angaben über einzelne
            Lernende. Die Maßnahmen je Lernvoraussetzung stehen im Katalog unter <Link to="/katalog/differenzierung">Binnendifferenzierung</Link>.
          </p>
          <div className="card suchkern-merke">
            <h3 style={{ marginTop: 0 }}>Was die Anzeige je Teilgruppe sagt</h3>
            <ul style={{ fontSize: 15, margin: 0, paddingLeft: 18 }}>
              {Object.entries((uiT.differenzierung as { befunde?: Record<string, string> }).befunde ?? {}).map(([k, v]) => (
                <li key={k}>{v}</li>
              ))}
            </ul>
          </div>
        </div>
        <DifferenzierungGrafik daten={abgeleitet.diff} />
        <details style={{ marginTop: 10 }}>
          <summary style={{ cursor: 'pointer', fontFamily: 'var(--display)', fontWeight: 600 }}>Die Regeln D1 bis D{(bk.binnendifferenzierung?.regeln ?? []).length} im Wortlaut</summary>
          <ul style={{ ...text, fontSize: 14 }}>
            {(bk.binnendifferenzierung?.regeln ?? []).map((r) => (
              <li key={r.id}>
                <strong>{r.id}</strong> {ohneCodes(r.regel)}
              </li>
            ))}
          </ul>
        </details>
      </Abschnitt>

      {/* 8 Ablaufplanung */}
      <Abschnitt id="ablaufplanung" kurz="Funktionsketten, Lernzustände, Zeitanteile und die Regeln, nach denen ein Ablauf entsteht." titel="Ablaufplanung: wie der Baukasten Methoden zu einem Ablauf zusammensetzt">
        <p className="suchkern-text">
          Der Baukasten setzt Methoden entlang einer Funktionskette zu einem Ablauf zusammen. Dafür nutzt er Operatoren,
          Lernzustände, Zielarten, Zeitanteile, Kompositions- und Passungsregeln.
        </p>
        <p className="card" style={{ padding: '10px 14px', borderLeft: '4px solid var(--dB)', maxWidth: 'none' }}>
          <strong>Ungeprüfte Ablaufvorlagen.</strong> Die Planstufe der Systematik (Komposition, Stufe 2) ist beschrieben, aber
          noch nicht abgenommen. Abläufe des Baukastens sind Vorlagen, keine Zusage: {uiT.zusagegrenzen.plan}
        </p>
        <p className="suchkern-text">
          Alle Ablaufmuster mit ihren Schritten, Zeitanteilen und Varianten stehen im Katalog unter{' '}
          <Link to="/katalog/ablaufmuster">Ablaufmuster</Link>, die didaktischen Ansätze unter <Link to="/katalog/ansaetze">Ansätze</Link>,
          die Planungsregeln und Ablaufprüfungen unter <Link to="/katalog/regeln">Regeln</Link>.
        </p>
        <Ablaufplanung />
      </Abschnitt>

      {/* 9 Vokabulare */}
      <Abschnitt id="vokabulare" kurz="Alle kontrollierten Begriffe mit Definition und die SKOS-Dateien dazu." titel={`${b.vokabulare.length} Vokabulare`}>
        <p className="suchkern-text">
          Wo eine Facette einen Begriff als Wert hat, stammt er aus einem kontrollierten Vokabular. Die {b.vokabulare.length}{' '}
          Vokabulare der Methodensuche haben zusammen {zahl(begriffe)} Begriffe, jeder mit Definition und Gegenbeispiel. Die
          Kennungen (etwa <code>act.explain</code>) bleiben stabil, die Bezeichnungen dürfen sich ändern.
        </p>
        <Vokabulare suchkern={b} />
        {katalog && <SkosVerzeichnis bundle={katalog} />}
        {katalog && <MaterialEntwurfAbschnitt bundle={katalog} />}
      </Abschnitt>

      {/* 10 Forschung */}
      <Abschnitt id="forschung" kurz="Vier Befunde, an die die Taxonomie anschließt, mit Quellen." titel="Wie die Taxonomie zur Forschung steht">
        <p className="suchkern-text">
          Eine allgemein anerkannte Ordnung der Lehrmethoden gibt es nicht. Vier Befunde aus neueren Arbeiten zeigen, wo die
          Taxonomie an die Forschung anschließt und wo sie weiter geht.
        </p>
        <ul aria-label="Bezüge zur Forschung" style={{ ...text, fontSize: 15, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <li>
            <strong>W-Fragen als Ordnung.</strong> Fachvokabulare für die Lehre ordnen ihre Begriffe immer wieder nach was, wie,
            wo, wer und warum (Pizard und Vallespir 2020; Miller-Young u. a. 2025). Die neun W-Felder folgen derselben Logik und
            sind feiner unterteilt.
          </li>
          <li>
            <strong>Ebenen von der Ausrichtung bis zur Aufgabe.</strong> Die Forschung trennt etwa Ansatz, Strategie, Taktik und
            Aufgabe (Nind und Lewthwaite 2019) oder eine intentionale, strategische, taktische und operative Ebene (Emin, Pernin
            und Guéraud 2009). Die Taxonomie trennt ebenso Ansätze, Ablaufmuster und Methoden.
          </li>
          <li>
            <strong>Das Lernziel gehört dazu.</strong> In 14 untersuchten Klassifikationen von Lehrstrategien kommt das
            Lernergebnis kaum vor (Tremblay-Wragg u. a. 2025). Die Taxonomie führt es über Zielart, Lernhandlung und Lernzustände
            mit.
          </li>
          <li>
            <strong>Der Name sagt wenig über das Vorgehen.</strong> Bei 30 beobachteten Lehrenden sagte der Name der Methode nicht
            vorher, welcher von fünf Unterrichtstypen stattfand (Sundstrom u. a. 2026). Deshalb beschreibt die Taxonomie Methoden
            über Facetten und bindet Befunde auch an Prinzipien, nicht nur an Namen.
          </li>
        </ul>
        <p className="suchkern-text">
          Offen ist, ob Fachleute die Facetten übereinstimmend vergeben. Das ist noch nicht geprüft.
        </p>
        <ul aria-label="Quellen" data-zitat className="muted" style={{ ...text, fontSize: 13, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {FORSCHUNG_QUELLEN.map((q) => (
            <li key={q.doi}>
              {q.kurz}: {q.titel}.{' '}
              <a href={`https://doi.org/${q.doi}`} target="_blank" rel="noreferrer">
                doi:{q.doi}
              </a>
            </li>
          ))}
          <li>Tremblay-Wragg u. a. 2025: Quelles stratégies pour l’enseignement? Une revue intégrative de classifications qui les répertorient. Didactique, Jahrgang 6, Heft 1.</li>
        </ul>
      </Abschnitt>

      {/* 11 Bestand */}
      <Abschnitt id="bestand" kurz="Wie viele Einträge und Aussagen es gibt und wie weit sie geprüft sind." titel="Stand der Methodenprofile">
        <div className="suchkern-kacheln">
          {[
            [zahl(best.methoden), 'Einträge', best.methoden > best.mitAussagen ? `davon ${best.methoden - best.mitAussagen} Hilfen ohne Profil` : ''],
            [zahl(best.aussagen), 'Aussagen', `${zahl(best.vorschlaege)} davon Vorschläge (ungeprüft)`],
            [`${best.facettenMitAussagen} von ${nF}`, 'Facetten mit Aussagen', 'die übrigen sind vorgesehen, aber noch nicht belegt']
          ].map(([z, t, u]) => (
            <div key={t} className="card" style={{ padding: 14 }}>
              <div style={{ fontFamily: 'var(--display)', fontSize: 28, fontWeight: 600 }}>{z}</div>
              <div style={{ fontFamily: 'var(--display)', fontWeight: 600 }}>{t}</div>
              {u ? (
                <div className="muted" style={{ fontSize: 13 }}>
                  {u}
                </div>
              ) : null}
            </div>
          ))}
        </div>
        <p className="card" style={{ padding: '10px 14px', borderLeft: '4px solid var(--ink)', maxWidth: 'none' }}>
          <strong>Alle Aussagen sind fachlich ungeprüft.</strong> Die Suche braucht die Lernhandlung: Nur Einträge mit gesetzter
          Lernhandlung kommen über eine „Idee“ hinaus, eine Lernhandlung als Vorschlag filtert nie.{' '}
          <InfoKnopf thema="Prüfstand">
            Geprüft ist eine Aussage erst mit registrierten, voneinander unabhängigen Prüfpersonen und Datum; für die
            Lernhandlung braucht es zwei Fachpersonen. Erst dann läuft die Suche im Modus „kuratiert“.
          </InfoKnopf>
        </p>
        <div className="suchkern-nebeneinander">
          <div>
            <h3>Lernhandlung der Einträge</h3>
            <SuchfaehigkeitBalken
              segmente={suchkern.SUCHSTAENDE.map((s) => ({ id: s, label: suchkern.suchstandKlartext(s), anzahl: such.suchfaehig[s] ?? 0 }))}
            />
          </div>
          <div>
            <h3>Aussagen je W-Feld</h3>
            <table aria-label="Aussagen je W-Feld" className="profil-facetten-tabelle">
              <tbody>
                {pb.wFelder.map((w) => (
                  <tr key={w.id}>
                    <th scope="row">{wName.get(w.id)}</th>
                    <td style={{ textAlign: 'right' }}>{zahl(best.jeWFeld[w.id] ?? 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Abschnitt>

      {/* 12 Grenzen */}
      <Abschnitt id="grenzen" kurz="Was heute nicht zugesagt wird und welche Entscheidungen offen sind." titel="Grenzen und offene Punkte">
        <ul aria-label="Grenzen" style={{ ...text, fontSize: 15, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <li>
            Alle {zahl(best.aussagen)} Aussagen der Methodenprofile sind fachlich ungeprüft. Deshalb gibt die Suche heute keiner Methode die
            Klasse „gestützt“.
          </li>
          <li>
            Die fachliche Kuration steht aus: {zahl(such.suchfaehig.vorlaeufig ?? 0)} Einträge haben eine Lernhandlung, die nur eine KI
            geprüft hat (vorläufig), {zahl(such.suchfaehig.vorschlag ?? 0)} nur einen Vorschlag, {zahl(such.suchfaehig.nein ?? 0)} keine. Die
            Prüfung durch Fachpersonen steht aus.
          </li>
          <li>Eine unabhängige Validierung mit einem eingefrorenen Fallsatz und die Erprobung mit Lehrkräften stehen aus.</li>
          <li>
            Die Komposition (Stufe 2, Regeln K1–K9) ist spezifiziert, aber nicht umgesetzt. Es gibt keine Planzusage; Abläufe sind
            ungeprüfte Vorlagen.
          </li>
          <li>
            Die Zusammenführungen doppelter Einträge Z1–Z3 sind entschieden und umgesetzt; die alten Kennungen leiten zur behaltenen
            Methode weiter. Die Cocktail-Party (Z4) bleibt eine eigene Methode. Ein Fachurteil zu sieben strittigen Zusagen liegt bei
            der Produktverantwortung.
          </li>
          <li>
            Die Lizenz der Vokabulare und Schemas ist noch nicht entschieden, ebenso der Namensraum bei w3id. Die Materialvokabulare sind ein
            Entwurf und werden erst nach der Verfeinerung der Systematik festgeschrieben.
          </li>
          <li>Eine Lernhandlung wird nie aus freiem Text erzeugt; ein Freitextleser nach dem Goldsatz ist ein möglicher Folgeschritt.</li>
          {(bk.zusagegrenzen?.darf_nicht ?? []).length > 0 && (
            <li>
              Der Baukasten sagt nicht zu: <span data-daten>{(bk.zusagegrenzen?.darf_nicht ?? []).join(', ')}</span>.
            </li>
          )}
          <li>{uiT.zusagegrenzen.lernwirksamkeit}</li>
        </ul>
      </Abschnitt>
    </div>
  );
}
