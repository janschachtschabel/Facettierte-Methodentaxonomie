/** Klartext der Aussagearten (Kurzform; die Langform steht in data/vocab.json → arten). */
export const AUSSAGEART_KLARTEXT: Record<string, string> = {
  bauweise: 'Bauweise',
  beitrag: 'Beitrag',
  bedarf: 'Bedarf',
  eignung: 'Eignung',
  einordnung: 'Einordnung'
};

/** Klartext der Rollen einer Aussage. */
export const ROLLE_KLARTEXT: Record<string, string> = { angebot: 'Angebot', bedingung: 'Bedingung', hinweis: 'Hinweis' };

/** Klartext der Werttypen einer Facette. */
export const WERTTYP_KLARTEXT: Record<string, string> = {
  code: 'Begriff aus einem Vokabular',
  record: 'Zuordnung mehrerer Werte',
  bool: 'ja oder nein',
  zahl: 'Zahl',
  text: 'Text'
};
