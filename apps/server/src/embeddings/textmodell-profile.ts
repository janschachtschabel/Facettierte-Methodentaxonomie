export type TextmodellVariante = 'fp32' | 'q8';

/** Is the text a request ("anfrage") or an entry of the index ("eintrag")? Asymmetric models encode the two differently. */
export type TextRolle = 'anfrage' | 'eintrag';

/** What a text model needs to be loaded and used correctly (model card), next to its files. */
export interface TextmodellProfil {
  id: string;
  /** Folder under models/. */
  ordner: string;
  /** Hugging Face repository with the ONNX files. */
  repo: string;
  /** Commit (or branch) of the repository the thresholds were measured with. */
  revision: string;
  lizenz: string;
  /** Model file per variant. */
  dateien: Record<TextmodellVariante, string>;
  /** Variant used unless FMT_EMBEDDING_DTYPE names one: q8 where it was measured as good as fp32. */
  variante: TextmodellVariante;
  pooling: 'cls' | 'mean';
  praefix: Record<TextRolle, string>;
  /** Longest input in tokens; longer texts are cut. */
  maxTokens: number;
}

export const TEXTMODELL_PROFILE = {
  /** Snowflake Arctic Embed M v2.0: vector of the CLS token, "query: " only before requests. */
  'arctic-embed-m-v2': {
    id: 'arctic-embed-m-v2',
    ordner: 'snowflake-arctic-embed-m-v2.0',
    repo: 'Snowflake/snowflake-arctic-embed-m-v2.0',
    revision: '95c2741480856aa9666782eb4afe11959938017f',
    lizenz: 'Apache-2.0',
    dateien: { fp32: 'onnx/model.onnx', q8: 'onnx/model_int8.onnx' },
    variante: 'q8',
    pooling: 'cls',
    praefix: { anfrage: 'query: ', eintrag: '' },
    maxTokens: 512
  },
  /**
   * Mozilla moz-embeddings-de-en: an E5 small cut to a German/English vocabulary and distilled from Arctic Embed M v2.0;
   * the ONNX graph already projects every token to 256 dimensions.
   */
  'moz-de-en': {
    id: 'moz-de-en',
    ordner: 'moz-embeddings-de-en',
    repo: 'Mozilla/moz-embeddings-de-en',
    revision: '6fcc011271123ba4db6f3897821702145998799c',
    lizenz: 'MIT',
    dateien: { fp32: 'onnx/model.onnx', q8: 'onnx/model_quantized.onnx' },
    variante: 'q8',
    pooling: 'mean',
    praefix: { anfrage: 'query: ', eintrag: '' },
    maxTokens: 256
  },
  /** Multilingual E5 small (until 2026-12): mean over the tokens, "query: " before every text (symmetric task). */
  'e5-small': {
    id: 'e5-small',
    ordner: 'multilingual-e5-small',
    repo: 'Xenova/multilingual-e5-small',
    revision: 'main',
    lizenz: 'MIT',
    dateien: { fp32: 'onnx/model.onnx', q8: 'onnx/model_quantized.onnx' },
    variante: 'fp32',
    pooling: 'mean',
    praefix: { anfrage: 'query: ', eintrag: 'query: ' },
    maxTokens: 512
  }
} as const satisfies Record<string, TextmodellProfil>;

export type TextmodellId = keyof typeof TEXTMODELL_PROFILE;
export const TEXTMODELL_STANDARD: TextmodellId = 'moz-de-en';

/** Profile by id (FMT_EMBEDDING_MODEL); an unknown id is an error, not a silent change of model. */
export function textmodellProfil(id?: string): TextmodellProfil & { id: TextmodellId } {
  const wahl = id?.trim() || TEXTMODELL_STANDARD;
  if (!Object.hasOwn(TEXTMODELL_PROFILE, wahl)) throw new Error(`Unbekanntes Textmodell „${wahl}“ (möglich: ${Object.keys(TEXTMODELL_PROFILE).join(', ')})`);
  return TEXTMODELL_PROFILE[wahl as TextmodellId];
}
