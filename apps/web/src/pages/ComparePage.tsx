import { useSearchParams } from 'react-router-dom';
import { useCatalog } from '../data/CatalogContext.js';
import { useSuchdaten } from '../data/SuchdatenContext.js';
import { ProfileRadarSvg } from '../components/ProfileRadarSvg.js';
import { ControlBars } from '../components/ControlBars.js';
import { EvidenceBadge } from '../components/EvidenceBadge.js';
import { lernhandlungText } from '../components/suchkern/suchkernAnsicht.js';
import { suchkern, istHilfe, resolveKennung, type Baustein, type FacetMeta } from '@fmt/core';
import { eignungNachWFeld } from '../planner/methodeRaster.js';
import { EVIDENZBEZUG_KURZ } from '../planner/evidenz.js';
import '../styles/suchkern-anzeige.css';
import { InfoKnopf } from '../components/InfoKnopf.js';
import { ProfilVergleichGrafik, profilVergleich, type ProfilGruppe, type Spannen } from '../components/profil/ProfilVergleich.js';
import { useProfile } from '../data/ProfileContext.js';

function Werte({ werte }: { werte: string[] }) {
  if (!werte.length) return <span className="muted">keine Aussage</span>;
  if (werte.length === 1) return <>{werte[0]}</>;
  return (
    <ul>
      {werte.map((w, i) => (
        <li key={i}>{w}</li>
      ))}
    </ul>
  );
}

/** Erklärung der weiteren Angaben (früher als Absatz unter der Überschrift). */
export const ALTBESTAND_INFO = 'Angaben aus dem Baustein der Methode, die die Eigenschaften oben nicht zeigen. Der Ablaufplaner liest sie weiter.';
/** Lesehilfe zum Radar (früher als Kleingedrucktes unter der Grafik). */
export const RADAR_INFO =
  'Ordinale Achsen (A2 Engagement, B1 Anleitung, B2 Steuerung) zeigen die Ausprägungsstärke; kategoriale Achsen zeigen die Funktions-/Format-Bandbreite. Exakte Werte stehen in der Tabelle oben.';

export function ComparePage() {
  const { bundle, blocksById, search, labelOf, comparePair, setComparePair } = useCatalog();
  const [query, setQuery] = useSearchParams();
  const f3 = useSuchdaten();
  const profile = useProfile();
  if (!bundle || !search) return <div className="page-section">Lade…</div>;

  const sorted = [...bundle.bausteine].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  // Das Paar kommt aus der Adresse (teilbar), sonst aus dem Context; unbekannte Kennungen fallen auf den Context zurück.
  const finde = (k: string | null, ersatz: string, vorgabe: Baustein) =>
    (k && (blocksById.get(k) || blocksById.get(resolveKennung(k, bundle.weiterleitungen)))) || blocksById.get(ersatz) || vorgabe;
  const a = finde(query.get('a'), comparePair[0], sorted[0]);
  const b = finde(query.get('b'), comparePair[1], sorted[1]);
  const waehle = (neuA: string, neuB: string) => {
    setComparePair([neuA, neuB]);
    setQuery({ a: neuA, b: neuB }, { replace: true });
  };
  const a3 = f3.methode(a.kennung);
  const b3 = f3.methode(b.kennung);

  const facetVal = (x: Baustein, f: FacetMeta) => {
    const val = x[f.feld];
    if (f.feld === 'steuerung') {
      if (!x.steuerung) return '–';
      return ['organisation', 'lernweg', 'inhalt', 'sozial', 'bewertung']
        .map((d) => `${labelOf('steuerungsdimension', d)}: ${labelOf('steuerungstraeger', x.steuerung![d] || 'lehrkraft')}`)
        .join('; ');
    }
    if (!Array.isArray(val) || !val.length) return '–';
    return val.map((c) => labelOf(f.schema, String(c))).join(', ');
  };

  const codes = (x: string[] | undefined, scheme: string) => (x || []).map((c) => labelOf(scheme, c)).join(', ');
  const eintragsart = (x: Baustein) => (istHilfe(x) ? 'Hilfe (stützt Lernende in einer Methode)' : 'Methode (trägt eine Phase)');
  const eignung = (x: Baustein) =>
    eignungNachWFeld(x, bundle, labelOf)
      .flatMap((r) => r.zeilen)
      .filter((e) => e.art !== 'fachbereich')
      .map((e) => `${e.merkmal}: ${e.aussage.replace('Passt weniger zu: ', 'passt weniger zu ')} (Grundlage: ${e.grundlage})`)
      .join('; ') || 'keine Einschränkung erfasst';
  const ungeeignetFach = (x: Baustein) => {
    const g = x.eignungsgrund?.fachbereich;
    const liste = codes(x.fachbereichUngeeignet, 'fachbereich');
    return liste ? `${liste}${g ? ` (${g.text})` : ''}` : '–';
  };
  const evidenzBezug = (x: Baustein) =>
    (['methode', 'prinzip', 'programm'] as const)
      .filter((k) => (x.evidenz || []).some((e) => e.evidenzBezug === k))
      .map((k) => EVIDENZBEZUG_KURZ[k])
      .join(', ') || '–';
  const evidenzGrad = (x: Baustein) => {
    const g = search.bestGrade(x);
    return g ? `Grad ${g} (${x.evidenz.length} Einträge, ungeprüft)` : 'kein Evidenzeintrag';
  };
  const zeile = (label: string, f: (x: Baustein) => string) => ({ label, va: f(a), vb: f(b) });

  // Fields of the building block that the properties above do not show.
  const altRows: Array<{ label: string; va: string; vb: string; group?: boolean }> = [
    { label: 'Einordnung', va: '', vb: '', group: true },
    zeile('Eintragsart', eintragsart),
    zeile('Didaktischer Ansatz', (x) => codes(x.ansatz, 'ansatz') || '–'),
    zeile('Fachbereich', (x) => codes(x.fachbereich, 'fachbereich') || '–'),
    { label: 'Planung', va: '', vb: '', group: true },
    zeile('Vorbereitung', (x) => `${x.vorbereitungMin} min`),
    zeile('Vorbedingungen', (x) => codes(x.vorbedingung, 'lernzustand') || '–'),
    zeile('Nachbedingungen', (x) => codes(x.nachbedingung, 'lernzustand') || '–'),
    { label: 'Eignung', va: '', vb: '', group: true },
    zeile('Bildungsstufe und Vorwissen', eignung),
    zeile('Fachbereich ungeeignet', ungeeignetFach),
    { label: 'Evidenz (ungeprüft)', va: '', vb: '', group: true },
    zeile('Evidenzgrad (höchster Grad)', evidenzGrad),
    zeile('Evidenzbezug', evidenzBezug),
    { label: 'Kurzprofil', va: '', vb: '', group: true },
    ...bundle.facetten.map((f) => zeile(`${f.id} ${f.kurz}`, (x) => facetVal(x, f))),
    zeile('Q1 Kernkomponenten', (x) => x.kernkomponente.map((k) => k.name).join('; ') || '–'),
    zeile('Q3 Qualitätsrisiken', (x) => (x.qualitaetsrisiko || []).join('; ') || '–')
  ];

  const spannen = (x: Baustein): Spannen => ({
    personen: istHilfe(x) ? null : { min: x.gruppeMin, max: x.gruppeMax, einheit: 'Personen' },
    dauer: istHilfe(x) ? null : { min: x.dauerMin, max: x.dauerMax, einheit: 'Minuten' },
    termine: x.termineMin ?? null
  });
  const gruppen = profile.buendel
    ? profilVergleich(profile.anzeige(a.kennung), profile.anzeige(b.kennung), profile.buendel.wFelder, { a: spannen(a), b: spannen(b) })
    : null;
  const stand = (m: suchkern.Methode3Anzeige) => ({
    such: suchkern.suchstandKlartext(suchkern.suchstand(m)),
    lh: (f3.suchkern && lernhandlungText(m, f3.suchkern)) || 'keine angegeben',
    aussagen: `${m.merkmale.length} Aussagen`,
    kuration: `${m.kuration_offen.length} offene Kurationspunkte`
  });

  return (
    <div className="page-section">
      <h1>Methoden vergleichen</h1>
      <p className="muted" style={{ maxWidth: 'var(--prosa)' }}>
        Zwei Methoden nebeneinander, geordnet nach den Fragen des W-Rasters: je Facette die Werte beider Methoden im
        Klartext. Hervorgehobene Zeilen markieren Unterschiede. Alle Angaben sind ungeprüft. Hilfen sind in der Auswahl als
        „(Hilfe)“ gekennzeichnet: Sie tragen keine Phase.
      </p>

      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', margin: '18px 0' }}>
        <label style={{ fontFamily: 'var(--display)', fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 4, maxWidth: '100%' }}>
          Methode A
          <select value={a.kennung} onChange={(e) => waehle(e.target.value, b.kennung)} style={{ maxWidth: '100%' }}>
            {sorted.map((x) => (
              <option key={x.kennung} value={x.kennung} data-katalogtext>
                {istHilfe(x) ? `${x.name} (Hilfe)` : x.name}
              </option>
            ))}
          </select>
        </label>
        <label style={{ fontFamily: 'var(--display)', fontWeight: 600, display: 'flex', flexDirection: 'column', gap: 4, maxWidth: '100%' }}>
          Methode B
          <select value={b.kennung} onChange={(e) => waehle(a.kennung, e.target.value)} style={{ maxWidth: '100%' }}>
            {sorted.map((x) => (
              <option key={x.kennung} value={x.kennung} data-katalogtext>
                {istHilfe(x) ? `${x.name} (Hilfe)` : x.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {gruppen && (
        <section style={{ marginBottom: 32 }}>
          <ProfilVergleichGrafik gruppen={gruppen} nameA={a.name} nameB={b.name} />
        </section>
      )}

      <section data-suchkern-bereich>
        <h2>Eigenschaften im Vergleich</h2>
        {!gruppen ? (
          <p className="muted">{profile.loading ? 'Die Eigenschaften werden geladen …' : (profile.error ?? 'Die Eigenschaften sind gerade nicht verfügbar.')}</p>
        ) : (
          <div className="scroll">
            <table aria-label="Eigenschaften im Vergleich" className="suchkern-vergleich">
              <thead>
                <tr>
                  <th style={{ width: '28%' }}>Facette</th>
                  <th data-katalogtext>{a.name}</th>
                  <th data-katalogtext>{b.name}</th>
                </tr>
              </thead>
              <tbody>
                {a3 && b3 && f3.suchkern && (
                  <tr>
                    <th colSpan={3} scope="colgroup" style={{ background: 'var(--surface)' }}>
                      Stand der Angaben <span className="muted">{f3.suchkern.uiTexte.datengrundlage['ungeprüft']}</span>
                    </th>
                  </tr>
                )}
                {a3 && b3 && (
                  [
                    ['Suchfähigkeit', 'such'],
                    ['Lernhandlung', 'lh'],
                    ['Umfang', 'aussagen'],
                    ['Kuration', 'kuration']
                  ] as const
                ).map(([label, k]) => {
                  const va = stand(a3)[k];
                  const vb = stand(b3)[k];
                  return (
                    <tr key={k} className={va !== vb ? 'diff' : ''}>
                      <td style={{ fontFamily: 'var(--display)', fontWeight: 600 }}>{label}</td>
                      <td>{va}</td>
                      <td>{vb}</td>
                    </tr>
                  );
                })}
                {gruppen.map((g) => (
                  <GruppeZeilen key={g.id} g={g} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section style={{ marginTop: 32 }}>
        <div className="titel-mit-info">
          <h2>Weitere Angaben des Bausteins</h2>
          <InfoKnopf thema="Weitere Angaben des Bausteins">{ALTBESTAND_INFO}</InfoKnopf>
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th style={{ width: '28%' }}>Angabe</th>
                <th data-katalogtext>{a.name}</th>
                <th data-katalogtext>{b.name}</th>
              </tr>
            </thead>
            <tbody>
              {altRows.map((r) =>
                r.group ? (
                  <tr key={`g-${r.label}`}>
                    <th colSpan={3} scope="colgroup" style={{ fontFamily: 'var(--display)', background: 'var(--surface)' }}>
                      {r.label}
                    </th>
                  </tr>
                ) : (
                  <tr key={r.label} className={r.va !== r.vb ? 'diff' : ''}>
                    <td style={{ fontFamily: 'var(--display)', fontWeight: 600 }}>{r.label}</td>
                    <td>{r.va}</td>
                    <td>{r.vb}</td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>

        <details style={{ marginTop: 12 }}>
          <summary style={{ fontFamily: 'var(--display)', fontWeight: 600, cursor: 'pointer' }}>
            Kurzprofil im Netz und Steuerungsprofile
          </summary>
          <div className="split-2" style={{ marginTop: 12 }}>
            <div className="card" style={{ padding: 18 }}>
              <div className="titel-mit-info" style={{ justifyContent: 'center' }}>
                <h3>Kurzprofil im Netz</h3>
                <InfoKnopf thema="Lesehilfe Radar" rechts>
                  {RADAR_INFO}
                </InfoKnopf>
              </div>
              <ProfileRadarSvg baustein={a} compareWith={b} facetten={bundle.facetten} mode="full" />
              <div style={{ display: 'flex', justifyContent: 'center', gap: 18, fontFamily: 'var(--display)', fontSize: 14, marginTop: 8, flexWrap: 'wrap' }}>
                <span>
                  <strong style={{ color: 'var(--dA)' }}>━━</strong> {a.name} <EvidenceBadge grade={search.bestGrade(a)} />
                </span>
                <span>
                  <strong style={{ color: 'var(--dD)' }}>╌╌</strong> {b.name} <EvidenceBadge grade={search.bestGrade(b)} />
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="card" style={{ padding: 16 }}>
                <h3>Steuerungsprofil: {a.name}</h3>
                <ControlBars steuerung={a.steuerung} />
              </div>
              <div className="card" style={{ padding: 16 }}>
                <h3>Steuerungsprofil: {b.name}</h3>
                <ControlBars steuerung={b.steuerung} />
              </div>
            </div>
          </div>
        </details>
      </section>
    </div>
  );
}

function GruppeZeilen({ g }: { g: ProfilGruppe }) {
  return (
    <>
      <tr>
        <th colSpan={3} scope="colgroup" style={{ background: 'var(--surface)' }}>
          {g.label} {g.frage && <span className="muted">{g.frage}</span>}
        </th>
      </tr>
      {g.zeilen.map((z) => (
        <tr key={z.id} data-testid={`vergleich-${z.id}`} className={z.status !== 'gleich' ? 'diff' : ''}>
          <td style={{ fontFamily: 'var(--display)', fontWeight: 600 }}>{z.label}</td>
          <td>
            <Werte werte={z.a} />
          </td>
          <td>
            <Werte werte={z.b} />
          </td>
        </tr>
      ))}
    </>
  );
}
