import { describe, expect, it } from 'vitest';
import { progressSummary } from './progress';

const steps = [{ resourceId: 'a' }, { resourceId: 'b' }, { resourceId: 'c' }];

describe('progressSummary', () => {
  it('starts at the first lesson', () => {
    expect(progressSummary(steps, new Set())).toEqual({
      done: 0,
      total: 3,
      complete: false,
      next: steps[0],
    });
  });

  it('goes on from the first lesson not completed, also when a later one is', () => {
    const summary = progressSummary(steps, new Set(['a', 'c']));
    expect(summary).toMatchObject({ done: 2, complete: false });
    expect(summary.next).toBe(steps[1]);
  });

  it('is complete when every lesson is, and has nothing next', () => {
    expect(progressSummary(steps, new Set(['a', 'b', 'c']))).toMatchObject({
      done: 3,
      complete: true,
      next: null,
    });
  });

  it('counts only lessons still in the course', () => {
    expect(progressSummary(steps, new Set(['a', 'gone']))).toMatchObject({ done: 1 });
  });

  it('calls a course without lessons not complete', () => {
    expect(progressSummary([], new Set())).toMatchObject({ complete: false, next: null });
  });
});
