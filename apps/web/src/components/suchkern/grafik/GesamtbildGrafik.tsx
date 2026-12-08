import { GrafikRahmen, PfeilMarker, TextZeilen, umbrechen, useBreite } from './gemeinsam.js';
import '../../../styles/suchkern-anzeige.css';

export interface GesamtbildDaten {
  facetten: number;
  /** W-Felder in ihrer Reihenfolge; „vorschlag“ = die Planung schlägt vor, sonst gibt die Anfrage vor. */
  wFelder: Array<{ id: string; name: string; planung?: 'gegeben' | 'vorschlag' }>;
  vokabulare: number;
  /** Einträge der Methodenprofile. */
  eintraege: number;
  aussagen: number;
  geprueft: number;
  /** Zahl der Zusageklassen. */
  klassen: number;
  /** Reihenfolge der Anpassungen im Klartext. */
  stufen: string[];
  /** Ablaufplanung des Baukastens (fehlt, solange der Katalog lädt). */
  ketten?: number;
  lernzustaende?: number;
}

const zahl = (n: number) => n.toLocaleString('de-DE');

interface Kasten {
  id: string;
  /** Sprungziel auf der Seite. */
  ziel: string;
  titel: string;
  zeilen: string[];
  /** Spezifiziert, aber nicht umgesetzt: gestrichelter Rand. */
  offen?: boolean;
}

/** Grenzen der Schriftgröße: das längste Wort muss in die Breite passen, sonst wird die Schrift kleiner. */
const FAKTOR = 0.5;
function passend(text: string, breite: number, max: number, min: number) {
  const laengstes = Math.max(1, ...text.split(/\s+/).map((w) => w.length));
  return Math.max(min, Math.min(max, breite / (laengstes * FAKTOR)));
}

interface Gesetzt {
  k: Kasten;
  x: number;
  w: number;
  titelSchrift: number;
  titelZ: string[];
  textSchrift: number;
  textZ: string[];
  leiste: boolean;
  hoehe: number;
}

/**
 * Gesamtbild der Systematik bei den Verträgen: Facetten in neun W-Feldern beschreiben Anfrage, Katalog und Plan; der
 * Katalog besteht aus Aussagen; die Prüfung der Anfrage gegen die Aussagen ergibt je Methode eine Zusageklasse,
 * Teilgruppen folgen der Reihenfolge der Anpassungen; der Plan stützt sich heute nur auf ungeprüfte Ablaufvorlagen.
 * Jeder Kasten ist ein Link zu seinem Abschnitt.
 */
export function GesamtbildGrafik({ daten }: { daten: GesamtbildDaten }) {
  const [ref, W] = useBreite(480);
  const eng = W < 440;
  const gap = eng ? 10 : 12;
  const vgap = 28;
  const pad = eng ? 8 : 10;
  const cw = (W - 2 * gap) / 3;
  const spalteX = [0, cw + gap, 2 * (cw + gap)];

  const d = daten;
  const kaesten: Record<string, Kasten> = {
    facetten: {
      id: 'facetten',
      ziel: 'w-felder',
      titel: `${d.facetten} Facetten in ${d.wFelder.length} W-Feldern`,
      zeilen: [`${d.vokabulare} Vokabulare. Dieselben W-Felder ordnen Anfrage, Katalog und Plan.`]
    },
    anfrage: { id: 'anfrage', ziel: 'vertraege', titel: 'Anfrage', zeilen: ['Lehrkraft: Anforderungen, Fakten, Kontext'] },
    katalog: { id: 'katalog', ziel: 'vertraege', titel: 'Katalog', zeilen: [`Methodenprofile mit ${zahl(d.eintraege)} Einträgen`] },
    plan: { id: 'plan', ziel: 'vertraege', titel: 'Plan', zeilen: ['Baukasten, ohne Planzusage'], offen: true },
    aussagen: {
      id: 'aussagen',
      ziel: 'aussage',
      titel: `${zahl(d.aussagen)} Aussagen`,
      zeilen: [`mit Rolle, Aussageart, Kraft und Prüfstand; ${zahl(d.geprueft)} geprüft`]
    },
    vorlagen: {
      id: 'vorlagen',
      ziel: 'ablaufplanung',
      titel: 'Ablaufvorlagen',
      zeilen: [
        d.ketten !== undefined && d.lernzustaende !== undefined
          ? `${d.ketten} Ablaufmuster, ${d.lernzustaende} Lernzustände`
          : 'Ablaufmuster und Lernzustände',
        'ungeprüft; Komposition K1–K9 nicht umgesetzt'
      ]
    },
    zusage: {
      id: 'zusage',
      ziel: 'zusageklasse',
      titel: `${d.klassen} Zusageklassen`,
      zeilen: ['je Methode; nur „gestützt“ beschreibt eine Passung']
    },
    teilgruppen: {
      id: 'teilgruppen',
      ziel: 'differenzierung',
      titel: 'Teilgruppen',
      zeilen: [`Reihenfolge der Anpassungen: ${d.stufen.join(', ')}`]
    }
  };

  const setze = (k: Kasten, x: number, w: number, leiste = false): Gesetzt => {
    const innen = w - 2 * pad;
    const titelSchrift = passend(k.titel, innen, eng ? 14.5 : 16, 11);
    const titelZ = umbrechen(k.titel, Math.max(4, Math.floor(innen / (titelSchrift * FAKTOR))));
    const textSchrift = passend(k.zeilen.join(' '), innen, eng ? 12.5 : 13.5, 10.5);
    const jeZeile = Math.max(4, Math.floor(innen / (textSchrift * FAKTOR)));
    const textZ = k.zeilen.flatMap((z) => umbrechen(z, jeZeile));
    const th = Math.round(titelSchrift * 1.25);
    const lh = Math.round(textSchrift * 1.3);
    const hoehe = pad + 4 + titelZ.length * th + (leiste ? 22 : 0) + 4 + textZ.length * lh + pad - 2;
    return { k, x, w, titelSchrift, titelZ, textSchrift, textZ, leiste, hoehe };
  };

  const zweiSpalten = 2 * cw + gap;
  const r1 = [setze(kaesten.facetten, 0, W, true)];
  const r2 = [setze(kaesten.anfrage, spalteX[0], cw), setze(kaesten.katalog, spalteX[1], cw), setze(kaesten.plan, spalteX[2], cw)];
  const aussagen = setze(kaesten.aussagen, spalteX[1], cw);
  const vorlagen = setze(kaesten.vorlagen, spalteX[2], cw);
  const zusage = setze(kaesten.zusage, 0, zweiSpalten);
  const teil = setze(kaesten.teilgruppen, 0, W);

  // Beschriftung der Prüfung zwischen der Linie der Anfrage und dem Kasten der Aussagen.
  const xAnfrage = spalteX[0] + Math.min(22, cw * 0.18);
  const xAussagen = spalteX[1] + cw / 2;
  const labelMitte = (xAnfrage + spalteX[1]) / 2;
  const labelBreite = spalteX[1] - xAnfrage - 12;
  const labelSchrift = passend('Prüfung je Bedingung', labelBreite, 12.5, 10);
  const labelZ = umbrechen('Prüfung je Bedingung', Math.max(4, Math.floor(labelBreite / (labelSchrift * FAKTOR))));
  const labelH = labelZ.length * Math.round(labelSchrift * 1.3);

  const y1 = 0;
  const h1 = r1[0].hoehe;
  const y2 = y1 + h1 + vgap;
  const h2 = Math.max(...r2.map((g) => g.hoehe));
  const y3 = y2 + h2 + vgap;
  const h3 = Math.max(aussagen.hoehe, labelH + 8);
  const y4 = y3 + h3 + vgap;
  const h4 = Math.max(zusage.hoehe, vorlagen.hoehe - h3 - vgap);
  const hVorlagen = h3 + vgap + h4;
  const y5 = y4 + h4 + vgap;
  const h5 = teil.hoehe;
  const H = y5 + h5 + 2;

  const pfeil = 'url(#gesamtbild-pfeil)';
  const linie = (x1: number, ya: number, x2: number, yb: number, key: string) => (
    <path key={key} d={`M${x1} ${ya}L${x2} ${yb}`} stroke="var(--ink-2)" strokeWidth={1.25} fill="none" markerEnd={pfeil} />
  );

  const zeichne = (g: Gesetzt, y: number, h: number) => {
    const th = Math.round(g.titelSchrift * 1.25);
    const lh = Math.round(g.textSchrift * 1.3);
    const yTitel = y + pad + 4 + g.titelSchrift * 0.9;
    const yLeiste = y + pad + 4 + g.titelZ.length * th + 4;
    const yText = y + pad + 4 + g.titelZ.length * th + (g.leiste ? 22 : 0) + 4 + g.textSchrift * 0.95;
    const satz = `${g.k.titel}: ${g.k.zeilen.join(' ')}`;
    return (
      <a key={g.k.id} href={`#${g.k.ziel}`} aria-label={satz} className="suchkern-gesamtbild-link">
        <rect className="fokus" x={g.x - 3} y={y - 3} width={g.w + 6} height={h + 6} rx={10} fill="none" />
        <rect className="kasten" x={g.x + 0.5} y={y + 0.5} width={g.w - 1} height={h - 1} rx={8} strokeDasharray={g.k.offen ? '5 3' : undefined} />
        <TextZeilen zeilen={g.titelZ} x={g.x + pad} y={yTitel} schrift={g.titelSchrift} zeilenhoehe={th} gewicht={700} />
        {g.leiste && <WFeldLeiste x={g.x + pad} y={yLeiste} breite={g.w - 2 * pad} wFelder={d.wFelder} />}
        <TextZeilen zeilen={g.textZ} x={g.x + pad} y={yText} schrift={g.textSchrift} zeilenhoehe={lh} className="t2" />
      </a>
    );
  };

  const mitte = (g: Gesetzt) => g.x + g.w / 2;
  const unten1 = y1 + h1;

  const beschreibung =
    `${d.facetten} Facetten in ${d.wFelder.length} W-Feldern beschreiben Anfrage, Katalog und Plan. ` +
    `Der Katalog besteht aus ${zahl(d.aussagen)} Aussagen, ${zahl(d.geprueft)} davon geprüft. ` +
    `Die Anfrage wird je Bedingung gegen die Aussagen geprüft; das ergibt je Methode eine von ${d.klassen} Zusageklassen. ` +
    `Für Teilgruppen gilt die Reihenfolge der Anpassungen: ${d.stufen.join(', ')}. ` +
    'Der Plan stützt sich heute nur auf ungeprüfte Ablaufvorlagen; eine Planzusage gibt es nicht.';

  return (
    <GrafikRahmen
      breiteRef={ref}
      label="Grafik: Die Systematik auf einen Blick"
      beschriftung={<>Die Teile der Systematik und wie sie zusammenhängen. Ein Kasten führt zu seinem Abschnitt; gestrichelt heißt: nicht umgesetzt.</>}
    >
      <svg className="suchkern-gesamtbild" viewBox={`-4 -4 ${W + 8} ${H + 8}`} role="group" aria-labelledby="gesamtbild-titel" aria-describedby="gesamtbild-desc">
        <title id="gesamtbild-titel">Die Systematik auf einen Blick</title>
        <desc id="gesamtbild-desc">{beschreibung}</desc>
        <PfeilMarker id="gesamtbild-pfeil" />

        {/* Verbindungen zuerst, damit die Kästen darüber liegen. */}
        {r2.map((g) => linie(mitte(g), unten1, mitte(g), y2 - 2, `m-${g.k.id}`))}
        {linie(mitte(r2[1]), y2 + h2, mitte(aussagen), y3 - 2, 'k-a')}
        {linie(mitte(vorlagen), y3, mitte(r2[2]), y2 + h2 + 2, 'v-p')}
        {linie(xAnfrage, y2 + h2, xAnfrage, y4 - 2, 'an-z')}
        {linie(xAussagen, y3 + h3, xAussagen, y4 - 2, 'au-z')}
        {linie(mitte(zusage), y4 + h4, mitte(zusage), y5 - 2, 'z-t')}
        <TextZeilen
          zeilen={labelZ}
          x={labelMitte}
          y={y3 + (h3 - labelH) / 2 + labelSchrift}
          schrift={labelSchrift}
          zeilenhoehe={Math.round(labelSchrift * 1.3)}
          className="t2"
          anker="middle"
        />

        {zeichne(r1[0], y1, h1)}
        {r2.map((g) => zeichne(g, y2, h2))}
        {zeichne(aussagen, y3, h3)}
        {zeichne(vorlagen, y3, hVorlagen)}
        {zeichne(zusage, y4, h4)}
        {zeichne(teil, y5, h5)}
      </svg>
    </GrafikRahmen>
  );
}

/**
 * Die W-Felder als Reihe kleiner Felder im obersten Kasten: blau, was die Anfrage vorgibt, ocker, wofür die Planung
 * Vorschläge macht. Farbe trägt keine eigene Aussage; die Beschriftung steht in der Übersicht im Seitenkopf.
 */
function WFeldLeiste({ x, y, breite, wFelder }: { x: number; y: number; breite: number; wFelder: GesamtbildDaten['wFelder'] }) {
  const n = Math.max(1, wFelder.length);
  const luecke = 3;
  const w = (breite - luecke * (n - 1)) / n;
  return (
    <g aria-hidden="true">
      {wFelder.map((f, i) => (
        <rect key={f.id} x={x + i * (w + luecke)} y={y + 4} width={w} height={10} rx={2} fill={f.planung === 'vorschlag' ? 'var(--dB)' : 'var(--dA)'} />
      ))}
    </g>
  );
}
