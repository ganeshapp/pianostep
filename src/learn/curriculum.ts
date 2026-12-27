import { accompaniment } from './course/accompaniment';
import { fingers, intervals, keyboard, rhythm, together } from './course/foundations';
import { broken, chords, octaves, scaleWork } from './course/technique';
import type { Unit } from './course/score';

export { generateExercise, type Exercise, type Unit, type Lesson, type Variant } from './course/score';

export const units: Unit[] = [
  keyboard, fingers, rhythm, intervals, together, scaleWork, chords, broken, octaves, accompaniment,
];
