# Learn piano with Piano Steps

Open **Learn** and choose a practice length. Start with **Find middle C** if you have never played. Each lesson has a starting position, a reason for practising, a movement or listening tip and a goal you can check yourself. Start with the first position offered. The other positions are there to try once the movement feels familiar.

The course uses 50 lessons with 245 playable versions in total. All exercises, including the closing piece *Homeward*, were written for these lessons. They use C3 through B5 and fit on a keyboard that includes those keys. C4 is middle C. Finger numbers on either hand run from the thumb (1) to the little finger (5).

## A first practice session

1. Sit facing the keys with room for your elbows to move. Leave the sustain pedal alone so you can hear when a key comes up. Find the white key just left of a pair of black keys near the centre.
2. Listen to the four taps. With your right thumb, copy them on C4, lifting between taps. With a MIDI piano, **Follow me** waits for the right note. If you are playing without MIDI, use **Play along** and rate your run yourself.
3. Look away and find C4 again. After two successful runs, try the next exercise on the black pair. If your hand feels tense, take a break. Come back more slowly and check the setup.
4. Finish with a small test away from the screen. Find another pair of black keys, then the C beside it. Listen for how the two Cs sound alike at different heights.

## The learning path

| Unit | What to practise, in order | What to notice |
| --- | --- | --- |
| 1. Keyboard landmarks | Middle C, black pairs, C–D–E, black groups of three, F–G–A–B | Find a white key by the group beside it. |
| 2. Five fingers | Right walk, left walk, double taps, little finger turns, groups of three | The left hand counts down as the pitch goes up. Keep the sound even through a turn. |
| 3. Keeping time | Groups of four, two-beat holds, silent beats, eighth notes, question and answer | Count aloud through a long note or a silence. Say “and” halfway between beats. |
| 4. Steps and skips | Seconds, thirds, fourths, fifths, mixed intervals | Look one note ahead. Feel the distance from the key under your finger. |
| 5. Playing together | Echoes, mirrored fingers, parallel motion, held bass, held melody | Keep one hand quiet as the other moves. Listen for one landing when both play together. |
| 6. Major scales | Right thumb pass, left crossing, full right scale, full left scale, parallel scale | The two hands cross at different times. Learn each separately first. |
| 7. Building chords | Two notes together, major and minor triads, left triad, chord changes | Hear all three notes together. Compare A major with A minor and find the single note that changes. |
| 8. Broken chords | Right and left broken triads, right and left one-octave arpeggios, a two-hand relay | Let the hand travel. Listen for the same pulse when the other hand takes over. |
| 9. Octave moves | Thumb jumps, little finger jumps, alternating low and high, moving a phrase, bass jumps under a tune | Look towards the landing key before you move. Each octave uses separate strikes, so there is no need to hold a stretch. |
| 10. Accompaniment | Bass on one, fifth on three, bass and chord, Alberti bass, *Homeward* | The left hand supplies a quieter pulse beneath an independent tune. Try each hand alone, then both slowly. |

## Moving on

- **Follow me** checks key presses at your own speed. **Steady steps** spaces the columns evenly, which is useful for learning a movement. **Listen** and **Play along** preserve the actual rhythm, including rests.
- The first two units accept Follow me or Play along passes. From unit 3, use Play along at the target tempo. Start slowly, keep a relaxed motion and raise the tempo in small steps. Complete two passes with the requested hands to finish a lesson.
- MIDI can check which keys you played and when they started. Use your own ears to check releases, volume and smoothness, and your own judgement to check fingering and comfort. The self-check option supports instruments without a MIDI connection.
- In reviews, try a familiar shape from a new starting note. Then try a beginner piece in the **Library**. Search its first few bars for something familiar, such as repeated notes, a pair of thirds or a bass note held under a melody. Practise just those bars before adding more.

## Planning a session

Choose a 5, 10 or 15 minute plan. The estimates allow for listening and repeats. Finish at a comfortable pace. You can close the tab after a pass and pick it up later in the same browser. Changing the time budget keeps the items you have already finished today.

The plan starts with a review when one is due and the next new lesson still fits. It then adds unfinished lessons in order, using spare time for familiar skills. Complete a review with one pass. Reviews come back after 1, 3, 7 and then 14 days as you keep passing. A difficult return brings the skill back sooner. The course stays open so you can always practise outside the plan.

Select **Repeat** to go again after a short pause. Repeats stop at a new lesson or review milestone. For repeated practice in more than one position, open **Options** and choose the variation setting. Each successful repeat or demonstration moves to the next position. In **Play along** a successful run adds up to 5 beats per minute towards the target unless you switch off the automatic increase. You can adjust the speed yourself at any point.

## Understanding feedback

With MIDI connected, aim for at least 90% correct notes. Play along also asks for 80% on time. A chord can earn credit for each note independently. The app counts a correct attack once and divides correct attacks by the larger of the expected and played note counts. Missing or extra presses reduce the score. In Play along each key press is compared with the nearest expected attack time. The timing percentage counts the share of expected notes matched within 180 milliseconds of that time. Audio and MIDI latency can affect the result.

Follow me checks pitches at your pace. Steady steps can show timing against its evenly spaced steps but only Play along checks the exercise’s rhythm. Listening, skipping ahead, pausing, losing a MIDI connection or isolating one hand of a duet does not earn a pass. Start a fresh full run when you are ready. With no MIDI connection, rate your own performance after a full Play along run. Self-checks are labelled separately and never produce MIDI scores.

**Practice record** shows each lesson’s latest measured accuracy and rhythm, its best successful Play along tempo with MIDI and its next review. Clearing lesson progress here keeps your song library and its settings. Clearing all local data from **About & credits** removes both kinds of progress and any imports.

## Taking a skill into a piece

Open any library piece or import one of your own. Choose the hands and measures you want to work on, then open **Related lessons**. The app looks for movements like an octave jump, a run of adjacent keys or a sustained note against a moving line. Each suggestion includes a link to the first example in that passage. You can practise the suggested skill and use **Back to piece** to return. The suggestions are based on the notes in your selection, so a short selection may have no matches.

## How the exercises are generated

The unit list in [curriculum.ts](../src/learn/curriculum.ts) defines the teaching order. [Foundations](../src/learn/course/foundations.ts), [technique](../src/learn/course/technique.ts) and [accompaniment](../src/learn/course/accompaniment.ts) supply the original patterns, finger choices and instructions.

- Five-finger drills regenerate a row of adjacent white keys from a new root. This preserves the physical exercise even when the size of a musical interval changes.
- Scales, triads and arpeggios transpose exact semitone distances. Their allowed starting notes are chosen to fit the supplied fingering. Black keys are named with sharps throughout the app.
- The accompaniment generator combines an independent melody with a bass pattern over changing chords. Both parts transpose together. Its demonstration plays the bass more quietly to let the tune stand out.
- [The compiler](../src/learn/course/score.ts) interprets one pattern per hand. Each space separates bars of four beats. A digit selects a key and its finger from the position table. Brackets group simultaneous notes, a dash extends a note and zero leaves silence. Four cells fill a bar in quarter notes and eight fill it in eighth notes. For instance, `1234 [135]--0` gives four single notes, a three-beat chord and one beat of silence.
- The compiler builds a two-staff source score in memory. The same preparation and step logic used by the song library drives playback, keyboard highlights and MIDI following. Each finger belongs to a specific attack, so it can change as the hand moves.
- Preserve lesson and variation IDs when editing, as local progress refers to them. Run `npm test -- tests/learn.curriculum.test.ts` to check the score, rhythm, range, simultaneous finger assignments and notation round trips across all variations.
