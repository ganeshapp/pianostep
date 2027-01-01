import { describe, expect, it } from 'vitest';
import { generateFirstPages } from '../scripts/build-first-pages';
import { getCatalog } from '../src/catalog/loader';
import { filterCatalog } from '../src/ui/library/filter';
import firstPages from '../src/catalog/first-pages.json';

describe('Indian film music', () => {
  it('keeps the built-in catalog in sync with playable first-page scores', () => {
    const scores = generateFirstPages();
    expect(firstPages).toEqual(scores);
    const catalog = getCatalog();
    expect(new Set(catalog.map((e) => e.id)).size).toBe(catalog.length);
    for (const entry of scores) {
      expect(catalog).toContainEqual(entry);
      expect(entry.readiness).toBe('ready');
      expect(entry.title).toMatch(new RegExp(' — ' + entry.difficulty.level + '$'));
      expect(entry.arrangement).toBe('');
    }
    expect(filterCatalog(scores, '', 'All', false).counts).toEqual({
      All: 18, Beginner: 5, Easy: 8, Intermediate: 3, Advanced: 2, Unrated: 0,
    });
    expect(filterCatalog(catalog, 'Vaseegara', 'Easy', false).entries.map(e => e.title)).toEqual(['Vaseegara — Easy']);
    expect(filterCatalog(catalog, 'Nenjukkul Peidhidum', 'All', true).entries.map(e => e.title)).toEqual([
      'Nenjukkul Peidhidum — Easy',
    ]);
  });
});
