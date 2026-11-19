// The plain parts of the page operations, free of dependencies so the tool
// screens can preview a split or check margins before pdf-lib is loaded.

export type SplitMode =
  /** Groups as parsed from "1-3, 4-10": each becomes one file. */
  | { kind: "ranges"; groups: number[][] }
  | { kind: "every"; size: number }
  | { kind: "single" };

export function splitGroups(mode: SplitMode, pageCount: number): number[][] {
  const all = Array.from({ length: pageCount }, (_, i) => i);
  switch (mode.kind) {
    case "ranges":
      return mode.groups.filter((g) => g.length > 0);
    case "single":
      return all.map((i) => [i]);
    case "every": {
      const size = Math.max(1, Math.floor(mode.size));
      const groups: number[][] = [];
      for (let i = 0; i < pageCount; i += size) groups.push(all.slice(i, i + size));
      return groups;
    }
  }
}

export interface Margins {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** The smallest visible area a crop may leave, in points (about 1 cm). */
export const MIN_CROP = 28;
