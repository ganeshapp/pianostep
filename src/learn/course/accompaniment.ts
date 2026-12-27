import { midiToLabel } from '../../core/pitch';
import { major, part, shift, variation } from './patterns';
import type { Unit, Variant } from './score';

// Three chord shapes. In C these are C, G below C, and F below C.
// Each group of three positions maps to one triad, always with fingers 5, 3, 1.
const bass = [0, 4, 7, -5, -1, 2, -7, -3, 0];
const shapes = ['123', '456', '789'] as const;
type Shape = typeof shapes[number];

function arrange(melody: string, progression: Shape[], patterns: string[]): Variant[] {
  // Repeat a rhythm over successive harmonies. The last bar always settles on the home note.
  const left = progression.map((shape, i) => {
    const figure = i === progression.length - 1 ? '1---' : patterns[i % patterns.length];
    return figure.replace(/[123]/g, (degree) => shape[Number(degree) - 1]);
  }).join(' ');

  return [72, 67, 74].map((root) => {
    const name = midiToLabel(root);
    const home = root - 12;
    const roots = [...new Set(progression)].map((shape) => midiToLabel(home + bass[Number(shape[0]) - 1]));
    return variation(name.toLowerCase(), `${name[0]} major`,
      `Right thumb on ${name}. Left finger 5 starts on ${roots[0]}. Try the bass positions first, ${roots.join(', ')}.`,
      part('R', shift(root, major.slice(0, 5)), '12345', melody),
      { ...part('L', shift(home, bass), '531531531', left), velocity: 67 });
  });
}

const changes: Shape[] = ['123', '456', '789', '123'];

export const accompaniment: Unit = {
  id: 'accompaniment',
  title: 'Accompaniment',
  description: 'Combine a tune with a moving bass, then play a short piece from start to finish.',
  lessons: [
    {
      id: 'new-bass', title: 'Change the bass on one', hands: 'both', minutes: 4, startBpm: 40, targetBpm: 60,
      why: 'A single bass note can change how you hear the tune above it. The first beat of each bar is a good place to change harmony.',
      tip: 'Play the four bass notes with your left little finger. Lift on beat four and look ahead to the next position.',
      goal: 'Land the new bass on beat one without interrupting the melody.',
      variants: arrange('3213 5-2- 4321 3-1-', changes, ['1--0']),
    },
    {
      id: 'rocking-bass', title: 'Add a fifth on three', hands: 'both', minutes: 4, startBpm: 40, targetBpm: 60,
      why: 'Alternating the root, or bottom note of the chord, with its fifth keeps the bass moving in a two-beat pattern.',
      tip: 'Count “low, hold, high, lift”. Use finger 5 for the root and thumb for the fifth. Move the whole shape on the last beat.',
      goal: 'Keep the bass rocking on one and three as the right hand changes rhythm.',
      variants: arrange('3-53 2345 4-21 321-', changes, ['1-30']),
    },
    {
      id: 'bass-and-pair', title: 'Bass and a chord', hands: 'both', minutes: 4, startBpm: 40, targetBpm: 60,
      why: 'A bass note followed by two higher chord notes gives the melody a gentle lift.',
      tip: 'Keep your left fingers over a triad. Press 5 on beat one, then 3 and 1 together on beat two. Repeat the low note on three.',
      goal: 'Sound the pair together on beat two and leave beat four free for the move.',
      variants: arrange('1-35 5-32 4-21 3-1-', changes, ['1[23]10']),
    },
    {
      id: 'alberti', title: 'Low, high, middle, high', hands: 'both', minutes: 4, startBpm: 40, targetBpm: 60,
      why: 'This four-note broken chord is called an Alberti bass. Its repeating shape leaves room for a longer tune.',
      tip: 'Learn the left pattern 5, 1, 3, 1 by itself. Add the melody once your hand can repeat it without looking down.',
      goal: 'Keep the bass level and quiet enough to hear the tune above it.',
      variants: arrange('3-5- 4321 2-3- 5-3- 3212 1---',
        ['123', '123', '456', '123', '456', '123'], ['1323']),
    },
    {
      id: 'homeward', title: 'Homeward', hands: 'both', minutes: 5, startBpm: 40, targetBpm: 65,
      why: 'Put the whole course together in an eight-bar piece. Follow the melody as the bass changes from single notes to broken chords.',
      tip: 'Learn each hand alone, then put them together slowly. The second four bars echo the first with a busier bass. Let the melody lead.',
      goal: 'Play all eight bars without stopping, keeping the two parts clear through the final held note.',
      variants: arrange('3-25 5-42 4-323-2- 1-3- 3-25 2-35 4-211-2- 1---',
        [...changes, ...changes], ['1--0', '1-30', '1[23]10', '1323', '1323', '1[23]10', '1-30']),
    },
  ],
};
