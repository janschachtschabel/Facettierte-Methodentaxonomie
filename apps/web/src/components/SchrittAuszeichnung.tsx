import { fmt4, type CatalogBundle } from '@fmt/core';
import { bezeichner } from './systematik/MaterialEntwurf.js';
import { useMethodenProfil } from '../data/methodenProfil.js';

const ICAP_TEXT: Record<fmt4.IcapStufe, string> = {
  passiv: 'aufnehmen',
  aktiv: 'selbst tun',
  konstruktiv: 'eigenes erzeugen',
  interaktiv: 'gemeinsam erzeugen'
};
const BLOOM_TEXT: Record<string, string> = {
  erinnern: 'erinnern',
  verstehen: 'verstehen',
  anwenden: 'anwenden',
  analysieren: 'analysieren',
  bewerten: 'bewerten',
  erschaffen: 'erschaffen'
};
const NACHWEIS_TEXT: Record<string, string> = {
  'evidence.work_sample': 'Arbeitsprodukt',
  'evidence.performance': 'Vorführung',
  'evidence.response': 'Antwort',
  'evidence.self_report': 'Selbsteinschätzung'
};

/**
 * Was die Ablaufschritte anregen können (Literaturprüfung 11.12.2026, P9/P10/P13): Modus nach ICAP je Schritt und ein
 * Abgleich von Ziel, Tun und Nachweis. Regelbasiert aus den Lernhandlungen abgeleitet, ungeprüft; wirkt nicht auf die Planung.
 */
export function SchrittAuszeichnung({
  kennung,
  labelFunktion,
  bundle
}: {
  kennung: string;
  labelFunktion: (code: string) => string;
  bundle?: CatalogBundle | null;
}) {
  const { profil } = useMethodenProfil(kennung);
  if (!profil) return null;
  const marken = fmt4.schrittMarken(profil).filter((m) => m.icap);
  const entwurf = bundle?.materialEntwurf;
  const name = entwurf ? bezeichner(entwurf) : (_v: string, c: string) => c;
  const fluss = new Map(fmt4.schrittfluss(profil, entwurf?.auszeichnung.methoden[kennung]?.plaetze ?? []).map((f) => [f.nr, f]));
  const flussText = (nr: number): string => {
    const f = fluss.get(nr);
    if (!f) return '';
    const braucht = f.braucht.map((x) =>
      x.art === 'material' ? `${name('materialfunktion', x.funktion)} (${name('materialherkunft', x.herkunft)})` : `Ergebnis aus Schritt ${x.ausSchritt}`
    );
    const erzeugt = f.erzeugt.some((x) => x.art === 'ergebnis') ? ['ein Arbeitsergebnis'] : [];
    return [braucht.length ? `braucht ${braucht.join(', ')}` : '', erzeugt.length ? `erzeugt ${erzeugt.join(', ')}` : ''].filter(Boolean).join(' · ');
  };
  if (!marken.length) return null;
  const haupt = fmt4.hauptfunktion(profil);
  const al = fmt4.alignment(profil);
  const ablauf = fmt4.ablaufoperatoren(profil).filter((o) => o !== 'flow.sequence');
  const wer = fmt4.zuteilung(profil);
  const gruppen = fmt4.gruppenbildung(profil);
  const nachweis = profil.aussagen.filter((a) => a.facette === 'evidence.method' && a.stand === 'aktiv').map((a) => NACHWEIS_TEXT[String(a.wert)] ?? String(a.wert));
  return (
    <details className="card methode-schritt-auszeichnung" style={{ padding: '10px 14px' }}>
      <summary style={{ cursor: 'pointer' }}>
        <strong>Was die Schritte anregen können</strong>
        {haupt && <span className="muted"> · Hauptfunktion: {labelFunktion(haupt)}</span>}
      </summary>
      <p className="muted" style={{ fontSize: 14 }}>
        Aus den Lernhandlungen jedes Schritts abgeleitet (nach Chi &amp; Wylie: aufnehmen, selbst tun, eigenes erzeugen, gemeinsam erzeugen). Das ist ein
        Potenzial: ob es eintritt, hängt von der Umsetzung ab. Dazu, was ein Schritt braucht (Material oder ein Ergebnis eines früheren Schritts) und was er erzeugt. Ungeprüft; wirkt nicht auf Suche und Planung.
      </p>
      <ol style={{ fontSize: 14 }} aria-label="Modus je Schritt">
        {marken.map((m) => (
          <li key={m.nr} value={m.nr}>
            <span data-katalogtext>{m.text}</span> <span className="chip chip-a">kann anregen: {ICAP_TEXT[m.icap!]}</span>
            {flussText(m.nr) && <span className="muted" data-testid="schrittfluss"> · {flussText(m.nr)}</span>}
          </li>
        ))}
      </ol>
      {(ablauf.length > 0 || wer || gruppen) && (
        <p style={{ fontSize: 14 }} data-testid="ablaufform">
          <strong>Ablaufform:</strong>{' '}
          {ablauf.length > 0 ? ablauf.map((o) => fmt4.OPERATOR_TEXT[o]).join(', ') : fmt4.OPERATOR_TEXT['flow.sequence']}
          {wer && <>; bei unterschiedlichen Angeboten: {fmt4.ZUTEILUNG_TEXT[wer]}</>}
          {gruppen && <>; Gruppen {fmt4.GRUPPEN_TEXT[gruppen]}</>}. <span className="muted">Aus Texten und Entscheidungsrecht abgeleitet, ungeprüft.</span>
        </p>
      )}
      {al.ablaufStufe && (
        <p style={{ fontSize: 14, marginBottom: 0 }}>
          <strong>Ziel, Tun und Nachweis:</strong> Die Schritte reichen bis „{BLOOM_TEXT[al.ablaufStufe]}“
          {nachweis.length > 0 && <>, der Lernerfolg zeigt sich als {nachweis.join(' oder ')}</>}.
          {al.zielUeberAblauf.length > 0 && (
            <> Die Methode nennt auch „{al.zielUeberAblauf.map((x) => BLOOM_TEXT[x] ?? x).join('“, „')}“; dafür braucht es einen Schritt, der das verlangt.</>
          )}
          {al.nachweisOhneHandlung.length > 0 && (
            <> Für „{al.nachweisOhneHandlung.map((x) => NACHWEIS_TEXT[x] ?? x).join('“, „')}“ fehlt ein Schritt, in dem es entsteht.</>
          )}
        </p>
      )}
    </details>
  );
}
