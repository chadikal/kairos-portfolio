type PositionedReveal = {
  bounds: { top: number; left: number; right: number };
};

// Cluster rows before sorting columns: a pairwise top tolerance alone can make
// a comparator inconsistent when several rows have slightly different tops.
export function revealRows<T extends PositionedReveal>(
  items: readonly T[],
  direction: 'ltr' | 'rtl',
): T[][] {
  const rows: T[][] = [];
  for (const item of [...items].sort((a, b) => a.bounds.top - b.bounds.top)) {
    const row = rows.at(-1);
    if (row && item.bounds.top - row[0].bounds.top <= 8) row.push(item);
    else rows.push([item]);
  }
  return rows.map((row) =>
    row.sort((a, b) =>
      direction === 'rtl'
        ? b.bounds.right - a.bounds.right
        : a.bounds.left - b.bounds.left,
    ),
  );
}

export function orderReveals<T extends PositionedReveal>(
  items: readonly T[],
  direction: 'ltr' | 'rtl',
): T[] {
  return revealRows(items, direction).flat();
}
