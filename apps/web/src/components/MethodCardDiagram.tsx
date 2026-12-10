import type { Baustein } from '@fmt/core';

interface Props {
  baustein: Baustein;
  labelOf: (schemeId: string, code: string) => string;
}

const ENGAGEMENT_LEVEL: Record<string, number> = {
  passiv: 1,
  aktiv: 2,
  konstruktiv: 3,
  interaktiv: 4
};

/** Lenkung der Methode: Farbe aus der Legende der Karten (explizit, geleitet, offen, offen → explizit). */
function lenkung(anleitung: string[]): { farbe: string; label: string } {
  if (anleitung.includes('offen') && anleitung.includes('explizit')) return { farbe: 'var(--dD)', label: 'offen → explizit' };
  if (anleitung.includes('offen')) return { farbe: 'var(--dB)', label: 'offen' };
  if (anleitung.includes('geleitet')) return { farbe: 'var(--dC)', label: 'geleitet' };
  return { farbe: 'var(--dA)', label: 'explizit' };
}

function sozialform(interaktion: string[]): string {
  if (interaktion.some((x) => x.startsWith('kleingruppe'))) return 'Gruppe';
  if (interaktion.includes('partner')) return 'Partner';
  if (interaktion.some((x) => x.startsWith('plenum'))) return 'Plenum';
  return 'Einzel';
}

const MAX_KREISE = 8;

/**
 * Kleine Ablaufgrafik auf jeder Methodenkarte: nummerierte Schritte (Kreise in der Lenkungsfarbe) oder die Plätze einer
 * Rahmenmethode, dazu Aktivitätsgrad (ICAP) als Vier-Stufen-Leiste und Sozialform, Lenkung, Rhythmus als Text.
 * Keine gekürzten Wörter: Die Schritte selbst stehen auf der Methodenseite.
 */
export function MethodCardDiagram({ baustein, labelOf }: Props) {
  const l = lenkung(baustein.anleitung || []);
  const stufe = Math.max(1, ...(baustein.engagement || []).map((e) => ENGAGEMENT_LEVEL[e] || 2));
  const aktivitaet = baustein.engagement?.length ? labelOf('engagement', baustein.engagement[baustein.engagement.length - 1]) : 'aktiv';
  const plaetze = baustein.slot ?? [];
  const schritte = baustein.durchfuehrung ?? [];
  const verteilt = (baustein.sequenz || []).includes('verteilt') || (baustein.sequenz || []).includes('verschachtelt');
  const meta = [sozialform(baustein.interaktion || []), l.label, verteilt ? 'verteilt' : '', baustein.ki ? 'mit KI' : ''].filter(Boolean);
  const ablaufText = plaetze.length
    ? `Rahmen mit ${plaetze.length} ${plaetze.length === 1 ? 'Platz' : 'Plätzen'}`
    : `${schritte.length} ${schritte.length === 1 ? 'Schritt' : 'Schritte'}`;

  return (
    <div
      className="mkd"
      role="img"
      aria-label={`${ablaufText}; Aktivität: ${aktivitaet}; ${meta.join(', ')}`}
      style={{ ['--mkd-farbe' as string]: l.farbe }}
    >
      <div className="mkd-zeile">
        {plaetze.length ? (
          <span className="mkd-plaetze">
            <span className="mkd-zahl">
              {plaetze.length} {plaetze.length === 1 ? 'Platz' : 'Plätze'}
            </span>
          </span>
        ) : (
          <span className="mkd-ablauf">
            <span className="mkd-kreise">
              {schritte.slice(0, MAX_KREISE).map((_, i) => (
                <span key={i} className="mkd-schritt">
                  {i + 1}
                </span>
              ))}
            </span>
            <span className="mkd-zahl">{ablaufText}</span>
          </span>
        )}
        <span className="mkd-icap" title={`Aktivitätsgrad (ICAP): ${aktivitaet}`}>
          <span className="mkd-icap-balken" aria-hidden="true">
            {[1, 2, 3, 4].map((s) => (
              <span key={s} className={s <= stufe ? 'an' : ''} style={{ height: 4 + s * 3 }} />
            ))}
          </span>
        </span>
      </div>
      {plaetze.length > 0 && <div className="mkd-platznamen">{plaetze.map((p) => p.name).join(' → ')}</div>}
      <div className="mkd-meta">{[aktivitaet, ...meta].join(' · ')}</div>
    </div>
  );
}
