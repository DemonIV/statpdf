// Small dense linear algebra for regression, ANOVA and sphericity tests.
// Matrices are arrays of rows. Sizes here are tiny (a handful of columns),
// so clarity wins over speed.

export type Matrix = number[][];

export function transpose(a: Matrix): Matrix {
  return a[0].map((_, j) => a.map((row) => row[j]));
}

export function multiply(a: Matrix, b: Matrix): Matrix {
  const out: Matrix = Array.from({ length: a.length }, () => new Array<number>(b[0].length).fill(0));
  for (let i = 0; i < a.length; i += 1) {
    for (let k = 0; k < b.length; k += 1) {
      const aik = a[i][k];
      if (aik === 0) continue;
      for (let j = 0; j < b[0].length; j += 1) out[i][j] += aik * b[k][j];
    }
  }
  return out;
}

export function multiplyVector(a: Matrix, v: readonly number[]): number[] {
  return a.map((row) => row.reduce((acc, value, j) => acc + value * v[j], 0));
}

/**
 * Inverse by Gauss-Jordan elimination with partial pivoting.
 * Returns null when the matrix is singular or too ill-conditioned to trust.
 */
export function invert(a: Matrix): Matrix | null {
  const n = a.length;
  const m: Matrix = a.map((row, i) => [
    ...row,
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);
  let scale = 0;
  for (const row of a) for (const v of row) scale = Math.max(scale, Math.abs(v));
  if (scale === 0) return null;

  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let r = col + 1; r < n; r += 1) {
      if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
    }
    if (Math.abs(m[pivot][col]) < scale * 1e-12) return null;
    if (pivot !== col) [m[col], m[pivot]] = [m[pivot], m[col]];
    const p = m[col][col];
    for (let j = 0; j < 2 * n; j += 1) m[col][j] /= p;
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const f = m[r][col];
      if (f === 0) continue;
      for (let j = 0; j < 2 * n; j += 1) m[r][j] -= f * m[col][j];
    }
  }
  return m.map((row) => row.slice(n));
}

export function determinant(a: Matrix): number {
  const n = a.length;
  const m = a.map((row) => [...row]);
  let det = 1;
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let r = col + 1; r < n; r += 1) {
      if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
    }
    if (m[pivot][col] === 0) return 0;
    if (pivot !== col) {
      [m[col], m[pivot]] = [m[pivot], m[col]];
      det = -det;
    }
    det *= m[col][col];
    for (let r = col + 1; r < n; r += 1) {
      const f = m[r][col] / m[col][col];
      for (let j = col; j < n; j += 1) m[r][j] -= f * m[col][j];
    }
  }
  return det;
}

export interface LeastSquares {
  coefficients: number[];
  /** Residual sum of squares. */
  sse: number;
  /** (XᵀX)⁻¹, needed for standard errors. */
  xtxInverse: Matrix;
}

/** Ordinary least squares via the normal equations. Null when X is rank deficient. */
export function leastSquares(x: Matrix, y: readonly number[]): LeastSquares | null {
  const xt = transpose(x);
  const xtxInverse = invert(multiply(xt, x));
  if (!xtxInverse) return null;
  const coefficients = multiplyVector(xtxInverse, multiplyVector(xt, y));
  let sse = 0;
  for (let i = 0; i < x.length; i += 1) {
    let fit = 0;
    for (let j = 0; j < coefficients.length; j += 1) fit += x[i][j] * coefficients[j];
    sse += (y[i] - fit) ** 2;
  }
  return { coefficients, sse, xtxInverse };
}
