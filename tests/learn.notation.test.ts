import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isBlackKey, PIANO_MAX, PIANO_MIN } from '../src/core/pitch';
import { Keyboard, type KeyboardProps } from '../src/ui/keyboard/Keyboard';
import { computeKeyboardRange } from '../src/ui/keyboard/layout';
import { Timeline, type LessonNotation } from '../src/ui/notation/Timeline';
import { buildSequence } from './helpers/stepBuilder';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let width: number;
let frame: FrameRequestCallback;
beforeEach(() => {
  width = 800;
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => width);
  vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => {
    frame = fn;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function strings(selector: string) {
  return [...container.querySelectorAll(selector)].map((node) => node.textContent);
}

describe('Learn instructions', () => {
  const sequence = buildSequence({
    steps: [
      { R: 'C4', tick: 0 }, { R: 'D4', tick: 1 }, { R: 'E4', tick: 2 },
      { R: 'G4', tick: 4 }, { R: '.', tick: 8 },
    ],
  });
  const lesson: LessonNotation = {
    ticksPerQuarter: 2,
    showFingers: true,
    fingerAt: (tick) => tick + 1,
  };

  it('uses the active row, beat counts and suggested fingers, without passage controls', () => {
    const onSeek = vi.fn();
    const props = { sequence, measures: [], lesson, stepIndex: 0, getPosition: () => 0, onSeek };
    act(() => root.render(createElement(Timeline, props)));
    expect(strings('.tl__tab-letter')).toEqual(['R']);
    expect(strings('.tl__count')).toEqual(['1', '&', '2', '3–4', 'End']);
    expect(strings('.nt-token__finger')).toEqual(['1', '2', '3', '5']);
    expect(strings('.nt-word')).toEqual(['Lift']);
    expect(container.querySelector('.nt-token')?.getAttribute('aria-label')).toBe('Right hand: press C4, finger 1');
    expect(container.querySelector('.tl__measure')).toBeNull();
    const step = container.querySelector<HTMLButtonElement>('[data-step="1"] .tl__cells')!;
    expect(step.textContent).toContain('And after beat 1');
    act(() => step.click());
    expect(onSeek).toHaveBeenCalledWith(1);
    act(() => root.render(createElement(Timeline, { ...props, lesson: { ...lesson, showFingers: false } })));
    expect(strings('.nt-token__finger')).toEqual([]);
    expect(strings('.nt-token__label')).toEqual(['C4', 'D4', 'E4', 'G4']);
  });

  it('keeps a short drill still, switches to a browsable strip if its viewport narrows', () => {
    let pos = 0;
    const props = { sequence, measures: [], lesson, stepIndex: 0, getPosition: () => pos, onSeek: vi.fn() };
    act(() => root.render(createElement(Timeline, props)));
    const nav = container.querySelector<HTMLElement>('.tl-nav')!;
    const strip = container.querySelector<HTMLElement>('.tl__strip')!;
    const marker = container.querySelector<HTMLElement>('.tl__marker')!;
    expect(nav.hidden).toBe(true);
    const initial = strip.style.transform;
    const start = marker.style.left;
    pos = 2;
    act(() => frame(10));
    expect(strip.style.transform).toBe(initial);
    expect(marker.style.left).not.toBe(start);
    width = 256;
    act(() => frame(20));
    expect(nav.hidden).toBe(false);
    expect(strip.style.transform).not.toBe(initial);
  });

  it('pairs fingers with chord pitches and distinguishes holding from silence in the other hand', () => {
    const both = buildSequence({
      ticksPerStep: 2,
      steps: [{ L: 'C3 E3 G3' }, { R: 'C4' }, { R: 'D4', L: '.' }, { R: 'G4' }, { R: '.' }],
    });
    const fingerAt: LessonNotation['fingerAt'] = (_, hand, key) => {
      if (hand === 'R') return 1;
      return key === 48 ? 5 : key === 52 ? 3 : 1;
    };
    act(() => root.render(createElement(Timeline, {
      sequence: both, lesson: { ...lesson, fingerAt }, measures: [], stepIndex: 0, getPosition: () => 0, onSeek: vi.fn(),
    })));
    expect(strings('.tl__tab-letter')).toEqual(['R', 'L']);
    expect(strings('.tl__row--L .nt-token__label')).toEqual(['G3', 'E3', 'C3']);
    expect(strings('.tl__row--L .nt-token__finger')).toEqual(['1', '3', '5']);
    expect(strings('.tl__row--L .nt-word')).toEqual(['Hold', 'Lift', 'Rest', 'Rest']);
  });
});

describe('Learn keyboard', () => {
  it('frames whole black-key groups around each landmark, staying within piano bounds', () => {
    for (let key = PIANO_MIN; key <= PIANO_MAX; key++) {
      const { low, high } = computeKeyboardRange([key], { minSemitones: 12, completeGroups: true });
      expect(low).toBeGreaterThanOrEqual(PIANO_MIN);
      expect(high).toBeLessThanOrEqual(PIANO_MAX);
      expect(low).toBeLessThanOrEqual(key);
      expect(high).toBeGreaterThanOrEqual(key);
      expect(isBlackKey(low) || isBlackKey(high)).toBe(false);
      expect(low === PIANO_MIN || !isBlackKey(low - 1)).toBe(true);
      expect(high === PIANO_MAX || !isBlackKey(high + 1)).toBe(true);
    }
  });

  it.each([320, 1100])('keeps MIDI dots clear of black and white finger guides at width %d', (pixels) => {
    width = pixels;
    const audition = { press: vi.fn(), release: vi.fn() };
    const props: KeyboardProps = {
      lesson: true, hands: ['R', 'L'], frameKeys: [48, 61, 67], labelKeys: [48, 61, 67],
      expected: { R: [61], L: [48] }, struck: { R: [61] },
      fingers: { R: { 61: 2, 67: 5 }, L: { 48: 5 } },
      physicalDown: [48, 61, 62], wrong: [62], pedalDown: false, showPhysical: true, showWrong: true, audition,
    };
    act(() => root.render(createElement(Keyboard, props)));
    expect(container.querySelector('.kb-fit')).toBeNull();
    expect(strings('.kb-finger')).toEqual(['5', '2']);
    expect(strings('.kb-guide li')).toEqual(['1 Thumb', '2 Index', '3 Middle', '4 Ring', '5 Little']);
    expect(container.querySelector('[data-midi="62"] .kb-wrong-badge')).not.toBeNull();
    for (const midi of [48, 61]) {
      const key = container.querySelector(`[data-midi="${midi}"]`)!;
      const dot = key.querySelector('.kb-physical')!;
      const guide = key.querySelector('.kb-finger circle')!;
      const lowerEdge = Number(guide.getAttribute('cy')) + Number(guide.getAttribute('r'));
      const upperEdge = Number(dot.getAttribute('cy')) - Number(dot.getAttribute('r'));
      expect(lowerEdge).toBeLessThan(upperEdge);
      expect(key.querySelector('.kb-text')).not.toBeNull();
      expect(key.getAttribute('aria-label')).toContain(midi === 48 ? 'left hand finger 5' : 'right hand finger 2');
    }
    const sharp = container.querySelector('[data-midi="61"]')!;
    act(() => {
      for (const type of ['keydown', 'keyup']) {
        sharp.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', bubbles: true }));
      }
    });
    expect(audition.press).toHaveBeenCalledWith(61);
    expect(audition.release).toHaveBeenCalledWith(61);
    act(() => root.render(createElement(Keyboard, { ...props, fingers: undefined })));
    expect(container.querySelector('.kb-guide')).toBeNull();
    expect(container.querySelector('.kb-finger')).toBeNull();
    expect(container.querySelectorAll('.kb-physical')).toHaveLength(3);
  });
});
