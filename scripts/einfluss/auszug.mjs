// Auszug der Einflussmessung (evaluation/einfluss/alle-merkmale.json) für die Systematik-Seite: je Wahl und Merkmal der Anteil der
// Fälle, in denen die erste Wahl ohne das Merkmal anders ausfällt, die Änderung der Trefferquote und p nach Holm.
// Aufruf: node scripts/einfluss/auszug.mjs  (schreibt data/einfluss-auszug.json; Test: packages/fmt-core/test/systematik-merkmale.test.ts)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const quelle = 'evaluation/einfluss/alle-merkmale.json';
const w = JSON.parse(fs.readFileSync(path.join(root, quelle), 'utf8')).wirkung_in_der_app;
const auszug = {
  hinweis:
    'Auszug aus ' + quelle + ', erzeugt von scripts/einfluss/auszug.mjs; nicht von Hand ändern. wechsel: Anteil aller Fälle in Prozent, in denen die erste Wahl ohne das Merkmal anders ausfällt; treffer: Änderung der Trefferquote in Prozentpunkten; p_holm: Holm-korrigiert.',
  stand: w.stand,
  quelle,
  ziele: Object.fromEntries(
    Object.entries(w.ziele).map(([ziel, z]) => [
      ziel,
      {
        faelle: z.faelle,
        treffer: z.treffer[0],
        merkmale: Object.fromEntries(
          Object.entries(z.merkmale)
            .filter(([name]) => !name.startsWith('Gruppe:'))
            .map(([name, m]) => [name, { wechsel: m.wechsel, treffer: m.treffer[0], p_holm: m.p_holm }])
        )
      }
    ])
  )
};
fs.writeFileSync(path.join(root, 'data', 'einfluss-auszug.json'), JSON.stringify(auszug, null, 1) + '\n');
console.log('data/einfluss-auszug.json geschrieben');
