// The editing operations that need only pdf-lib, gathered for one lazy load.
// Tool screens import them through lazy.ts, so the page is usable before
// these libraries arrive.

export { arrangePages, cropPdf, mergePdfs, splitPdf } from "./pages";
export { clearMetadata, readMetadata, writeMetadata } from "./meta";
export { imagesToPdf, rasterPdf } from "./images";
export { optimizePdf } from "./optimize";
export { describeSecurity, protectPdf, unlockPdf } from "./security";
