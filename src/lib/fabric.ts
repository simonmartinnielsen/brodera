// Fabric counts and finished sizes.
export const FABRICS = ['aida11', 'aida14', 'aida16', 'aida18'] as const;
export type Fabric = (typeof FABRICS)[number];

/** Stitches per inch. */
export const FABRIC_COUNT: Record<Fabric, number> = { aida11: 11, aida14: 14, aida16: 16, aida18: 18 };

/** Finished size in centimetres. */
export function finishedSizeCm(stitches: number, fabric: Fabric): number {
  return (stitches / FABRIC_COUNT[fabric]) * 2.54;
}

/** Usual number of floss strands for full cross stitch on each fabric. */
export const STRANDS: Record<Fabric, number> = { aida11: 3, aida14: 2, aida16: 2, aida18: 2 };

/** A DMC skein is 8 m of six-strand floss. */
const SKEIN_STRAND_CM = 800 * 6;
/** Two diagonals on the front plus two short travels on the back, per cell side. */
const THREAD_PER_CELL = 2 * Math.SQRT2 + 2;
/** Allowance for tails, starting and travelling between areas. */
const WASTE = 1.5;

/** Estimated skeins for `stitches` full cross stitches, rounded up. */
export function skeinsNeeded(stitches: number, fabric: Fabric): number {
  if (stitches <= 0) return 0;
  const cellCm = 2.54 / FABRIC_COUNT[fabric];
  const perStitch = THREAD_PER_CELL * cellCm * WASTE * STRANDS[fabric];
  return Math.max(1, Math.ceil((stitches * perStitch) / SKEIN_STRAND_CM));
}
