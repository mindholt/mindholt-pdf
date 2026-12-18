import { describe, expect, it } from 'vitest';
import { moveItem } from '@/lib/pdf/page-preview';

describe('Move PDF pages', () => {
  it('uses original page numbers after consecutive moves and keeps previous orders for undo', () => {
    const original = [1, 2, 3];
    const first = moveItem(original, 2, 0);
    const second = moveItem(first, 1, 2);
    expect(second).toEqual([3, 2, 1]);
    expect(first).toEqual([3, 1, 2]);
    expect(original).toEqual([1, 2, 3]);
  });

  it.each([[-1, 0], [0, -1], [2, 3], [3, 2], [0, 0]])('ignores no-op positions %i and %i', (from, to) => {
    const order = [1, 2, 3];
    expect(moveItem(order, from, to)).toBe(order);
  });
});
