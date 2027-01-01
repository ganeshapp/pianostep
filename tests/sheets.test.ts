import { describe, expect, it } from 'vitest';
import { generateSheets } from '../scripts/build-sheets';
import { getCatalog } from '../src/catalog/loader';
import { filterCatalog } from '../src/ui/library/filter';
import firstPages from '../src/catalog/first-pages.json';
import complete from '../src/catalog/complete.json';

describe('Complete sheet music', () => {
  it('lists the entire One Punch Man ballad under the library’s Intermediate rating', () => {
    expect(complete).toEqual(generateSheets('complete'));
    const matches = filterCatalog(getCatalog(), 'One Punch Man', 'Intermediate', false).entries;
    expect(matches).toHaveLength(1);
    expect(matches[0]).toMatchObject({
      id: 'one-punch-man-main-theme-ballad',
      title: "One Punch Man's Main Theme (Ballad)",
      difficulty: { level: 'Intermediate', basis: 'library' },
      readiness: 'ready',
      stats: { measures: 62, performanceMeasures: 62, notes: 572, durationSec: 165.3 },
    });
    expect(matches[0].notes).not.toContain('First page only');
  });
});

describe('Indian film music', () => {
  it('keeps the built-in catalog in sync with playable first-page scores', () => {
    const scores = generateSheets('first-pages');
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
