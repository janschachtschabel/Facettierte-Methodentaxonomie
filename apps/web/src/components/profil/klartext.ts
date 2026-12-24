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

/** Definition einer Facette für die Anzeige: technische Werte in Backticks werden zu Wörtern in Anführungszeichen. */
export const definitionKlartext = (definition?: string): string =>
  (definition ?? '').replace(/`not_recommended`/g, '„nicht empfohlen“').replace(/`([^`]+)`/g, '„$1“');
