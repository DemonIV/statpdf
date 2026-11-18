// Drawing primitives shared by the generated images (Open Graph cards and
// the Apple touch icon). Satori cannot read CSS variables, so the light
// theme tokens from globals.css are repeated here as literals.

export const palette = {
  paper: "#f6f8fb",
  surface: "#ffffff",
  ink: "#16233b",
  ink2: "#3f4d66",
  ink3: "#5f6c85",
  line: "#d6dde8",
  cobalt: "#2747c7",
  cobaltWash: "#e9eefc",
  pdf: "#cf3a32",
  mark: "#ffe55c",
} as const;

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** The logo mark of src/components/layout/Logo.tsx with literal colours. */
export const logoMarkUri = svgDataUri(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">` +
    `<path d="M7 2.5h12.5L26 9v20.5H7z" fill="${palette.surface}" stroke="${palette.ink}" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<path d="M19.5 2.5V9H26" fill="none" stroke="${palette.ink}" stroke-width="1.6" stroke-linejoin="round"/>` +
    `<path d="M10 24.5c3 0 3.6-10 6.5-10s3.5 10 6.5 10z" fill="${palette.mark}"/>` +
    `<path d="M10 24.5c3 0 3.6-10 6.5-10s3.5 10 6.5 10" fill="none" stroke="${palette.cobalt}" stroke-width="1.8" stroke-linecap="round"/>` +
    `</svg>`,
);

/**
 * A standard normal density with the upper 5% tail highlighted, the same
 * picture as the hero on the home page.
 */
export function densityCurveUri(width: number, height: number, stroke: string): string {
  const steps = 96;
  const zMin = -3.4;
  const zMax = 3.4;
  const zTail = 1.645;
  const top = 10;
  const base = height - 6;
  const x = (z: number) => ((z - zMin) / (zMax - zMin)) * width;
  const y = (z: number) => base - Math.exp((-z * z) / 2) * (base - top);
  const pt = (z: number) => `${x(z).toFixed(1)},${y(z).toFixed(1)}`;

  const curve: string[] = [];
  const tail: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const z = zMin + ((zMax - zMin) * i) / steps;
    curve.push(pt(z));
    if (z >= zTail) tail.push(pt(z));
  }
  const area = `M${x(zMin).toFixed(1)},${base} L${curve.join(" L")} L${x(zMax).toFixed(1)},${base} Z`;
  const tailArea = `M${x(zTail).toFixed(1)},${base} L${pt(zTail)} L${tail.join(" L")} L${x(zMax).toFixed(1)},${base} Z`;

  return svgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">` +
      `<path d="${area}" fill="${palette.cobaltWash}"/>` +
      `<path d="${tailArea}" fill="${palette.mark}"/>` +
      `<path d="M${curve.join(" L")}" fill="none" stroke="${stroke}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>` +
      `<path d="M0,${base} H${width}" stroke="${palette.ink3}" stroke-width="2"/>` +
      `</svg>`,
  );
}
