export const pricesEqual = (left: number, right: number): boolean =>
  Math.round(left * 100) === Math.round(right * 100);
