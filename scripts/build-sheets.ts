/** Rebuild a sheet music collection with npm run catalog:first-pages or npm run catalog:complete. */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOMParser as XmlDomParser } from '@xmldom/xmldom';
import { prepareScore } from '../src/core/model/prepare';
import { loadSourceScore } from '../src/core/musicxml/parse';
import { DIFFICULTY_ORDER, type CatalogEntry, type Difficulty, type DifficultyInfo } from '../src/core/types';
import { derivedNotes, scoreStats, serialiseJson } from './build-catalog';

const ROOT = resolve(fileURLToPath(import.meta.url), '..', '..');
const LEVELS = DIFFICULTY_ORDER.filter((label) => label !== 'Unrated');

type Collection = 'first-pages' | 'complete';

// Levels chosen for the library are independent of the printed score and its title.
const LIBRARY_LEVELS: Partial<Record<string, Exclude<Difficulty, 'Unrated'>>> = {
  'one-punch-man-main-theme-ballad': 'Intermediate',
};

function sheetDifficulty(collection: Collection, slug: string, title: string): DifficultyInfo {
  const assigned = collection === 'complete' && LIBRARY_LEVELS[slug];
  if (assigned) return { level: assigned, basis: 'library' };
  const level = LEVELS.find((label) => title.endsWith(` — ${label}`));
  if (level) return { level, basis: 'in-file', originalLabel: level };
  if (collection === 'complete') return { level: 'Unrated', basis: 'none' };
  throw new Error(`${slug}.musicxml needs a difficulty label in its MusicXML title.`);
}

export function generateSheets(collection: Collection, dir = join(ROOT, 'public', collection)): CatalogEntry[] {
  const files = readdirSync(dir).filter((name) => /\.musicxml$/i.test(name)).sort();
  return files.map((name) => {
    const slug = /^([a-z0-9]+(?:-[a-z0-9]+)*)\.musicxml$/.exec(name)?.[1];
    if (!slug) throw new Error(`Expected a lower-case slug for ${name}`);

    const bytes = readFileSync(join(dir, name));
    const source = loadSourceScore(bytes, name);
    const prepared = prepareScore(source);
    if (prepared.readiness !== 'ready') {
      throw new Error(`${name} is ${prepared.readiness}. ${prepared.readinessReasons.join(' ')}`);
    }

    const { title, composer } = prepared.meta;
    const excerpt = collection === 'first-pages';

    return {
      id: excerpt ? `first-page-${slug}` : slug,
      title,
      composer,
      arrangement: '',
      file: `${collection}/${name}`,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      upstreamUrl: '',
      rightsInFile: source.rights,
      // The composer and arranger already have dedicated fields in the score details.
      attribution: source.credits.find((credit) => /^Lyrics by /i.test(credit)) ?? '',
      difficulty: sheetDifficulty(collection, slug, title),
      readiness: prepared.readiness,
      readinessReasons: prepared.readinessReasons,
      stats: scoreStats(prepared),
      notes: [...(excerpt ? ['First page only'] : []), ...derivedNotes(prepared).map((note) => note.text)],
    };
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  (globalThis as { DOMParser?: unknown }).DOMParser = XmlDomParser;
  const collection = process.argv[2];
  if (collection !== 'first-pages' && collection !== 'complete') throw new Error('Choose first-pages or complete.');
  const catalog = generateSheets(collection);
  writeFileSync(join(ROOT, 'src', 'catalog', `${collection}.json`), serialiseJson(catalog));
  console.log(`Built ${collection}.json with ${catalog.length} ready scores.`);
}
