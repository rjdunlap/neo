import { describe, expect, it } from 'vitest';
import { hasLesson, lessonStyle, opensWithLesson, type LessonAsk } from './lesson';

const ask = (over: Partial<LessonAsk> = {}): LessonAsk => ({
  lessons: [8],
  level: 8,
  history: [],
  explaining: true,
  elsewhere: false,
  ...over,
});

describe('opensWithLesson', () => {
  it('opens her first round at a level that brings a new idea', () => {
    expect(opensWithLesson(ask())).toBe(true);
    expect(opensWithLesson(ask({ history: [{ level: 7 }] }))).toBe(true);
  });

  it('does not repeat once she has played the level lately', () => {
    expect(opensWithLesson(ask({ history: [{ level: 8 }] }))).toBe(false);
  });

  it('plays again as a refresher once the level has left her recent rounds', () => {
    const later = Array.from({ length: 10 }, () => ({ level: 9 }));
    expect(opensWithLesson(ask({ history: later }))).toBe(true);
  });

  it('stays off at levels without a lesson, with explaining turned off, and in demos, stories and couch play', () => {
    expect(opensWithLesson(ask({ level: 9 }))).toBe(false);
    expect(opensWithLesson(ask({ lessons: undefined }))).toBe(false);
    expect(opensWithLesson(ask({ explaining: false }))).toBe(false);
    expect(opensWithLesson(ask({ elsewhere: true }))).toBe(false);
  });

  it('names the levels the pause sheet offers "Show me how" on', () => {
    expect(hasLesson([8], 8)).toBe(true);
    expect(hasLesson([8], 9)).toBe(false);
    expect(hasLesson(undefined, 8)).toBe(false);
  });
});

describe('lessonStyle', () => {
  it('shows the youngest, guides preschool and pre-K, explains to school age, and leaves grown-ups alone', () => {
    expect(lessonStyle('lap')).toBe('show');
    expect(lessonStyle('toddler')).toBe('show');
    expect(lessonStyle('preschool')).toBe('guided');
    expect(lessonStyle('prek')).toBe('guided');
    expect(lessonStyle('school')).toBe('explain');
    expect(lessonStyle('grownup')).toBe('none');
  });
});
