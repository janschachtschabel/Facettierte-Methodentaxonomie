const GERAET = String.raw`(?:tablets?|laptops?|ipads?|rechnern?|computern?|pcs?)`;
const ZUSAMMEN = String.raw`(?:zu\s+(?:zweit|dritt|viert)|paarweise|in\s+(?:partnerarbeit|gruppenarbeit|paaren|(?:klein|zweier|dreier)?gruppen|(?:zweier)?teams))`;
/**
 * Pairs or groups at one device ("zu zweit am Computer", "am Laptop in Partnerarbeit"), read from the folded request text;
 * not when the same sentence also names individual work ("einzeln oder zu zweit").
 */
export const GERAET_GETEILT = new RegExp(
  String.raw`(?:\b${ZUSAMMEN}\s+(?:am|an|mit)\s+(?:\w+\s+){0,2}?${GERAET}\b|\b(?:am|an|mit)\s+(?:\w+\s+){0,2}?${GERAET}\s+(?:\w+\s+)?${ZUSAMMEN}\b)(?<!\b(?:einzeln|allein|einzelarbeit)\b[^.;]*)(?![^.;]*\b(?:einzeln|allein|einzelarbeit)\b)`
);
