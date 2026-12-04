import { useMemo, useState, type ReactNode } from 'react';
import { fmt3 } from '@fmt/core';
import { useFmt3 } from '../data/Fmt3Context.js';
import { useCatalog } from '../data/CatalogContext.js';
import { SichtMarke } from '../components/fmt3/grafik/gemeinsam.js';
import { SichtenGrafik, sichtKacheln } from '../components/fmt3/grafik/SichtenGrafik.js';
import { TraegerGrafik } from '../components/fmt3/grafik/TraegerGrafik.js';
import { AussageGrafik, type AussageTeil } from '../components/fmt3/grafik/AussageGrafik.js';
import { VertraegeGrafik, type VertraegeDaten } from '../components/fmt3/grafik/VertraegeGrafik.js';
import { ZusageklasseGrafik, type ZusageklasseDaten } from '../components/fmt3/grafik/ZusageklasseGrafik.js';
import { DifferenzierungGrafik, type DifferenzierungDaten } from '../components/fmt3/grafik/DifferenzierungGrafik.js';
import { AussagenBalken, SuchfaehigkeitBalken } from '../components/fmt3/grafik/BestandGrafik.js';
import { GesamtbildGrafik } from '../components/fmt3/grafik/GesamtbildGrafik.js';
import { TaxonomieUebersicht } from '../components/fmt3/grafik/TaxonomieUebersicht.js';
import { MerkmaleTabelle } from '../components/fmt3/systematik/MerkmaleTabelle.js';
import { Vokabulare } from '../components/fmt3/systematik/Vokabulare.js';
import { Ablaufplanung } from '../components/fmt3/systematik/Ablaufplanung.js';
import { InfoKnopf } from '../components/InfoKnopf.js';
import {
  PLAN_STATUS_KLARTEXT,
  aussagenJeMerkmal,
  bestand,
  planStatus,
  sichtVon,
  traegerGruppen,
  traegerKlartext,
  verbindlichkeiten,
  werttypKlartext
} from '../components/fmt3/systematik/daten.js';

export { zuordnungsStufen, GRUNDLAGE_TEXT } from '../components/fmt3/systematik/Ablaufplanung.js';

type Bundle = fmt3.Fmt3Bundle;
type SichtId = fmt3.SichtId;

const zahl = (n: number) => n.toLocaleString('de-DE');

/**
 * Sprungziele der Seite in ihrer Reihenfolge: erst was man zum Verstehen braucht, dann Nachschlagen, am Ende Stand
 * und Grenzen.
 */
export const ABSCHNITTE: Array<[string, string]> = [
  ['einstieg', 'Worum es geht'],
  ['sichten', 'Sechs Sichten'],
  ['aussage', 'Aussagen und Träger'],
  ['vertraege', 'Drei Verträge'],
  ['zusageklasse', 'Zusageklassen'],
  ['differenzierung', 'Binnendifferenzierung'],
  ['ablaufplanung', 'Ablaufplanung'],
  ['merkmale', 'Alle Merkmale'],
  ['vokabulare', 'Vokabulare'],
  ['bestand', 'Stand der Datenbank'],
  ['grenzen', 'Grenzen und offene Punkte']
];

const abschnittStil = { marginTop: 44, paddingTop: 30, borderTop: '1px solid var(--rule)' } as const;
const text = { maxWidth: 'var(--prosa)' } as const;

function Abschnitt({ id, titel, children }: { id: string; titel: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} style={abschnittStil}>
      <h2 id={`${id}-h`}>{titel}</h2>
      {children}
    </section>
  );
}

/** Klartext der vier Rollen einer Aussage (NACHTRAG_METHODENDATENBANK_3.0.md, Aufbau je Methode; Projektion). */
const ROLLEN: Array<{ id: string; label: string; text: string }> = [
  { id: 'bedingung', label: 'Bedingung', text: 'Was gegeben sein muss, damit die Methode durchführbar ist, etwa Gruppengröße oder Mindestdauer. Eine Bedingung ist hart (bindet) oder weich (ergibt höchstens einen Vorbehalt).' },
  { id: 'angebot', label: 'Angebot', text: 'Was die Methode bietet, etwa eine Lernhandlung, eine Gruppierung oder eine Darstellungsform. Ein Angebot schließt nichts aus.' },
  { id: 'interpretation', label: 'Interpretation', text: 'Eine deutende Einordnung, etwa die Klassifikation einer Methode (F47). Sie ist ein Kontrollwert und keine Suchbedingung.' },
  { id: 'hinweis', label: 'Hinweis', text: 'Ordnet, schließt nie aus, etwa die Mindestzahl der Termine (F39).' }
];

const E50_KLARTEXT: Record<string, string> = {
  zugang: 'Zugang',
  unterstuetzung: 'Unterstützung',
  rolle: 'Rolle',
  methodenwechsel: 'Methodenwechsel'
};
const F50_KLARTEXT: Record<string, string> = { erhalten: 'erhalten', verändert: 'verändert', unbekannt: 'unbekannt' };
const ACHSWERT: Record<string, string> = {
  verletzt: 'verletzt',
  vorbehalt: 'Vorbehalt',
  offen: 'offen',
  erfüllt: 'erfüllt',
  ohne_befund: 'ohne Befund',
  kein_bekannter_vorbehalt: 'kein bekannter Vorbehalt'
};

/** Status einer Aussage, wie die Systematik ihn nennt: beschreibt den heutigen Stand, keine Versionsgeschichte. */
const STATUS_KLARTEXT: Record<string, string> = { migriert: 'übernommen' };

/* ---------- Daten der Grafiken ---------- */

function aussageBeispiel(b: Bundle) {
  const methode = b.methoden.find((m) => m.kennung === 'tps' && m.merkmale.some((a) => a.merkmal === 'F14')) ?? b.methoden.find((m) => m.merkmale.some((a) => a.merkmal === 'F14'));
  if (!methode) return null;
  const a = methode.merkmale.find((x) => x.merkmal === 'F14')!;
  const m = b.merkmale.find((x) => x.id === a.merkmal)!;
  const sicht = sichtVon(b).get(m.id) ?? 'participants';
  const rolleText: Record<string, string> = {
    bedingung: 'Muss gegeben sein, damit die Methode durchführbar ist.',
    angebot: 'Was die Methode bietet; schließt nichts aus.',
    interpretation: 'Deutende Einordnung; keine Suchbedingung.',
    hinweis: 'Ordnet, schließt nie aus.'
  };
  const teile: AussageTeil[] = [
    { feld: 'Träger', wert: m.subject_types.map(traegerKlartext).join(', '), erklaerung: 'Woran die Aussage hängt. An einem anderen Träger wäre es eine andere Aussage.' },
    { feld: 'Wert', wert: JSON.stringify(a.wert), mono: true, erklaerung: `Gespeichert nach dem Werttyp des Merkmals (${werttypKlartext(m, b)}).` },
    { feld: 'Rolle', wert: fmt3.rolleKlartext(a.rolle), erklaerung: rolleText[a.rolle] ?? '' },
    {
      feld: 'Kraft',
      wert: a.kraft ? fmt3.kraftKlartext(a.kraft) : 'keine (nur Bedingungen haben eine Kraft)',
      erklaerung: 'Hart bindet: geprüft und verletzt heißt „Konflikt“. Weich ergibt höchstens einen Vorbehalt.'
    },
    { feld: 'Geltung', wert: 'ohne Einschränkung angegeben', erklaerung: 'Eine Bedingung gilt nur in ihrem Geltungsbereich, etwa einem Zeitfenster oder einer Teilgruppe.' },
    { feld: 'Prüfstand', wert: fmt3.reviewKlartext(a.review), erklaerung: 'Nur eine fachlich geprüfte Aussage kann eine Zusage tragen.' },
    { feld: 'Status', wert: STATUS_KLARTEXT[a.status] ?? fmt3.statusKlartext(a.status), erklaerung: 'Wie die Aussage in die Datenbank kam: übernommen, korrigiert, abgeleitet, gesetzt oder vorgeschlagen.' },
    { feld: 'Herkunft', wert: a.quelle, mono: true, erklaerung: 'Datei und Feld, aus denen die Aussage stammt.' }
  ];
  return {
    methode: methode.name,
    merkmalId: m.id,
    merkmalLabel: m.label_de,
    sicht,
    sichtLabel: b.sichten.views[sicht].label,
    wert: fmt3.wertKlartext(a, b),
    teile
  };
}

function vertraegeDaten(b: Bundle): VertraegeDaten {
  const v = verbindlichkeiten(b);
  const best = bestand(b);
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
        wer: 'Methodendatenbank',
        titel: 'Katalog',
        satz: 'Sagt, was eine Methode bietet und was sie braucht.',
        punkte: [
          { titel: 'Angebote', text: `${zahl(best.rollen.angebot ?? 0)} Aussagen, etwa Lernhandlung, Gruppierung, Darstellung.` },
          { titel: 'Bedingungen', text: `${zahl(best.rollen.bedingung ?? 0)} Aussagen, etwa Gruppengröße, Mindestdauer, Raum.` },
          {
            titel: 'Interpretationen und Hinweise',
            text: `${zahl((best.rollen.interpretation ?? 0) + (best.rollen.hinweis ?? 0))} Aussagen; sie schließen nie aus.`
          }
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

function differenzierungDaten(b: Bundle): DifferenzierungDaten {
  const bd = (b.regeln.baukasten as { binnendifferenzierung?: Record<string, unknown> }).binnendifferenzierung ?? {};
  const stufen = ((bd.reihenfolge_E50 as string[] | undefined) ?? []).map((s) => {
    const [id, ...rest] = s.split(':');
    return { titel: E50_KLARTEXT[id.trim()] ?? id.trim(), text: rest.join(':').trim() };
  });
  const bef = (bd.befunde_je_teilgruppe as Record<string, string> | undefined) ?? {};
  const zw = (bd.zielwirkung_F50 as Record<string, string> | undefined) ?? {};
  return {
    stufen,
    befunde: [
      { titel: 'Zielerhaltung', text: bef.zielerhaltung ?? '' },
      { titel: 'Durchführbarkeit', text: bef.durchfuehrbarkeit ?? '' },
      { titel: 'Fachliche Eignung', text: bef.fachliche_eignung ?? '' }
    ],
    zusage: `Zusage für die Teilgruppe ${bef.zusage ?? 'nur, wenn alle drei gegeben sind'}.`,
    sonst: 'Fehlt einer, bleibt die Teilgruppe „zu klären“; die Ausgabe nennt die Gründe (D7).',
    zielwirkung: Object.entries(zw).map(([k, v]) => ({ titel: F50_KLARTEXT[k] ?? k, text: v }))
  };
}

/* ---------- Seite ---------- */

export function SystematikPage() {
  const { fmt3: b, loading, error } = useFmt3();
  const { bundle: katalog, valuesOf } = useCatalog();
  const [sicht, setSicht] = useState<SichtId>('goals_contents');

  const abgeleitet = useMemo(() => {
    if (!b) return null;
    const kacheln = sichtKacheln(b.sichten);
    const sichtJe = sichtVon(b);
    const je = aussagenJeMerkmal(b);
    return {
      kacheln,
      sichtJe,
      gruppen: traegerGruppen(b),
      best: bestand(b),
      je,
      balken: [...je.entries()]
        .map(([id, anzahl]) => ({ id, anzahl, label: b.merkmale.find((m) => m.id === id)?.label_de ?? id, sicht: sichtJe.get(id) ?? ('activities' as SichtId) }))
        .sort((x, y) => y.anzahl - x.anzahl),
      aussage: aussageBeispiel(b),
      vertraege: vertraegeDaten(b),
      zusage: zusageDaten(b),
      diff: differenzierungDaten(b)
    };
  }, [b]);

  if (error) return <div className="page-section">{error}</div>;
  if (!b || !abgeleitet) return <div className="page-section">{loading ? 'Lade Systematik …' : 'Die FMT-3.0-Daten fehlen.'}</div>;

  const { kacheln, gruppen, best, balken, aussage } = abgeleitet;
  const sichtListe = kacheln.map((k) => ({ id: k.id, label: k.label }));
  const wFragen = kacheln.map((k) => k.w.join('/')).join(', ');
  const gewaehlt = kacheln.find((k) => k.id === sicht) ?? kacheln[0];
  const merkmalVon = new Map(b.merkmale.map((m) => [m.id, m]));
  const uiT = b.uiTexte;
  const bk = b.regeln.baukasten as { binnendifferenzierung?: { regeln?: Array<{ id: string; regel: string }> }; zusagegrenzen?: { darf_nicht?: string[] } };
  const begriffe = b.vokabulare.reduce((n, v) => n + v.terms.length, 0);
  const klassenZahl = abgeleitet.zusage.klassen.length;
  const ungeprueft = best.geprueft === 0 ? 'ungeprüft' : `bis auf ${zahl(best.geprueft)} ungeprüft`;

  /** Die Bausteine der Systematik in einem Satz je Baustein, mit Sprung zum Abschnitt. */
  const bausteine: Array<{ ziel: string; titel: string; text: ReactNode }> = [
    { ziel: 'sichten', titel: `${b.merkmale.length} Merkmale`, text: 'Jedes Merkmal beschreibt eine Seite von Unterricht, etwa die verlangte Lernhandlung, die Gruppengröße oder die Zeit.' },
    { ziel: 'sichten', titel: `${kacheln.length} Sichten`, text: `Sie ordnen die Merkmale nach den didaktischen W-Fragen: ${wFragen}.` },
    {
      ziel: 'aussage',
      titel: 'Aussagen',
      text: 'Jede Angabe ist eine einzelne Aussage mit Träger, Rolle, Herkunft und Prüfstand; eine Bedingung hat zudem eine Kraft.'
    },
    { ziel: 'vertraege', titel: 'Drei Verträge', text: 'Anfrage, Katalog und Plan verwenden dieselben Merkmale und lassen sich deshalb gegeneinander prüfen.' },
    { ziel: 'zusageklasse', titel: `${klassenZahl} Zusageklassen`, text: 'Die Suche nennt je Methode eine Klasse mit Gründen und die nächste Rückfrage.' }
  ];

  return (
    <div className="page-section fmt3-systematik">
      <header className="fmt3-kopf">
        <div>
          <h1>Systematik: wie FMT {b.version} Unterricht beschreibt</h1>
          <p className="muted" style={{ fontFamily: 'var(--display)', fontSize: 19, marginTop: 6 }}>
            Facettierte Methodentaxonomie (FMT) · Version {b.version} · {b.merkmale.length} Merkmale · {kacheln.length} Sichten · {b.vokabulare.length} Vokabulare
          </p>
          <p className="fmt3-kopf-lede">
            Die Taxonomie beschreibt Unterricht in einzelnen Merkmalen. Jedes Merkmal gehört zu einer von sechs Sichten, die den
            didaktischen W-Fragen folgen. Dieselben Merkmale beschreiben die Anfrage einer Lehrkraft und die Methoden im Katalog.
          </p>
          <nav aria-label="Abschnitte der Seite" className="card fmt3-kopf-nav" style={{ padding: '12px 14px' }}>
            <ol>
              {ABSCHNITTE.map(([id, t]) => (
                <li key={id}>
                  <a href={`#${id}`}>{t}</a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
        <TaxonomieUebersicht kacheln={kacheln} merkmale={b.merkmale.length} vokabulare={b.vokabulare.length} begriffe={begriffe} />
      </header>

      {/* 1 Einstieg: was die Systematik ist, links Text, rechts das Gesamtbild */}
      <section id="einstieg" aria-labelledby="einstieg-h" style={{ marginTop: 26 }}>
        <h2 id="einstieg-h">Worum es geht</h2>
        <div className="fmt3-einstieg">
          <div>
            <p className="fmt3-text">
              Die Systematik beschreibt Unterricht so, dass sich Anfrage und Methode Angabe für Angabe vergleichen lassen. Sie
              besteht aus fünf Bausteinen:
            </p>
            <dl className="fmt3-bausteine" aria-label="Bausteine der Systematik">
              {bausteine.map((x) => (
                <div key={x.titel}>
                  <dt>
                    <a href={`#${x.ziel}`}>{x.titel}</a>
                  </dt>
                  <dd>{x.text}</dd>
                </div>
              ))}
            </dl>
            <p className="fmt3-text">
              So bleibt sichtbar, was eine Methode für eine Anfrage stützt und was dafür noch fehlt.
            </p>
          </div>
          <div className="fmt3-einstieg-karten">
            <div className="card" style={{ padding: 16 }}>
              <h3 style={{ marginTop: 0 }}>Was FMT {b.version} kann</h3>
              <ul className="fmt3-kartenliste">
                <li>Methoden nach einem geschlossenen Eingabevertrag suchen und je Methode eine Zusageklasse mit Gründen nennen.</li>
                <li>Offene Punkte, Vorbehalte mit ihrer Ursache und die eine nächste Rückfrage benennen.</li>
                <li>Anpassungen für Teilgruppen in der Reihenfolge E50 prüfen, mit drei getrennten Befunden.</li>
                <li>Jede Angabe mit Träger, Rolle, Herkunft und Prüfstand ausweisen.</li>
              </ul>
            </div>
            <div className="card" style={{ padding: 16 }}>
              <h3 style={{ marginTop: 0 }}>Was FMT {b.version} nicht zusagt</h3>
              <ul aria-label="Zusagegrenzen" className="fmt3-kartenliste">
                {Object.entries(uiT.zusagegrenzen).map(([k, v]) => (
                  <li key={k}>{k === 'profil' ? `Profil: ${v}.` : v}</li>
                ))}
                <li>
                  Alle {zahl(best.aussagen)} Aussagen der Methodendatenbank sind {ungeprueft}.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 2 Sichten */}
      <Abschnitt id="sichten" titel="Sechs Sichten und die W-Fragen">
        <p className="fmt3-text">
          Eine Sicht ist ein Blick auf denselben Bestand von Aussagen. Jedes Merkmal hat eine Standardsicht, manche erscheinen
          zusätzlich in einer zweiten. Ein Klick auf eine Sicht zeigt ihre Merkmale.{' '}
          <InfoKnopf thema="Sichten">
            Eine Aussage gibt es nur einmal: Sie steht an ihrem Träger, und andere Sichten verweisen auf sie. Die Sicht ändert
            also nur, wo eine Aussage gezeigt wird, nicht was sie sagt.
          </InfoKnopf>
        </p>
        <SichtenGrafik kacheln={kacheln} ausgewaehlt={gewaehlt.id} onWaehle={setSicht} />
        <div aria-live="polite" className="card" style={{ padding: 16, marginTop: 8 }}>
          <h3 style={{ marginTop: 0 }}>
            <SichtMarke sicht={gewaehlt.id} groesse={16} />
            {gewaehlt.label} <span className="muted">({gewaehlt.w.join(', ')})</span>
          </h3>
          <ul aria-label={`Merkmale der Sicht ${gewaehlt.label}`} className="fmt3-sicht-merkmale">
            {[...gewaehlt.merkmale, ...gewaehlt.weitere].map((id, i) => {
              const m = merkmalVon.get(id);
              if (!m) return null;
              return (
                <li key={`${id}-${i}`}>
                  <strong style={{ fontFamily: 'var(--display)', fontSize: 16 }}>
                    {m.id} <span data-daten>{m.label_de}</span>
                  </strong>
                  {i >= gewaehlt.merkmale.length && <span className="muted"> · Standardsicht: {b.sichten.views[abgeleitet.sichtJe.get(id) ?? 'activities'].label}</span>}
                  <div className="muted" style={{ fontSize: 13.5 }}>
                    Träger: {m.subject_types.map(traegerKlartext).join(', ')}
                  </div>
                  <p data-daten style={{ margin: '4px 0', fontSize: 15 }}>
                    {m.definition_de}
                  </p>
                  <div style={{ fontSize: 14 }}>
                    <strong>Beispiel:</strong> <span data-daten>{m.coding_example_de}</span>
                  </div>
                  <div style={{ fontSize: 14 }}>
                    <strong>Gegenbeispiel:</strong> <span data-daten>{m.counterexample_de}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </Abschnitt>

      {/* 3 Aussagen und Träger */}
      <Abschnitt id="aussage" titel="Aussagen und ihre Träger">
        <p className="fmt3-text">
          Eine Aussage ist mehr als ein Wert. Sie sagt, woran der Wert hängt, welche Rolle er spielt, wie stark er bindet, wo er
          gilt, woher er kommt und ob ihn jemand fachlich geprüft hat. Das Beispiel stammt unverändert aus der
          Methodendatenbank.
        </p>
        {aussage && <AussageGrafik daten={aussage} />}

        <h3>Träger: Woran hängt eine Aussage?</h3>
        <p className="fmt3-text">
          Der Träger ist der Gegenstand, über den eine Aussage etwas sagt: ein Ziel, die Handlung einer Person, eine
          Personenmenge, eine Aktivität, ein Material oder eine Ressource. Ob „26“ die Zahl der Lernenden oder der Geräte meint,
          entscheidet erst der Träger.{' '}
          <InfoKnopf thema="Trägertypen">
            Die Taxonomie kennt {new Set(b.merkmale.flatMap((m) => m.subject_types)).size} Trägertypen. Die Grafik fasst sie in{' '}
            {gruppen.length} Gruppen zusammen und nennt je Gruppe die Merkmale, die an ihr hängen können.
          </InfoKnopf>
        </p>
        <TraegerGrafik gruppen={gruppen.map((g) => ({ ...g, typen: g.typen.map(traegerKlartext) }))} sichten={sichtListe} />

        <div className="fmt3-nebeneinander">
          <div>
            <h3>Die vier Rollen</h3>
            <dl aria-label="Rollen einer Aussage" className="fmt3-dl">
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
          <div className="card fmt3-merke fmt3-merke--h3">
            <h3 style={{ marginTop: 0 }}>Warum ungeprüfte Angaben nie eine Zusage tragen</h3>
            <p>
              Eine Angabe aus dem Katalog bestätigt eine Bedingung nur, wenn sie fachlich geprüft ist. Weil heute{' '}
              {best.geprueft === 0 ? 'alle Aussagen ungeprüft sind' : 'fast alle Aussagen ungeprüft sind'}, gibt die Suche keiner
              Methode die Klasse „gestützt“.{' '}
              <InfoKnopf thema="Symmetrisches Vertrauen" rechts>
                Umgekehrt schließt eine ungeprüfte harte Bedingung des Katalogs eine Methode nicht aus: Sie bleibt offen statt
                verletzt (symmetrisches Vertrauen). Weiche Vorbehalte des Katalogs stufen auch ungeprüft herab. Eine Zusage soll
                nie auf Daten ruhen, die niemand geprüft hat.
              </InfoKnopf>
            </p>
          </div>
        </div>
      </Abschnitt>

      {/* 4 Verträge */}
      <Abschnitt id="vertraege" titel="Drei Verträge: Anfrage, Katalog, Plan">
        <div className="fmt3-einstieg">
        <p className="fmt3-text">
          Die Systematik trennt, wer etwas sagt. Die Lehrkraft sagt in der Anfrage, was verlangt und was gegeben ist. Die
          Methodendatenbank sagt, was eine Methode bietet und braucht. Ein Plan würde sagen, was ein ganzer Ablauf zusagt. Alle
          drei verwenden dieselben Merkmale; deshalb lassen sie sich gegeneinander prüfen.
        </p>
        <div className="fmt3-vorgehen-bild">
            <GesamtbildGrafik
              daten={{
                merkmale: b.merkmale.length,
                sichten: sichtListe,
                vokabulare: b.vokabulare.length,
                eintraege: best.eintraege,
                aussagen: best.aussagen,
                geprueft: best.geprueft,
                klassen: klassenZahl,
                stufen: abgeleitet.diff.stufen.map((s) => s.titel),
                ketten: katalog?.ketten.length,
                lernzustaende: katalog ? valuesOf('lernzustand').length : undefined
              }}
            />
        </div>
        </div>
        <VertraegeGrafik daten={abgeleitet.vertraege} />
      </Abschnitt>

      {/* 5 Zusageklasse */}
      <Abschnitt id="zusageklasse" titel="Von der Angabe zur Zusageklasse">
        <p className="fmt3-text">
          Die Methodensuche läuft in festen Schritten. Am Ende steht für jede Methode eine von {klassenZahl} Zusageklassen. Nur
          „gestützt“ beschreibt eine Passung. Fehlende Angaben sind nie ein Fehler und schließen nie aus; sie halten Bedingungen
          offen und führen zu einer Rückfrage.
        </p>
        <ZusageklasseGrafik daten={abgeleitet.zusage} />
        <h3>Die Zusageklassen im Wortlaut der Oberfläche</h3>
        <dl aria-label="Zusageklassen" className="fmt3-dl fmt3-dl--breit">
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

      {/* 6 Binnendifferenzierung */}
      <Abschnitt id="differenzierung" titel="Binnendifferenzierung: Reihenfolge E50 und Zielwirkung F50">
        <div className="fmt3-nebeneinander">
          <p className="fmt3-text" style={{ marginTop: 0 }}>
            Braucht eine Teilgruppe etwas anderes, gilt eine feste Reihenfolge: zuerst ein anderer Zugang, dann eine Hilfe, dann
            eine Rolle, die weiter zur verlangten Handlung beiträgt, und erst zuletzt eine andere Methode. Eine Anpassung darf den
            Lernanspruch nicht still absenken. Teilgruppen gibt es nur als Anzahl mit Bedarf, nie als Angaben über einzelne
            Lernende.
          </p>
          <div className="card fmt3-merke">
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
          <ul style={{ ...text, fontSize: 14.5 }}>
            {(bk.binnendifferenzierung?.regeln ?? []).map((r) => (
              <li key={r.id}>
                <strong>{r.id}</strong> {r.regel}
              </li>
            ))}
          </ul>
        </details>
      </Abschnitt>

      {/* 7 Ablaufplanung */}
      <Abschnitt id="ablaufplanung" titel="Ablaufplanung: wie der Baukasten Methoden zu einem Ablauf zusammensetzt">
        <p className="fmt3-text">
          Der Baukasten setzt Methoden entlang einer Funktionskette zu einem Ablauf zusammen. Dafür nutzt er Operatoren,
          Lernzustände, Zielarten, Zeitanteile, Kompositions- und Passungsregeln.
        </p>
        <p className="card" style={{ padding: '10px 14px', borderLeft: '4px solid var(--dB)', maxWidth: 'none' }}>
          <strong>Ungeprüfte Ablaufvorlagen.</strong> Die Planstufe der Systematik (Komposition, Stufe 2) ist beschrieben, aber
          noch nicht abgenommen. Abläufe des Baukastens sind Vorlagen, keine Zusage: {uiT.zusagegrenzen.plan}
        </p>
        <Ablaufplanung />
      </Abschnitt>

      {/* 8 Merkmale */}
      <Abschnitt id="merkmale" titel={`Alle ${b.merkmale.length} Merkmale`}>
        <p className="fmt3-text">
          Die Tabelle nennt jedes Merkmal mit Sicht, Träger, Werttyp und Definition; über „+“ öffnen sich Beispiel,
          Gegenbeispiel und weitere Angaben. Nur {best.merkmaleMitAussagen} der {b.merkmale.length} Merkmale tragen heute Aussagen
          an Methoden; die übrigen beschreiben Anfrage und Plan.
        </p>
        <MerkmaleTabelle fmt3={b} />
      </Abschnitt>

      {/* 9 Vokabulare */}
      <Abschnitt id="vokabulare" titel={`${b.vokabulare.length} Vokabulare`}>
        <p className="fmt3-text">
          Wo ein Merkmal einen Begriff als Wert hat, stammt er aus einem kontrollierten Vokabular. Die {b.vokabulare.length}{' '}
          Vokabulare haben zusammen {zahl(begriffe)} Begriffe, jeder mit Definition und Gegenbeispiel. Die Kennungen (etwa{' '}
          <code>act.explain</code>) bleiben stabil, die Bezeichnungen dürfen sich ändern.
        </p>
        <Vokabulare fmt3={b} />
      </Abschnitt>

      {/* 10 Bestand */}
      <Abschnitt id="bestand" titel="Stand der Methodendatenbank">
        <div className="fmt3-kacheln">
          {[
            [zahl(best.eintraege), 'Einträge', best.alsHilfe ? `davon ${best.alsHilfe} als Hilfe statt als Methode zu führen` : ''],
            [zahl(best.aussagen), 'Aussagen', `${zahl(best.geprueft)} davon fachlich geprüft`],
            [`${best.merkmaleMitAussagen} von ${b.merkmale.length}`, 'Merkmale mit Aussagen', 'die übrigen beschreiben Anfrage und Plan']
          ].map(([z, t, u]) => (
            <div key={t} className="card" style={{ padding: 14 }}>
              <div style={{ fontFamily: 'var(--display)', fontSize: 28, fontWeight: 700 }}>{z}</div>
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
          <strong>Alle Aussagen sind ungeprüft.</strong> Die Suche braucht die Lernhandlung (F03): Nur Einträge mit gesetzter
          Lernhandlung kommen über eine „Idee“ hinaus, eine Lernhandlung als Vorschlag filtert nie.{' '}
          <InfoKnopf thema="Prüfstand">
            Geprüft ist eine Aussage erst mit registrierten, voneinander unabhängigen Prüfpersonen und Datum; für die
            Lernhandlung braucht es zwei Fachpersonen. Erst dann läuft die Suche im Modus „kuratiert“.
          </InfoKnopf>
        </p>
        <div className="fmt3-nebeneinander">
          <div>
            <h3>Lernhandlung der Einträge</h3>
            <SuchfaehigkeitBalken
              segmente={fmt3.SUCHSTAENDE.map((s) => ({ id: s, label: fmt3.suchstandKlartext(s), anzahl: best.suchfaehig[s] ?? 0 }))}
            />
          </div>
          <div>
            <h3>Aussagen je Merkmal</h3>
            <AussagenBalken zeilen={balken} sichten={sichtListe} />
          </div>
        </div>
      </Abschnitt>

      {/* 11 Grenzen */}
      <Abschnitt id="grenzen" titel={`Grenzen und offene Punkte von FMT ${b.version}`}>
        <ul aria-label="Grenzen" style={{ ...text, fontSize: 15, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <li>
            Alle {zahl(best.aussagen)} Aussagen der Methodendatenbank sind ungeprüft. Deshalb gibt die Suche heute keiner Methode die
            Klasse „gestützt“.
          </li>
          <li>
            Die fachliche Kuration steht aus: {zahl(best.suchfaehig.vorlaeufig ?? 0)} Einträge haben eine Lernhandlung, die nur eine KI
            geprüft hat (vorläufig), {zahl(best.suchfaehig.vorschlag ?? 0)} nur einen Vorschlag, {zahl(best.suchfaehig.nein ?? 0)} keine. Die
            neuen Aussagen aus 3.2 sind ebenso nur von einer KI geprüft; die Prüfung durch Fachpersonen steht aus.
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
          <li>Die Lizenz der Vokabulare und Schemas ist noch nicht entschieden.</li>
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
