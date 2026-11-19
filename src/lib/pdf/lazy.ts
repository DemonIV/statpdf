// Loads the editing code on demand. A tool screen calls `preload…` when a
// file is chosen, so the libraries arrive while the user sets options, and
// `load…` right before processing.

type Ops = typeof import("./ops");
type TextOps = typeof import("./ops-text");

let ops: Promise<Ops> | null = null;
let textOps: Promise<TextOps> | null = null;

export function loadOps(): Promise<Ops> {
  if (!ops) {
    ops = import("./ops");
    ops.catch(() => {
      ops = null;
    });
  }
  return ops;
}

export function loadTextOps(): Promise<TextOps> {
  if (!textOps) {
    textOps = import("./ops-text");
    textOps.catch(() => {
      textOps = null;
    });
  }
  return textOps;
}

export const preloadOps = () => void loadOps().catch(() => {});
export const preloadTextOps = () => void loadTextOps().catch(() => {});
