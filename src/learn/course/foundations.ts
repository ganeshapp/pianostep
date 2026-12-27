import { midiToLabel } from '../../core/pitch';
import { duet, five, part, shift, variation } from './patterns';
import type { Unit, Variant } from './score';

function landmarks(offsets: number[], fingers: string, pattern: string, setup: (keys: string[]) => string): Variant[] {
  return [60, 72].map((root) => {
    const keys = shift(root, offsets);
    const labels = keys.map(midiToLabel);
    const label = labels.length > 1 ? `${labels[0]}–${labels.at(-1)}` : labels[0];
    return variation(`at-${root}`, label, setup(labels), part('R', keys, fingers, pattern));
  });
}

export const keyboard: Unit = {
  id: 'keyboard',
  title: 'Keyboard landmarks',
  description: 'Use the groups of black keys to find your way around the piano.',
  lessons: [
    {
      id: 'middle-c', title: 'Find middle C', hands: 'R', minutes: 2, startBpm: 50, targetBpm: 60,
      why: 'Every C sits just left of two black keys. Learn this landmark and you can find your starting note in a song.',
      tip: 'Sit facing the middle of the keyboard. Tap four times, letting the key come all the way up between taps.',
      goal: 'Look away, find your C again and play four even taps.',
      variants: landmarks([0], '1', '1111', ([note]) => note === 'C4'
        ? 'Find the pair of black keys near the centre. Put your right thumb on the white key just to their left, middle C (C4).'
        : 'From middle C, find the next pair of black keys to the right. Place your right thumb just to their left on C5.'),
    },
    {
      id: 'black-pair', title: 'Two black keys', hands: 'R', minutes: 2, startBpm: 50, targetBpm: 60,
      why: 'The # sign means sharp, one key to the right. C# and D# are the black keys just to the right of C and D.',
      tip: 'Bring your hand a little further into the keyboard so your fingertips can rest on both black keys.',
      goal: 'Alternate index and middle fingers while your wrist stays loose.',
      variants: landmarks([1, 3], '23', '1212 1212', ([lo, hi]) =>
        `Place your right index finger (2) on ${lo} and middle finger (3) on ${hi} in the same pair.`),
    },
    {
      id: 'around-the-pair', title: 'C, D and E', hands: 'R', minutes: 2, startBpm: 50, targetBpm: 65,
      why: 'D sits between the two black keys and E sits just to their right. Now you can name three neighbours.',
      tip: 'Say each letter as you play it. Move right for a higher sound and left for a lower one.',
      goal: 'Name and play all three white keys without looking at their labels.',
      variants: landmarks([0, 2, 4], '123', '1232 1321', ([c, d, e]) =>
        `Place your right thumb on ${c}, index finger on ${d} and middle finger on ${e}.`),
    },
    {
      id: 'black-trio', title: 'Three black keys', hands: 'R', minutes: 2, startBpm: 50, targetBpm: 65,
      why: 'A group of three black keys tells you where the remaining white keys live.',
      tip: 'The ring finger is finger 4. Keep it close to the key as you turn back towards your index finger.',
      goal: 'Play the three black keys in both directions without slipping onto a white key.',
      variants: landmarks([6, 8, 10], '234', '1232 1232', ([lo, mid, hi]) =>
        `Find a group of three. Put right fingers 2, 3 and 4 on ${lo}, ${mid} and ${hi}.`),
    },
    {
      id: 'around-the-trio', title: 'F, G, A and B', hands: 'R', minutes: 2, startBpm: 50, targetBpm: 65,
      why: 'F starts just left of three black keys. After G the letters wrap back to A, and after B you reach another C.',
      tip: 'Say “F, G, A, B” on the way up. On the way down, let the first B go before playing B again.',
      goal: 'Find F using the group of three, then name all four white keys in both directions.',
      variants: landmarks([5, 7, 9, 11], '1234', '1234 4321', ([lo, , , hi]) =>
        `Rest your right thumb on ${lo} and the next three fingers on white keys, ending with your ring finger on ${hi}.`),
    },
  ],
};

export const fingers: Unit = {
  id: 'fingers',
  title: 'Five fingers',
  description: 'Give each finger a home key, then play without watching your hands.',
  lessons: [
    {
      id: 'right-walk', title: 'Right hand walk', hands: 'R', minutes: 2, startBpm: 50, targetBpm: 65,
      why: 'One finger per key lets you play a whole phrase from a single position.',
      tip: 'Both thumbs are 1 and both little fingers are 5. Count 1 to 5 going up, then come back down. Hold the last note for four beats.',
      goal: 'Make the little finger sound as clear as the thumb without pressing harder.',
      variants: five('R', '1234 5432 1---'),
    },
    {
      id: 'left-walk', title: 'Left hand walk', hands: 'L', minutes: 2, startBpm: 45, targetBpm: 60,
      why: 'Your left hand has the same finger numbers in the opposite order across the keyboard.',
      tip: 'Start on 5. As you move right the pitch goes up and the finger numbers go down. Let your arm follow the movement.',
      goal: 'Go up and back with five distinct sounds and a steady pulse.',
      variants: five('L', '1234 5432 1---'),
    },
    {
      id: 'double-taps', title: 'Two taps per finger', hands: 'R', minutes: 2, startBpm: 50, targetBpm: 70,
      why: 'Repeated notes need a fresh press. This helps when a melody stays on one key.',
      tip: 'Let each key rise just enough to play again. Keep the other fingers resting lightly above their keys.',
      goal: 'Hear two separate, equally clear sounds on each key.',
      variants: five('R', '1122 3344 5544 3322 11--'),
    },
    {
      id: 'little-finger-turn', title: 'Turn on the little finger', hands: 'L', minutes: 3, startBpm: 45, targetBpm: 65,
      why: 'The left little finger often carries the lowest note in a song. Landing on it gently keeps a bass line even.',
      tip: 'Start with your thumb. As you reach fingers 4 and 5, allow a small movement of the forearm towards the lower notes.',
      goal: 'Keep the same pace through the two turns on finger 5.',
      variants: five('L', '5432 1212 3453 1---'),
    },
    {
      id: 'rolling-three', title: 'Groups of three', hands: 'R', minutes: 3, startBpm: 50, targetBpm: 70,
      why: 'A short pattern can move up the keyboard while your hand stays in one place.',
      tip: 'Think of three small hills. Each starts one key higher. Let the ring finger and little finger move together naturally.',
      goal: 'Play each hill in one smooth motion and return to the starting key.',
      variants: five('R', '1232 2343 3454 321-'),
    },
  ],
};

export const rhythm: Unit = {
  id: 'rhythm',
  title: 'Keeping time',
  description: 'Count a steady beat through repeated notes, long sounds, silences and faster pairs.',
  lessons: [
    {
      id: 'four-count', title: 'Count to four', hands: 'L', minutes: 2, startBpm: 50, targetBpm: 70,
      why: 'A beat is a steady pulse. In this course, every four beats make one bar of music.',
      tip: 'Count “one, two, three, four” aloud. Let beat one sound a little stronger each time the note changes.',
      goal: 'Start each group of four on time without speeding up at the changes.',
      variants: five('L', '1111 2222 3333 1111', 90),
    },
    {
      id: 'long-short', title: 'Hold for two', hands: 'R', minutes: 3, startBpm: 50, targetBpm: 70,
      why: 'Long and short notes give a melody its rhythm. Counting helps you keep time even when your fingers are still.',
      tip: 'Listen first. The first two notes each take one beat. Hold the third note through counts three and four.',
      goal: 'Hold the long notes for two full beats and begin the next bar on one.',
      variants: five('R', '123- 234- 5-3- 2-1-'),
    },
    {
      id: 'silent-beats', title: 'Make room for silence', hands: 'R', minutes: 3, startBpm: 50, targetBpm: 70,
      why: 'Silence has a place in the beat too. A rest lets one phrase end before another begins.',
      tip: 'Lift your fingers for the silent beat and count it out loud. The first two bars are “play, play, play, rest”.',
      goal: 'Keep counting through every rest and come back in on time.',
      variants: five('R', '1230 2340 5040 3210'),
    },
    {
      id: 'split-beat', title: 'Two notes per beat', hands: 'R', minutes: 3, startBpm: 45, targetBpm: 60,
      why: 'Two equal notes inside a beat are called eighth notes. They let a melody move faster over the same pulse.',
      tip: 'Count “one and two and three and four and”. Tap on the numbers and the “ands” in the first bar, then only on the numbers.',
      goal: 'Fit each pair evenly inside a beat without speeding up the following bar.',
      variants: five('R', '11223344 5432 12345432 1---'),
    },
    {
      id: 'rhythm-phrase', title: 'A question and an answer', hands: 'R', minutes: 4, startBpm: 45, targetBpm: 65,
      why: 'A repeated rhythm makes two different groups of notes sound connected.',
      tip: 'Clap the rhythm before playing it. The first and third bars both go “one, two and, three, four”.',
      goal: 'Keep the fast pair short and leave a full beat of silence between phrases.',
      variants: five('R', '1-233-4- 5-30 4-322-3- 1---'),
    },
  ],
};

export const intervals: Unit = {
  id: 'intervals',
  title: 'Steps and skips',
  description: 'Judge the distance between two notes by ear and by touch.',
  lessons: [
    {
      id: 'neighbour-returns', title: 'A step away', hands: 'L', minutes: 2, startBpm: 50, targetBpm: 70,
      why: 'An interval is the distance between two notes. A step to the next letter is called a second.',
      tip: 'Return to your middle finger after visiting the key on either side. Listen for the difference between going higher and lower.',
      goal: 'Find the middle key again using touch alone.',
      variants: five('L', '3234 3432 3212 3---'),
    },
    {
      id: 'skip-one', title: 'Skip a key', hands: 'R', minutes: 3, startBpm: 50, targetBpm: 70,
      why: 'Counting the starting key, the skipped key and the landing key gives three letters. This interval is a third.',
      tip: 'Skip a finger when you skip a white key. Travel from 1 to 3 to 5, then listen for the same shape starting on finger 2.',
      goal: 'Play every skip cleanly without brushing the key in between.',
      variants: five('R', '1353 2424 5313 1---'),
    },
    {
      id: 'fourths', title: 'Reach a fourth', hands: 'L', minutes: 3, startBpm: 45, targetBpm: 65,
      why: 'A fourth spans four letter names. Your hand can learn the distance without counting every key.',
      tip: 'Alternate fingers 5 and 2, then 4 and 1. Let the arm shift a little with each change.',
      goal: 'Hear the same upward and downward movement in both pairs.',
      variants: five('L', '1414 2525 4141 1---'),
    },
    {
      id: 'home-fifth', title: 'Home and the fifth', hands: 'R', minutes: 3, startBpm: 50, targetBpm: 70,
      why: 'The two outer keys of your five-finger position form a fifth. They often give a tune its sense of home.',
      tip: 'Let the thumb go as the little finger lands. In the second bar, play the notes in between on the way down.',
      goal: 'Move easily between the outer keys, keeping the three middle fingers relaxed.',
      variants: five('R', '1515 4321 5151 1---'),
    },
    {
      id: 'interval-trail', title: 'Mix steps and skips', hands: 'L', minutes: 3, startBpm: 45, targetBpm: 65,
      why: 'Recognising the next distance makes a new bass line easier to learn.',
      tip: 'Say “skip, step, skip” through the first four notes. On the next pass look one note ahead as you play.',
      goal: 'Keep the same pulse over steps, thirds and the final leap home.',
      variants: five('L', '1324 3542 3145 1---'),
    },
  ],
};

export const together: Unit = {
  id: 'together',
  title: 'Playing together',
  description: 'Trade a phrase, move in pairs, then let the hands play different rhythms.',
  lessons: [
    {
      id: 'echo-hands', title: 'Echo across the keyboard', hands: 'both', minutes: 3, startBpm: 45, targetBpm: 65,
      why: 'Handing a phrase from one hand to the other is a gentle first step towards playing with both.',
      tip: 'The right hand calls and the left copies it lower down. Keep both hands on their starting keys, ready to play.',
      goal: 'Switch hands every four beats with no extra gap.',
      variants: duet('1232 0000 321- 0000', '0000 1232 0000 321-'),
    },
    {
      id: 'mirror-hands', title: 'Mirror the fingers', hands: 'both', minutes: 3, startBpm: 45, targetBpm: 60,
      why: 'The same finger number on each hand can move the notes in opposite directions. This is contrary motion.',
      tip: 'Start with both thumbs. Walk out to both little fingers and return. Watch for notes in the same column and play them together.',
      goal: 'Hear one clear landing per beat as your hands move apart and back.',
      variants: duet('1234 5432 1---', '5432 1234 5---'),
    },
    {
      id: 'parallel-hands', title: 'Travel side by side', hands: 'both', minutes: 3, startBpm: 40, targetBpm: 60,
      why: 'The same letter in two registers sounds an octave apart. Moving both hands the same way keeps that distance constant.',
      tip: 'Start with right 1 and left 5. Both hands move right together, even though the finger numbers run in opposite directions.',
      goal: 'Match each pair of letters all the way up and back.',
      variants: duet('1234 5432 1---', '1234 5432 1---'),
    },
    {
      id: 'bass-anchor', title: 'Hold the lower note', hands: 'both', minutes: 3, startBpm: 45, targetBpm: 65,
      why: 'A sustained low note can support several higher notes. This is a first way to accompany a melody.',
      tip: 'Keep the left key down through all four counts while the right hand walks. “Hold” in the left row means keep the key down.',
      goal: 'Hear the bass ringing through each whole bar without striking it again early.',
      variants: duet('1232 3454 5432 1---', '1--- 1--- 5--- 1---'),
    },
    {
      id: 'right-anchor', title: 'Let the bass move', hands: 'both', minutes: 4, startBpm: 45, targetBpm: 65,
      why: 'A melody can linger on a note while the bass keeps moving under it.',
      tip: 'Play the left part alone first. Add the right note on beat one and let it sound until the next bar.',
      goal: 'Keep a full, unbroken top note while the lower notes change.',
      variants: duet('3--- 5--- 2--- 1---', '1231 3453 5432 1---'),
    },
  ],
};
