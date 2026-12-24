import type { Lang } from '../../shared/types/Lang.js';
import type { DiceSession } from './AstrometricsDice.js';

export interface DescribedEntry {
  readonly name: string;
  readonly description: string;
  readonly details?: string;
}

export interface LocalizedDescribedEntry {
  readonly name: Record<Lang, string>;
  readonly description: Record<Lang, string>;
  readonly details?: Record<Lang, string>;
}

/** Flattens an extended dictionary description into the public description field. */
export function toDescription({
  id,
  name,
  description,
  details,
}: DescribedEntry & { readonly id: string }) {
  return {
    id,
    name,
    description: details ? `${description}\n\n${details}` : description,
  };
}

interface RollRange {
  readonly min: number;
  readonly max: number;
}

export interface TableRow extends RollRange {
  readonly id: string;
}

export class AstrometricsTableError extends Error {
  public constructor(
    public readonly table: string,
    public readonly value: string | number,
  ) {
    super(`No result for ${value.toString()} in Astrometrics table '${table}'`);
    this.name = 'AstrometricsTableError';
  }
}

export function findRow<Row extends RollRange>(
  table: string,
  rows: readonly Row[],
  value: number,
): Row {
  const match = rows.find(({ min, max }) => value >= min && value <= max);
  if (!match) {
    throw new AstrometricsTableError(table, value);
  }
  return match;
}

/** Rolls either a zero-based percentile or a regular die against a contiguous table. */
export function drawRow<Row extends RollRange>(
  dice: DiceSession,
  step: string,
  rows: readonly Row[],
): Row {
  const first = rows[0];
  const last = rows.at(-1);
  if (!first || !last) {
    throw new AstrometricsTableError(step, 'empty table');
  }

  const offset = first.min === 0 ? -1 : 0;
  return findRow(step, rows, dice.roll(step, last.max - offset, 1, offset));
}

export function describeEntry<Entry extends LocalizedDescribedEntry>(
  table: string,
  entries: Readonly<Record<string, Entry>>,
  id: string,
  lang: Lang,
): Omit<Entry, keyof LocalizedDescribedEntry> &
  DescribedEntry & { readonly id: string } {
  const entry = entries[id];
  if (!Object.hasOwn(entries, id) || !entry) {
    throw new AstrometricsTableError(table, id);
  }
  const { name, description, details, ...metadata } = entry;
  return {
    ...metadata,
    id,
    name: name[lang],
    description: description[lang],
    ...(details && { details: details[lang] }),
  };
}
