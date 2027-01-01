import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { deriveSteps } from '../src/core/actions/derive';
import { prepareScore } from '../src/core/model/prepare';
import { parseMusicXml } from '../src/core/musicxml/parse';

function measure(body: string) {
  return parseMusicXml(`<score-partwise version="4.0">
    <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
    <part id="P1"><measure number="1">
      <attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time>
        <staves>2</staves></attributes>
      ${body}
    </measure></part></score-partwise>`);
}

function note(step: string, marks: string, voice = 1, duration = 1, chord = false) {
  return `<note>${chord ? '<chord/>' : ''}<pitch><step>${step}</step><octave>4</octave></pitch>
    <duration>${duration}</duration><voice>${voice}</voice><staff>1</staff>
    <notations><technical>${marks}</technical></notations></note>`;
}

function page(id: string) {
  const file = join(__dirname, '../public/first-pages', id + '.musicxml');
  return prepareScore(parseMusicXml(readFileSync(file, 'utf8')));
}

describe('printed MusicXML finger numbers', () => {
  const one = '<fingering>1</fingering>';
  const three = '<fingering>3</fingering>';
  const four = '<fingering>4</fingering>';
  const backup = '<backup><duration>4</duration></backup>';

  it('accepts only an unambiguous digit for the initial strike', () => {
    const marks = [
      '<fingering placement="above"> 5 </fingering>',
      one + '<fingering alternate="yes">2</fingering>',
      three + '<fingering substitution="yes">4</fingering>',
      four + four,
    ];
    expect(measure(marks.map((m) => note('C', m)).join('')).notes.map((n) => n.finger)).toEqual([5, 1, 3, 4]);
    for (const mark of [
      '', '<string>1</string>', one + four + one,
      '<fingering alternate="yes">3</fingering>', '<fingering substitution="yes">3</fingering>',
      '<fingering print-object="no">3</fingering>',
      ...['0', '6', '03', '2.0', '2-3', '3/4', '<x>2</x>'].map((v) => `<fingering>${v}</fingering>`),
    ]) {
      expect(measure(note('C', mark)).notes[0], mark).not.toHaveProperty('finger');
    }
  });

  it('keeps each chord note, re-press and release distinct', () => {
    const score = prepareScore(measure(
      note('C', one, 1, 4) + note('G', '', 1, 4, true) + backup +
      note('E', three, 2) + note('E', four, 2),
    ));
    const { steps } = deriveSteps(score, ['R'], null);
    expect(steps[0].cells.R?.tokens.map((t) => [t.label, t.finger])).toEqual([
      ['G4', undefined], ['E4', 3], ['C4', 1],
    ]);
    expect(steps[1].cells.R?.tokens).toEqual([{ midi: 64, label: 'E4', action: 'add', repress: true, finger: 4 }]);
    expect(steps[2].cells.R?.tokens).toEqual([{ midi: 64, label: 'E4', action: 'release' }]);
  });

  it('does not choose between conflicting unison voices', () => {
    const presses = (second: string) =>
      prepareScore(measure(note('C', one, 1, 4) + backup + note('C', second, 2, 4))).presses;
    expect(presses(four)).toHaveLength(1);
    expect(presses(four)[0]).not.toHaveProperty('finger');
    expect(presses(one)[0].finger).toBe(1);
    expect(presses('')[0].finger).toBe(1);
  });

  it('keeps marked notes on both hands, including a tie carried into a passage', () => {
    const score = page('vaseegara-beginner');
    const first = deriveSteps(score, ['R', 'L'], null).steps[0];
    expect(first.cells.R?.tokens[0].finger).toBe(4);
    expect(first.cells.L?.tokens[0].finger).toBe(1);
    const clipped = deriveSteps(score, ['L'], { startOcc: 3, endOcc: 3 });
    expect(clipped.presses[0]).toMatchObject({ carried: true, finger: 3 });
    expect(clipped.steps[0].cells.L?.tokens[0]).toMatchObject({ carried: true, finger: 3 });
  });

  it('preserves marking gaps and repeats without inventing fingers', () => {
    const score = page('vaseegara-easy');
    const starts = score.measures.filter((o) => o.measureIndex === 8).map((o) => o.startTick);
    expect(starts).toHaveLength(2);
    for (const tick of starts) {
      expect(score.presses.find((p) => p.hand === 'R' && p.startTick === tick)?.finger).toBe(4);
    }
    expect(score.presses.some((p) => p.hand === 'L' && p.finger !== undefined)).toBe(false);
    expect(page('kal-ho-naa-ho-beginner').presses.some((p) => p.finger !== undefined)).toBe(false);
  });
});
