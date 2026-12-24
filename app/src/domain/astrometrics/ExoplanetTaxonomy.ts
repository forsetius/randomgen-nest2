import type { Lang } from '../../shared/types/Lang.js';
import type { DiceSession } from './AstrometricsDice.js';
import exoplanets from './dictionaries/exoplanets.json' with { type: 'json' };
import { describeEntry, drawRow, type TableRow } from './RollTable.js';

interface ClassificationTable {
  readonly rank: string;
  readonly rows: readonly TableRow[];
  readonly classes?: Readonly<Record<string, string>>;
}

interface ClassificationChoice {
  readonly rank: string;
  readonly id: string;
}

export const exoplanetClassificationTable = 'group';

const tables: Readonly<Record<string, ClassificationTable>> = exoplanets.tables;

export function describeExoplanetTaxon(id: string, lang: Lang) {
  return describeEntry('exoplanets', exoplanets.entries, id, lang);
}

/** Lists the printed types in a known group and class without rolling a new class. */
export function listedExoplanetTypes(
  group: string,
  worldClass: string | undefined,
): string[] {
  if (!worldClass) {
    return [];
  }
  const groupTable = tables[group];
  if (groupTable?.rank === 'type') {
    // The small-body table puts the class and type into the same roll.
    return groupTable.rows
      .filter(({ id }) => groupTable.classes?.[id] === worldClass)
      .map(({ id }) => id);
  }

  const classTable = tables[worldClass];
  return classTable?.rank === 'type' &&
    groupTable?.rows.some(({ id }) => id === worldClass)
    ? classTable.rows.map(({ id }) => id)
    : [];
}

/** Follows the tables from the supplied entry until there is no eligible child table. */
export function rollExoplanetTaxonomy(
  dice: DiceSession,
  step: string,
  start: string,
  ranks?: readonly string[],
): ClassificationChoice[] {
  const choices: ClassificationChoice[] = [];
  let tableId = start;
  let table = tables[tableId];

  while (table && (ranks === undefined || ranks.includes(table.rank))) {
    const row = drawRow(dice, `${step}.${tableId}`, table.rows);
    const classId = table.classes?.[row.id];
    if (classId !== undefined) {
      choices.push({ rank: 'class', id: classId });
    }
    choices.push({ rank: table.rank, id: row.id });
    tableId = row.id;
    table = tables[tableId];
  }
  return choices;
}

/** Enumerates complete paths through the same classification tables used for rolls. */
export function exoplanetTaxonomyPaths(
  start: string = exoplanetClassificationTable,
): string[][] {
  const table = tables[start];
  if (!table) {
    return [[]];
  }
  return table.rows.flatMap(({ id }) => {
    const worldClass = table.classes?.[id];
    const prefix = worldClass === undefined ? [id] : [worldClass, id];
    return exoplanetTaxonomyPaths(id).map((child) => [...prefix, ...child]);
  });
}
