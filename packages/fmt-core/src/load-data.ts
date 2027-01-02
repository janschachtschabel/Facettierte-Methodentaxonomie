import fs from 'node:fs';
import path from 'node:path';
import type { OehSubjectCrosswalk } from './fach.js';
import type { WloMaterialrollen } from './types.js';
import type { MaterialAuszeichnung, MaterialVokabulare } from './materialentwurf.js';
import type { QualitaetEntwurf } from './fmt4/qualitaet.js';
import type { SchrittTexte } from './ausgestaltung.js';
import type { Kettenmodell } from './kettenmodell.js';
import type { Ansatzfamilie, Ansatzwerte } from './ansatzwerte.js';
import type { Kettenwerte } from './kettenwerte.js';
import { elementwahlAus, type Elementgewichte } from './elementgewichte.js';
import type { Methodenmodell } from './methodenmodell.js';
import type { Methodenwerte } from './methodenwerte.js';
import type { Phasenteil } from './phasenteil.js';
import type { Schrittwerte } from './schrittwerte.js';
import type { Stufendauern } from './stufendauer.js';
import type { OffeneMerkmale } from './zweiter-plan.js';
import type { Arrangement, Aussageart, Baustein, FacetMeta, FmtData, FmtMeta, Funktionskette, Passungsregel, Merkmal, Scheme, PlanungsprofileRegelsatz, TeilgruppenRegelsatz, WFeld } from './types.js';

export function loadFmtData(dataDir: string): FmtData {
  const readJson = <T>(rel: string): T => JSON.parse(fs.readFileSync(path.join(dataDir, rel), 'utf8')) as T;
  const meta = readJson<FmtMeta>('meta.json');
  const vocab = readJson<{ schemes: Scheme[]; facetten: FacetMeta[]; wfelder: WFeld[]; arten: Aussageart[]; merkmale: Merkmal[] }>('vocab.json');
  const ketten = readJson<Funktionskette[]>('ketten.json');
  const regeln = readJson<Passungsregel[]>('regeln.json');
  const teilgruppen = readJson<TeilgruppenRegelsatz>('teilgruppen.json');
  const planungsprofile = readJson<PlanungsprofileRegelsatz>('planungsprofile.json');

  const bausteineDir = path.join(dataDir, 'bausteine');
  const bausteine = fs
    .readdirSync(bausteineDir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(bausteineDir, f), 'utf8')) as Baustein);

  const beispieleDir = path.join(dataDir, 'beispiele');
  const beispiele = fs
    .readdirSync(beispieleDir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(beispieleDir, f), 'utf8')) as Arrangement);

  const faecherPath = path.join(dataDir, 'crosswalk', 'oeh-faecher.json');
  const faecherFile = fs.existsSync(faecherPath) ? readJson<OehSubjectCrosswalk>('crosswalk/oeh-faecher.json') : undefined;
  const faecher = faecherFile && { schulfaecher: faecherFile.schulfaecher, hochschulfaecher: faecherFile.hochschulfaecher };

  const weiterleitungen = fs.existsSync(path.join(dataDir, 'weiterleitungen.json'))
    ? readJson<Record<string, string>>('weiterleitungen.json')
    : undefined;

  const rollenPath = path.join(dataDir, 'crosswalk', 'wlo-materialrollen.json');
  const wloMaterialrollen = fs.existsSync(rollenPath) ? readJson<WloMaterialrollen>('crosswalk/wlo-materialrollen.json') : undefined;

  // Materialanbindung, Entwurf (data/entwurf): nur Beschreibung, wirkt nicht auf Suche und Planung.
  const entwurfVok = path.join(dataDir, 'entwurf', 'materialvokabulare.json');
  const entwurfAus = path.join(dataDir, 'entwurf', 'materialauszeichnung.json');
  const materialEntwurf =
    fs.existsSync(entwurfVok) && fs.existsSync(entwurfAus)
      ? { vokabulare: readJson<MaterialVokabulare>('entwurf/materialvokabulare.json'), auszeichnung: readJson<MaterialAuszeichnung>('entwurf/materialauszeichnung.json') }
      : undefined;

  // Qualitätshinweise nach Basisdimensionen, Entwurf (data/entwurf): nur Anzeige.
  const qualitaetPfad = path.join(dataDir, 'entwurf', 'qualitaetshinweise.json');
  const qualitaetEntwurf = fs.existsSync(qualitaetPfad) ? readJson<QualitaetEntwurf>('entwurf/qualitaetshinweise.json') : undefined;

  // Schritttexte der Sofort-Ausarbeitung ohne LLM, Entwurf (data/entwurf): wirken nur auf Texte, nicht auf die Planung.
  const schrittPfad = path.join(dataDir, 'entwurf', 'schritttexte.json');
  const schrittTexte = fs.existsSync(schrittPfad) ? readJson<SchrittTexte>('entwurf/schritttexte.json') : undefined;

  // Gelernte Kettenwahl (Kettenfix 2026-12-16), optional.
  const kettenmodell = fs.existsSync(path.join(dataDir, 'kettenmodell.json')) ? readJson<Kettenmodell>('kettenmodell.json') : undefined;
  // Gelernte Methodenreihenfolge je Kettenschritt (Kettenfix 2026-12-17), optional.
  const methodenmodell = fs.existsSync(path.join(dataDir, 'methodenmodell.json')) ? readJson<Methodenmodell>('methodenmodell.json') : undefined;
  // Wertebasierte Kettenwahl aus Stundenmerkmalen (Kettenfix 2026-12-17), optional.
  const kettenwerte = fs.existsSync(path.join(dataDir, 'kettenwerte.json')) ? readJson<Kettenwerte>('kettenwerte.json') : undefined;
  // Vorschlag didaktischer Ansätze aus denselben Merkmalen (2026-12-26), optional.
  const ansatzwerte = fs.existsSync(path.join(dataDir, 'ansatzwerte.json')) ? readJson<Ansatzwerte>('ansatzwerte.json') : undefined;
  // Ansatzfamilien des Registers: Werte des Anfragefelds ansatzfamilie.
  const registerPfad = path.join(dataDir, 'fmt4', 'ansatzregister.json');
  const ansatzfamilien: Ansatzfamilie[] | undefined = fs.existsSync(registerPfad)
    ? readJson<{ ansaetze: Array<{ id: string; name: string; art: string }> }>('fmt4/ansatzregister.json')
        .ansaetze.filter((a) => a.art === 'approach_family')
        .map((a) => ({ id: a.id, label: a.name }))
    : undefined;
  // Methodenwahl aus Merkmalen (2026-12-25); ohne Datei ordnet nur das Ranking.
  const methodenwerte = fs.existsSync(path.join(dataDir, 'methodenwerte.json')) ? readJson<Methodenwerte>('methodenwerte.json') : undefined;
  // Faktoren je Stundenmerkmal (docs/qualitaet/2027-01-01-gewichte.md); FMT_MERKMALFAKTOREN=aus rechnet ohne sie.
  if (methodenwerte && process.env.FMT_MERKMALFAKTOREN !== 'aus' && fs.existsSync(path.join(dataDir, 'merkmalfaktoren.json')))
    methodenwerte.merkmalFaktoren = readJson<{ faktoren: Record<string, number> }>('merkmalfaktoren.json').faktoren;
  // Merkmale je Phase (2026-12-31): gelernter Teil aus Lernfunktion und Stelle des Schritts; ohne Datei nicht.
  const phasenteil = fs.existsSync(path.join(dataDir, 'phasenteil.json')) ? readJson<Phasenteil>('phasenteil.json') : undefined;
  // Derselbe Teil mit einer Sozialform je Phase, für Schritte mit frei gewählter Sozialform (Entwurf, 2026-12-31).
  const phasenteilSf = fs.existsSync(path.join(dataDir, 'entwurf/phasenteil-sf.json')) ? readJson<Phasenteil>('entwurf/phasenteil-sf.json') : undefined;
  // Schrittwerte aus Lehrlisten über den ganzen Katalog (2027-01-01); ohne Datei zählen Stunden- und Phasenwert allein.
  const schrittwerte = fs.existsSync(path.join(dataDir, 'schrittwerte.json')) ? readJson<Schrittwerte>('schrittwerte.json') : undefined;
  // Merkmale der Methoden in der Wahl (2026-12-28): Gewichte je Merkmal und die Profile der Methoden; ohne eine der Dateien nicht.
  const elementwahl =
    fs.existsSync(path.join(dataDir, 'elementgewichte.json')) && fs.existsSync(path.join(dataDir, 'elementmerkmale.json'))
      ? elementwahlAus(readJson('elementmerkmale.json'), readJson<Elementgewichte>('elementgewichte.json'))
      : undefined;
  // Eigene Mindestdauern je Bildungsstufe (2027-01-02); ohne Datei und mit FMT_STUFENDAUERN=aus gilt überall der Katalog.
  const stufendauern =
    process.env.FMT_STUFENDAUERN !== 'aus' && fs.existsSync(path.join(dataDir, 'stufendauern.json')) ? readJson<Stufendauern>('stufendauern.json') : undefined;
  const offeneMerkmale = fs.existsSync(path.join(dataDir, 'offene-merkmale.json')) ? readJson<OffeneMerkmale>('offene-merkmale.json') : undefined;

  return {
    VERSION: meta.version,
    NS: meta.NS,
    creator: meta.creator,
    license: meta.license,
    licenseName: meta.licenseName,
    repository: meta.repository,
    schemes: vocab.schemes,
    facetten: vocab.facetten,
    wfelder: vocab.wfelder,
    arten: vocab.arten,
    merkmale: vocab.merkmale,
    ketten,
    kettenmodell,
    methodenmodell,
    kettenwerte,
    ansatzwerte,
    ansatzfamilien,
    methodenwerte,
    phasenteil,
    phasenteilSf,
    schrittwerte,
    elementwahl,
    ...(stufendauern ? { stufendauern } : {}),
    ...(offeneMerkmale ? { offeneMerkmale } : {}),
    regeln,
    teilgruppen,
    planungsprofile,
    bausteine,
    beispiele,
    faecher,
    weiterleitungen,
    wloMaterialrollen,
    materialEntwurf,
    qualitaetEntwurf,
    schrittTexte
  };
}
