export function simpson(f: (x: number) => number, a: number, b: number, n = 2000): number {
  if (n % 2) n++;
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let k = 1; k < n; k++) s += (k % 2 ? 4 : 2) * f(a + k * h);
  return (s * h) / 3;
}

/** sup |f − g| over [a, b], sampled: a lower estimate of the sup norm of the difference. */
export function supDist(f: (x: number) => number, g: (x: number) => number, a: number, b: number, samples = 20_001): number {
  let m = 0;
  for (let k = 0; k < samples; k++) {
    const x = a + ((b - a) * k) / (samples - 1);
    m = Math.max(m, Math.abs(f(x) - g(x)));
  }
  return m;
}
