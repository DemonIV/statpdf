// Units and paper sizes, free of dependencies so the tool screens can use
// them without loading the PDF libraries.

export const MM = 72 / 25.4;
export const mmToPt = (mm: number) => mm * MM;
export const ptToMm = (pt: number) => pt / MM;

export const PAPER = {
  a4: { width: 595.28, height: 841.89 },
  letter: { width: 612, height: 792 },
} as const;
