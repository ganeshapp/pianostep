import { midiToLabel } from '../../core/pitch';
import type { Hand } from '../../core/types';
import { five, major, part, scales, shift, triads, variation } from './patterns';
import type { Unit, Variant } from './score';

export const scaleWork: Unit = {
  id: 'scales',
  title: 'Major scales',
  description: 'Move past five keys with a thumb crossing, then travel a full octave.',
  lessons: [
    {
      id: 'right-thumb', title: 'Pass the right thumb', hands: 'R', minutes: 3, startBpm: 40, targetBpm: 55,
      why: 'A major scale has eight notes from one home note to the next. Passing the thumb under finger 3 frees the hand to keep going.',
      tip: 'Play 1, 2, 3. Bring the thumb underneath to the next key while the hand travels right. On the way back, bring 3 over the thumb.',
      goal: 'Move through 3 to 1 in both directions with no bump or pause.',
      variants: scales('R', '1234 5432 1---'),
    },
    {
      id: 'left-thumb', title: 'Cross the left hand', hands: 'L', minutes: 3, startBpm: 40, targetBpm: 55,
      why: 'On the way up, the left hand runs out of fingers after the thumb. Finger 3 carries you on to the sixth note.',
      tip: 'Go from 5 down to 1, then carry finger 3 over your thumb. Coming back, let the thumb pass underneath finger 3.',
      goal: 'Keep the crossing as quiet and even as the first five notes.',
      variants: scales('L', '1234 5654 321-'),
    },
    {
      id: 'right-scale', title: 'The full right hand scale', hands: 'R', minutes: 3, startBpm: 45, targetBpm: 65,
      why: 'A major scale has a sound you can recognise from any starting note. Some scales need black keys to keep that sound.',
      tip: 'Think of a group of three fingers, then five. Turn on finger 5 and play the top note only once.',
      goal: 'Play the full scale both ways in one continuous line.',
      variants: scales('R', '1234 5678 7654 321-'),
    },
    {
      id: 'left-scale', title: 'The full left hand scale', hands: 'L', minutes: 3, startBpm: 45, targetBpm: 65,
      why: 'A steady left hand scale prepares you for moving bass lines that span more than five keys.',
      tip: 'Think “five fingers, then three” ascending. Returning, play 1, 2, 3 before passing the thumb under.',
      goal: 'Land back on the little finger without rushing the last few notes.',
      variants: scales('L', '1234 5678 7654 321-'),
    },
    {
      id: 'parallel-scale', title: 'Two hands, one scale', hands: 'both', minutes: 4, startBpm: 40, targetBpm: 55,
      why: 'Each hand crosses in a different place. Coordinating them makes longer two-hand passages feel more familiar.',
      tip: 'Watch two landmarks on the way up. The right thumb lands on note four, then left finger 3 lands on note six.',
      goal: 'Hear both hands land together all the way through both crossings.',
      variants: scales('both', '1234 5678 7654 321-'),
    },
  ],
};

export const chords: Unit = {
  id: 'chords',
  title: 'Building chords',
  description: 'Sound notes together, hear major and minor, then change shapes in time.',
  lessons: [
    {
      id: 'paired-notes', title: 'Land two keys together', hands: 'R', minutes: 3, startBpm: 45, targetBpm: 60,
      why: 'When two notes sound together you hear harmony. Letters stacked in one column ask for a single landing.',
      tip: 'Set both fingers on the keys first. Press and release together, leaving a beat of silence after each pair.',
      goal: 'Hear one clean start and one clean end to each pair.',
      variants: five('R', '[13]0[13]0 [24]0[24]0 [35]0[35]0 [15]---'),
    },
    {
      id: 'major-triad', title: 'Build a major chord', hands: 'R', minutes: 3, startBpm: 45, targetBpm: 60,
      why: 'A triad is a three-note chord. The first, third and fifth notes of a major scale form a major triad.',
      tip: 'Hear the three notes separately, then play them together. Let the arm settle gently into the keys as one unit.',
      goal: 'Hear all three notes in every chord, with none sticking out.',
      variants: triads('R', '1230 [123]-[123]- 3210 [123]---', 'major'),
    },
    {
      id: 'minor-triad', title: 'Hear a minor chord', hands: 'R', minutes: 3, startBpm: 45, targetBpm: 60,
      why: 'A minor triad has a middle note one key lower than a major triad on the same root, counting black keys too.',
      tip: 'Listen for the middle note. Try the major chord lesson on the same starting letter and compare the two sounds.',
      goal: 'Sing the middle note after you hear the full chord, then play it to check.',
      variants: triads('R', '1230 [123]-[123]- 3210 [123]---', 'minor'),
    },
    {
      id: 'left-triad', title: 'A chord in the bass', hands: 'L', minutes: 3, startBpm: 45, targetBpm: 60,
      why: 'A left hand chord can supply the harmony underneath a tune.',
      tip: 'Play the two outer notes first. Let go, then add finger 3 to the shape when you play again. Listen for three distinct notes.',
      goal: 'Keep the outside fingers in place as you alternate between two and three notes.',
      variants: triads('L', '[13]-[123]- [13]-[123]- [123]0[123]0 [123]---', 'either'),
    },
    {
      id: 'chord-changes', title: 'Move a chord by one step', hands: 'both', minutes: 4, startBpm: 40, targetBpm: 60,
      why: 'A change of chord can give a phrase direction. Move the same shape one white key higher to hear the harmony change.',
      tip: 'Lift on beat four. Slide the right hand one white key across for the new chord, then repeat it before moving back.',
      goal: 'Land the new right hand chord and the new bass note together on beat one.',
      variants: [60, 67].map((root) => {
        const names = shift(root, [0, 2]).map(midiToLabel);
        return variation(names[0].toLowerCase(), `${names[0]} to ${names[1]}`,
          `Right thumb starts on ${names[0]} and moves to ${names[1]}. Left little finger starts on ${midiToLabel(root - 12)}.`,
          part('R', shift(root, [0, 4, 7, 2, 5, 9]), '135135', '[123]--0 [456]--0 [456]--0 [123]---'),
          part('L', shift(root - 12, [0, 2]), '54', '1--0 2--0 2--0 1---'));
      }),
    },
  ],
};

export const broken: Unit = {
  id: 'broken',
  title: 'Broken chords',
  description: 'Unfold a chord into a flowing pattern and extend it to an octave.',
  lessons: [
    {
      id: 'right-broken', title: 'Unfold a triad', hands: 'R', minutes: 3, startBpm: 45, targetBpm: 70,
      why: 'A broken chord spreads the notes of a chord over time. You can hear the harmony even when only one note sounds at a time.',
      tip: 'Rest fingers 1, 3 and 5 over the three keys. Play up and back through the middle finger with a small rocking motion.',
      goal: 'Keep the spaces between notes even, including at each change of direction.',
      variants: triads('R', '1232 1232 3212 1---', 'either'),
    },
    {
      id: 'left-broken', title: 'Rock the left hand', hands: 'L', minutes: 3, startBpm: 45, targetBpm: 70,
      why: 'This rolling bass shape leaves space for a higher melody.',
      tip: 'Let the movement travel from little finger to thumb and back. Use just enough pressure to sound each key.',
      goal: 'Let the thumb sound as lightly as the other fingers on every turn.',
      variants: triads('L', '1232 1232 1232 1---', 'either'),
    },
    {
      id: 'right-arpeggio', title: 'Right hand arpeggio', hands: 'R', minutes: 3, startBpm: 40, targetBpm: 60,
      why: 'An arpeggio follows chord notes in order. Adding the root again at the top takes this one through an octave.',
      tip: 'Use 1, 2, 3, 5 going up. Travel with your forearm and release each key on the way. There is no need to span the whole octave.',
      goal: 'Reach the top and return smoothly without stretching to hold the bottom note.',
      variants: triads('R', '1234 321- 1234 321-', 'either', true),
    },
    {
      id: 'left-arpeggio', title: 'Left hand arpeggio', hands: 'L', minutes: 3, startBpm: 40, targetBpm: 60,
      why: 'A wider broken chord gives the bass a larger range without adding a new harmony.',
      tip: 'Release the low key as you move towards your thumb. Slow down to find a comfortable route back to finger 5.',
      goal: 'Move through the full octave twice while the hand stays loose.',
      variants: triads('L', '1234 321- 1234 321-', 'either', true),
    },
    {
      id: 'relay-arpeggio', title: 'Pass the arpeggio across', hands: 'both', minutes: 4, startBpm: 40, targetBpm: 60,
      why: 'Sharing an arpeggio lets you cover two octaves without a large jump in either hand.',
      tip: 'The left plays the first three notes. The right takes over on beat four. Return to the left hand just after the right thumb.',
      goal: 'Keep one flowing line through both hand changes.',
      variants: [60, 67, 65].map((root) => {
        const name = midiToLabel(root);
        return variation(name.toLowerCase(), `${name[0]} major`,
          `Left little finger on ${midiToLabel(root - 12)}, right thumb on ${name}. Each hand plays one part of the same chord.`,
          part('R', shift(root, [0, 4, 7, 12]), '1235', '0001 234- 3210 0000'),
          part('L', shift(root - 12, [0, 4, 7]), '531', '1230 0000 0003 21--'));
      }),
    },
  ],
};

function jumps(hand: Hand, fingers: string, pattern: string): Variant[] {
  return [60, 67, 65, 62, 69, 64].map((base) => {
    const root = hand === 'R' ? base : base - 12;
    const low = midiToLabel(root);
    const high = midiToLabel(root + 12);
    const start = hand === 'R' ? 'Right thumb' : 'Left little finger';
    return variation(low.toLowerCase(), `${low} to ${high}`,
      `${start} on ${low}. Find the matching ${high} to the right before you play.`,
      part(hand, [root, root + 12], fingers, pattern));
  });
}

export const octaves: Unit = {
  id: 'octaves',
  title: 'Octave moves',
  description: 'Find the same note higher or lower by moving your whole hand.',
  lessons: [
    {
      id: 'right-octaves', title: 'Jump with the thumb', hands: 'R', minutes: 3, startBpm: 45, targetBpm: 60,
      why: 'An octave is the distance from one letter to the next copy of that letter. The black keys repeat in exactly the same places.',
      tip: 'Look at the next key before you move. Lift on the silent beat and carry your whole hand across.',
      goal: 'Use the same thumb for both notes and land without searching.',
      variants: jumps('R', '11', '1020 1020 1020 1---'),
    },
    {
      id: 'left-octaves', title: 'Find the lower octave', hands: 'L', minutes: 3, startBpm: 45, targetBpm: 60,
      why: 'Finding the same bass note in two places lets you move between low and high accompaniment patterns.',
      tip: 'Release before moving. Notice the group of black keys beside the lower note, then look for the same group higher up.',
      goal: 'Find both keys with finger 5 and keep counting during the move.',
      variants: jumps('L', '55', '1020 2010 1020 1---'),
    },
    {
      id: 'broken-octaves', title: 'Alternate low and high', hands: 'L', minutes: 3, startBpm: 40, targetBpm: 60,
      why: 'Switching between little finger and thumb reduces the distance your hand has to travel between octaves.',
      tip: 'Play one key at a time. Let your forearm carry your thumb towards the higher key, then travel back.',
      goal: 'Alternate low and high in a steady pulse without pulling the fingers apart.',
      variants: jumps('L', '51', '1212 1212 1-2- 1---'),
    },
    {
      id: 'move-a-phrase', title: 'Move a whole phrase', hands: 'R', minutes: 3, startBpm: 45, targetBpm: 65,
      why: 'You can repeat an entire tune higher up by moving its starting position one octave.',
      tip: 'Play three notes and release. In the silent beat move the hand so the thumb is ready on the higher copy.',
      goal: 'Use the same fingers and the same rhythm in both positions.',
      variants: [60, 67, 65, 62].map((root) => {
        const low = midiToLabel(root);
        const high = midiToLabel(root + 12);
        return variation(low.toLowerCase(), `${low} to ${high}`,
          `Start with your right thumb on ${low}. The second position starts on ${high}.`,
          part('R', shift(root, [0, 2, 4, 12, 14, 16]), '123123', '1230 4560 6540 321-'));
      }),
    },
    {
      id: 'jump-under-melody', title: 'Jump beneath a melody', hands: 'both', minutes: 4, startBpm: 40, targetBpm: 60,
      why: 'Keeping the tune going while the bass moves prepares you for a song with a changing accompaniment.',
      tip: 'Practise the low and high bass notes alone. Add the melody, looking down at the left hand before each jump.',
      goal: 'Keep the melody even and land the left hand on counts one and three.',
      variants: [60, 67, 62].map((root) => {
        const low = midiToLabel(root - 12);
        const high = midiToLabel(root);
        return variation(low.toLowerCase(), `${high[0]} major`,
          `Left little finger on ${low}, left thumb travels to ${high}. Start the right thumb on ${midiToLabel(root + 4)}.`,
          part('R', shift(root, major.slice(2, 7)), '12345', '1232 3453 4323 1---'),
          part('L', [root - 12, root], '51', '1-2- 1-2- 1-2- 1---'));
      }),
    },
  ],
};
