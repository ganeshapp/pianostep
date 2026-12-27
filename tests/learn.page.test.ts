import { StrictMode, act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Learn from '../src/ui/learn/Learn';
import { loadProgress } from '../src/learn/store';
import { planDay } from '../src/learn/progress';
import { COURSE_KEY, loadGlobalPrefs, saveGlobalPrefs, writeCourseData } from '../src/storage/prefs';
import { FakeMidi, FakeSampler } from './helpers/fakes';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const services = vi.hoisted(() => ({ midi: null as unknown, sampler: null as unknown }));
vi.mock('../src/app/services', () => services);
let midi: FakeMidi;
let sampler: FakeSampler;
let host: HTMLDivElement;
let root: Root;

function render(id?: string, from?: string) {
  act(() => root.render(createElement(StrictMode, null, createElement(Learn, { id, from, key: id ?? 'plan' }))));
}

function get<T extends HTMLElement = HTMLElement>(selector: string) {
  const found = host.querySelector<T>(selector);
  if (!found) throw new Error('Missing ' + selector);
  return found;
}

async function click(label: string) {
  const button = [...host.querySelectorAll('button')].find((button) =>
    (button.getAttribute('aria-label') || button.textContent).trim() === label);
  if (!button) throw new Error(`Missing button "${label}" in ${host.innerText || host.textContent}`);
  await act(async () => button.click());
}

function choose(mode: string) {
  act(() => get<HTMLInputElement>(`input[value="${mode}"]`).click());
}

function press(...notes: number[]) {
  act(() => {
    for (const key of notes) {
      midi.press(key);
      midi.release(key);
    }
  });
}

async function elapse(ms: number) {
  await act(async () => {
    sampler.currentTime += ms / 1000;
    await vi.advanceTimersByTimeAsync(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  sampler = new FakeSampler();
  midi = new FakeMidi();
  services.sampler = sampler;
  services.midi = Object.assign(midi, { outputs: () => [], errorMessage: null });
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  expect(midi.listenerCount).toBe(0);
  expect(sampler.listenerCount).toBe(0);
  host.remove();
  vi.useRealTimers();
  localStorage.clear();
});

describe('Learn pages', () => {
  it('picks up the plan from another browser tab and responds to clearing the site', () => {
    render();
    const p = loadProgress();
    writeCourseData(planDay(p, p.day, 5));
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: COURSE_KEY })); });
    expect(host.querySelectorAll('.learn-agenda li')).toHaveLength(2);
    localStorage.clear();
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: null })); });
    expect(host.querySelectorAll('.learn-agenda li')).toHaveLength(5);
  });

  it('starts a plan, gives feedback on corrections, records two passes and resumes from storage', async () => {
    render();
    expect(get('h1').textContent).toBe('Find middle C');
    await click('5 minutes');
    expect(host.querySelectorAll('.learn-agenda li')).toHaveLength(2);
    render('middle-c');
    choose('follow');
    await click('Start');
    press(62, 60, 60, 60, 60);
    expect(get('.lesson-feedback').textContent).toContain('80% notes');
    expect(loadProgress().records['middle-c'].passes).toBe(0);
    await click('Try again');
    press(60, 60, 60, 60);
    expect(get('.lesson-feedback').textContent).toContain('First pass');
    await click('Play again');
    press(60, 60, 60, 60);
    expect(get('.lesson-feedback a').getAttribute('href')).toBe('#/learn/black-pair');
    render();
    expect(get('.learn-agenda').textContent).toContain('1 of 2 done');
    expect(get('h1').textContent).toBe('Two black keys');
    await click('Practice record');
    expect(get('dialog').textContent).toContain('3 runs');
    saveGlobalPrefs({ lastPieceId: 'song' });
    await click('Reset lesson progress…');
    await click('Reset progress');
    expect(get('h1').textContent).toBe('Find middle C');
    expect(loadGlobalPrefs().lastPieceId).toBe('song');
  });

  it('keeps Listen ungraded and requires an explicit self-check after playing along without MIDI', async () => {
    midi.disconnect();
    render('middle-c');
    await click('Play demo');
    await elapse(5000);
    expect(get('.lesson-feedback').textContent).toContain('Your turn');
    expect(loadProgress().records).toEqual({});
    choose('along');
    await click('Play');
    await elapse(10000);
    expect(get('.lesson-feedback').textContent).toContain('Self-check');
    expect(loadProgress().records).toEqual({});
    await click('Yes, I did');
    expect(loadProgress().records['middle-c']).toMatchObject({ selfPasses: 1, passes: 1, accuracy: null, bestBpm: 0 });
    expect(get('.lesson-tempo').textContent).toContain('55 BPM');
  });

  it('can rotate positions after a pass and stops auto-repeat at the goal', async () => {
    render('middle-c');
    choose('follow');
    await click('Options');
    act(() => get<HTMLInputElement>('.lesson-options .dialog-body > label:last-of-type input').click());
    await click('Close');
    await click('Start');
    press(60, 60, 60, 60);
    await elapse(2000);
    expect(get<HTMLSelectElement>('select[aria-label="Variation"]').value).toBe('1');
    expect(get('.lesson-transport').textContent).toContain('C5');
    press(72, 72, 72, 72);
    await elapse(2100);
    expect(get('.lesson-feedback').textContent).toContain('Lesson complete');
    expect(loadProgress().records['middle-c'].passes).toBe(2);
  });

  it('cancels a pending repeat on navigation and validates the return link', async () => {
    render('middle-c', 'local-abc');
    expect(get('a[href="#/piece/local-abc"]').textContent).toContain('Back to piece');
    act(() => get('.lesson-repeat input').click());
    choose('follow');
    await click('Start');
    press(60, 60, 60, 60);
    render('homeward');
    await elapse(2000);
    expect(get('.lesson-transport').textContent).toContain('Play demo');
    expect(get('h1').textContent).toBe('Homeward');
    expect(midi.listenerCount).toBe(3);
    render('unknown');
    expect(get('a').getAttribute('href')).toBe('#/learn');
  });

  it('names a key outside the exercise view and guides a new player to the right octave', async () => {
    render('middle-c');
    choose('follow');
    act(() => midi.press(48));
    expect(get('.lesson-transport').textContent).toContain('Your keys · C3');
    act(() => midi.release(48));
    await click('Start');
    act(() => midi.press(48));
    expect(get('.lesson-transport').textContent).toContain('Try C4, the white key one octave to the right');
    act(() => midi.release(48));
    expect(get('.lesson-transport').textContent).toContain('Waiting for: C4');
    expect(loadProgress().records).toEqual({});
  });
});
