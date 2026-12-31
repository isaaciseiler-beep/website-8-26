import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pointerGrid } from '@/lib/pointers';

describe('the pointers on Page not found', () => {
  it.each([[900, 780], [343, 560], [560, 960], [1700, 1300], [700, 300]])('fill %i by %i without touching or repeating', (width, height) => {
    const { size, spots } = pointerGrid(width, height);
    expect(spots.length).toBeGreaterThanOrEqual(8);
    expect(spots.length).toBeLessThanOrEqual(35);
    for (const { x, y } of spots) {
      expect(x - size / 2).toBeGreaterThanOrEqual(-.01); expect(x + size / 2).toBeLessThanOrEqual(width + .01);
      expect(y - size / 2).toBeGreaterThanOrEqual(-.01); expect(y + size / 2).toBeLessThanOrEqual(height + .01);
    }
    spots.forEach((a, index) => spots.slice(index + 1).forEach(b => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(size)));
  });

  it('has a file for every photo, and no spare ones', () => {
    const named = [...readFileSync('src/lib/pointers.ts', 'utf8').match(/const PHOTOS = \[(.*?)\]/)![1].matchAll(/\d\d/g)].map(([id]) => `${id}.webp`).sort();
    expect(new Set(named).size).toBe(named.length);
    expect(readdirSync('public/pointers').sort()).toEqual(named);
    expect(existsSync('public/404.html')).toBe(false);
  });
});
