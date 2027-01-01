/**
 * Rebuild the first-page catalog from public/first-pages/*.musicxml.
 * Run with node --import tsx scripts/build-first-pages.ts after adding or revising a score.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOMParser as XmlDomParser } from '@xmldom/xmldom';
import { prepareScore } from '../src/core/model/prepare';
import { loadSourceScore } from '../src/core/musicxml/parse';
import { DIFFICULTY_ORDER, type CatalogEntry } from '../src/core/types';
import { derivedNotes, scoreStats, serialiseJson } from './build-catalog';

const ROOT = resolve(fileURLToPath(import.meta.url), '..', '..');
const LEVELS = DIFFICULTY_ORDER.filter((label) => label !== 'Unrated');

export function generateFirstPages(dir = join(ROOT, 'public', 'first-pages')): CatalogEntry[] {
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
    const level = LEVELS.find((label) => title.endsWith(` — ${label}`));
    if (!level) throw new Error(`${name} needs a difficulty label in its MusicXML title.`);

    return {
      id: `first-page-${slug}`,
      title,
      composer,
      arrangement: '',
      file: `first-pages/${name}`,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      upstreamUrl: '',
      rightsInFile: source.rights,
      // The composer and arranger already have dedicated fields in the score details.
      attribution: source.credits.find((credit) => /^Lyrics by /i.test(credit)) ?? '',
      difficulty: { level, basis: 'in-file', originalLabel: level },
      readiness: prepared.readiness,
      readinessReasons: prepared.readinessReasons,
      stats: scoreStats(prepared),
      notes: ['First page only', ...derivedNotes(prepared).map((note) => note.text)],
    };
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  (globalThis as { DOMParser?: unknown }).DOMParser = XmlDomParser;
  const catalog = generateFirstPages();
  writeFileSync(join(ROOT, 'src', 'catalog', 'first-pages.json'), serialiseJson(catalog));
  console.log(`First pages catalog built with ${catalog.length} ready scores.`);
}
