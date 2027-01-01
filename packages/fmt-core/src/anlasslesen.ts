/**
 * Reading what a request gives its methods to work with: devices, media and the traits of the lesson. Word fields, no
 * method names; checked on 782 unseen requests (evaluation/methodenwahl/schrittwahl/gewichte/h2/textregeln.json).
 */
const NICHT_OHNE = String.raw`(?<!\b(?:ohne|kein\w*)\s+(?:[\w-]+\s+){0,3})`;
const DIGITAL = /\b(?:digital\w*|online|internet|app|apps)\b/;
/** Devices for the work itself; "Taschenrechner" is none. */
const GERAETE = new RegExp(String.raw`${NICHT_OHNE}\b(?:(?:computer)?simulation(?:en)?|sensor(?:en)?|computern?|rechnern?|pcs?|smartboards?|software|websites?|webseiten?)\b`);
/** Media a class watches or listens to together; "Verfilmung" is none. */
const MEDIEN = new RegExp(
  String.raw`${NICHT_OHNE}\b(?:videos?|videoclips?|erklarvideos?|(?:kurz|lehr|spiel|trick|dokumentar)?film(?:e|en|s|ausschnitt\w*)?|clips?|podcasts?|audio\w*|horbeitrag\w*)\b`
);

/** Whether the folded request text asks for devices or digital work. */
export const fragtNachTechnik = (text: string) => DIGITAL.test(text) || GERAETE.test(text);
/** Whether it names a medium to show: that takes a projection or a loudspeaker, no devices for learners and no AI. */
export const fragtNachMedien = (text: string) => MEDIEN.test(text);

const GERAET = String.raw`(?:tablets?|laptops?|ipads?|rechnern?|computern?|pcs?)`;
const ZUSAMMEN = String.raw`(?:zu\s+(?:zweit|dritt|viert)|paarweise|in\s+(?:partnerarbeit|gruppenarbeit|paaren|(?:klein|zweier|dreier)?gruppen|(?:zweier)?teams))`;
/**
 * Pairs or groups at one device ("zu zweit am Computer", "am Laptop in Partnerarbeit"); not when the same sentence also
 * names individual work ("einzeln oder zu zweit").
 */
export const GERAET_GETEILT = new RegExp(
  String.raw`(?:\b${ZUSAMMEN}\s+(?:am|an|mit)\s+(?:\w+\s+){0,2}?${GERAET}\b|\b(?:am|an|mit)\s+(?:\w+\s+){0,2}?${GERAET}\s+(?:\w+\s+)?${ZUSAMMEN}\b)(?<!\b(?:einzeln|allein|einzelarbeit)\b[^.;]*)(?![^.;]*\b(?:einzeln|allein|einzelarbeit)\b)`
);

/**
 * Fields a situation signal may ask about: the stated fields, the further traits of the lesson (merkmale) and, where both
 * are silent, what the reader holds for more likely than not (merkmalsverteilung).
 */
export function signalFelder(a: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const gelesen: Record<string, unknown> = {};
  for (const [feld, werte] of Object.entries((a.merkmalsverteilung as Record<string, Record<string, number>>) ?? {})) {
    const sicher = Object.entries(werte).filter(([, p]) => p > 0.5).map(([w]) => w);
    if (sicher.length) gelesen[feld] = sicher.length === 1 ? sicher[0] : sicher;
  }
  const gesetzt = Object.fromEntries(Object.entries(a).filter(([, v]) => v != null));
  return { ...gelesen, ...((a.merkmale as Record<string, unknown>) ?? {}), ...gesetzt };
}
