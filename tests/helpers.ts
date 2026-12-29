import type { Rng } from '../src/logic/dice';

/** An RNG that produces the given faces, in order, for dice with `sides` sides. */
export function rolls(sides: number, ...faces: number[]): Rng {
  return () => {
    const face = faces.shift();
    if (face === undefined) throw new Error('Rolled more dice than the test expected');
    return (face - 1) / sides;
  };
}
