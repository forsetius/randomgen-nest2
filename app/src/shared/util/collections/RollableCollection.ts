import { roll } from '@forsetius/glitnir-shared';

/**
 * Array with helper to pick a random element.
 */
export class RollableCollection<T> extends Array<T> {
  public constructor(items?: readonly T[]);
  public constructor(items: readonly T[] | number = []) {
    // Native array methods construct their result by passing an initial length.
    super(typeof items === 'number' ? items : 0);

    if (typeof items !== 'number') {
      for (const item of items) {
        this.push(item);
      }
    }
  }

  public getRandom(): T {
    const position = roll(this.length) - 1;

    return this[position]!;
  }
}
