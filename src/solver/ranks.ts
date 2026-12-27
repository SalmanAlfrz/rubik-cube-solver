/** Position of a permutation among all orderings of the same items. */
export function rankPermutation(list: ArrayLike<number>): number {
  let rank = 0;
  for (let i = 0; i < list.length; i++) {
    let smaller = 0;
    for (let j = i + 1; j < list.length; j++) if (list[j] < list[i]) smaller++;
    rank = rank * (list.length - i) + smaller;
  }
  return rank;
}

export function unrankPermutation(rank: number, size: number): number[] {
  const digits: number[] = [];
  for (let base = 1; base <= size; base++) {
    digits.push(rank % base);
    rank = Math.floor(rank / base);
  }
  const left = Array.from({ length: size }, (_, i) => i);
  return digits.reverse().map((digit) => left.splice(digit, 1)[0]);
}

/** Digits of all items but the last, which the others decide. */
export function rankTurns(turns: ArrayLike<number>, mod: number): number {
  let rank = 0;
  for (let i = 0; i < turns.length - 1; i++) rank = rank * mod + turns[i];
  return rank;
}

export function unrankTurns(rank: number, size: number, mod: number) {
  const turns = new Array<number>(size).fill(0);
  let sum = 0;
  for (let i = size - 2; i >= 0; i--) {
    turns[i] = rank % mod;
    sum += turns[i];
    rank = Math.floor(rank / mod);
  }
  turns[size - 1] = (mod - (sum % mod)) % mod;
  return turns;
}

/**
 * Fewest moves from `goals` to every state, by breadth-first search. The moves
 * must include their own inverses. `reachable` is how many states can come up,
 * for tables with gaps; states nobody reaches stay -1.
 */
export function distances(
  size: number,
  goals: number[],
  moves: number,
  step: (state: number, move: number) => number,
  reachable = size,
): Int8Array {
  const distance = new Int8Array(size).fill(-1);
  let frontier = new Int32Array(reachable);
  let next = new Int32Array(reachable);
  let count = 0;
  for (const goal of goals) {
    distance[goal] = 0;
    frontier[count++] = goal;
  }
  for (let depth = 1; count; depth++) {
    let found = 0;
    for (let i = 0; i < count; i++)
      for (let move = 0; move < moves; move++) {
        const to = step(frontier[i], move);
        if (distance[to] >= 0) continue;
        distance[to] = depth;
        next[found++] = to;
      }
    [frontier, next] = [next, frontier];
    count = found;
  }
  return distance;
}

/**
 * Fewest moves from 0, 0 to every pair of two coordinates, whose move tables
 * have `width` columns. The pair a, b is entry a × (number of b's) + b.
 */
export function pairDistances(
  a: Uint16Array,
  b: Uint16Array,
  width: number,
  moves: ArrayLike<number>,
): Int8Array {
  const sizeB = b.length / width;
  const size = (a.length / width) * sizeB;
  const distance = new Int8Array(size).fill(-1);
  let frontier = new Int32Array(size);
  let next = new Int32Array(size);
  let count = 1;
  distance[0] = 0;
  for (let depth = 1; count; depth++) {
    let found = 0;
    for (let i = 0; i < count; i++) {
      const inB = (frontier[i] % sizeB) * width;
      const inA = ((frontier[i] / sizeB) | 0) * width;
      for (let k = 0; k < moves.length; k++) {
        const to = a[inA + moves[k]] * sizeB + b[inB + moves[k]];
        if (distance[to] >= 0) continue;
        distance[to] = depth;
        next[found++] = to;
      }
    }
    [frontier, next] = [next, frontier];
    count = found;
  }
  return distance;
}
