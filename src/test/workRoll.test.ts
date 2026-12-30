import { describe, expect, it } from 'vitest';
import { atCenter, offsetOnRoll, restAfter, softNotch, TURN } from '@/lib/workRoll';

describe('the roll of projects', () => {
  it('has no ends', () => {
    expect(atCenter(6, 6)).toBe(0);
    expect(atCenter(-1, 6)).toBe(5);
    expect(offsetOnRoll(5, 0, 6)).toBe(-1);
    expect(offsetOnRoll(0, 11, 6)).toBe(1);
  });
  it('turns a project out of sight exactly where it comes back around', () => {
    expect(Math.cos(offsetOnRoll(3, 0, 6) * TURN(6))).toBeCloseTo(0);
  });
  it('rests on the next project in the direction of travel', () => {
    expect(restAfter(0.45, 1)).toBe(1);
    expect(restAfter(-0.45, -1)).toBe(-1);
    expect(restAfter(2.6, 1)).toBe(3);
  });
  it('ignores a nudge, and goes back when the scroll turned around', () => {
    expect(restAfter(0.1, 1)).toBe(0);
    expect(restAfter(-0.1, -1)).toBe(0);
    expect(restAfter(0.6, -1)).toBe(0);
  });
  it('never runs backward on its way between projects', () => {
    let last = softNotch(0);
    for (let at = 0.01; at <= 2; at += 0.01) {
      const next = softNotch(at);
      expect(next).toBeGreaterThan(last);
      last = next;
    }
    expect(softNotch(1)).toBeCloseTo(1);
  });
});
