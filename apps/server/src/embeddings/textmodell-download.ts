import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream as WebStream } from 'node:stream/web';
import type { TextmodellProfil, TextmodellVariante } from './textmodell-profile.js';

export type Abruf = (url: string, init?: { headers?: Record<string, string>; redirect?: 'follow' }) => Promise<{ ok: boolean; status: number; body?: unknown; arrayBuffer(): Promise<ArrayBuffer> }>;

export interface DownloadOptionen {
  /** Hugging Face repository in the Transformers.js ONNX layout (default: the repository of the profile). */
  modelId?: string;
  /** Branch or commit of the repository (default: the commit of the profile, main for another repository). */
  revision?: string;
  abruf?: Abruf;
  log?: (zeile: string) => void;
}

/** Files the text model needs for one variant. */
export const textmodellDateien = (profil: TextmodellProfil, variante: TextmodellVariante) => ['config.json', 'tokenizer.json', 'tokenizer_config.json', profil.dateien[variante]];

const vorhanden = (datei: string) => fs.existsSync(datei) && fs.statSync(datei).size > 50;

/** True when every file of the variant is there. */
export const textmodellVollstaendig = (dir: string, profil: TextmodellProfil, variante: TextmodellVariante) =>
  textmodellDateien(profil, variante).every((f) => vorhanden(path.join(dir, f)));

/**
 * Downloads the missing files of a variant. Each file goes to a temporary name first and is renamed when complete,
 * so an interrupted download never looks like a model.
 */
export async function ladeTextmodellHerunter(dir: string, profil: TextmodellProfil, variante: TextmodellVariante, o: DownloadOptionen = {}): Promise<void> {
  await ladeHfDateien(dir, textmodellDateien(profil, variante), { ...o, modelId: o.modelId || profil.repo, revision: o.revision || (o.modelId ? undefined : profil.revision), name: 'Textmodell' });
}

/**
 * Downloads missing files of a Hugging Face repository (resolve URLs). Each file goes to a temporary name first and is
 * renamed when complete. A token (private repositories) goes as Bearer header.
 */
export async function ladeHfDateien(
  dir: string,
  namen: string[],
  o: DownloadOptionen & { modelId: string; token?: string; name: string }
): Promise<void> {
  const revision = o.revision || 'main';
  const abruf: Abruf = o.abruf || ((url, init) => fetch(url, { redirect: 'follow', ...init }));
  for (const name of namen) {
    const ziel = path.join(dir, name);
    if (vorhanden(ziel)) continue;
    fs.mkdirSync(path.dirname(ziel), { recursive: true });
    const url = `https://huggingface.co/${o.modelId}/resolve/${revision}/${name}`;
    o.log?.(`${o.name}: lade ${name} …`);
    const res = o.token ? await abruf(url, { headers: { Authorization: `Bearer ${o.token}` } }) : await abruf(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} beim Laden von ${url}`);
    const tmp = `${ziel}.teil`;
    try {
      // Model files are large: streamed to disk instead of held in memory.
      if (res.body) await pipeline(Readable.fromWeb(res.body as WebStream), fs.createWriteStream(tmp));
      else fs.writeFileSync(tmp, Buffer.from(await res.arrayBuffer()));
      fs.renameSync(tmp, ziel);
    } catch (err) {
      fs.rmSync(tmp, { force: true });
      throw err;
    }
    o.log?.(`${o.name}: ${name} gespeichert (${(fs.statSync(ziel).size / 1024 / 1024).toFixed(1)} MB)`);
  }
}
