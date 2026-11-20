// The editing operations that also embed fonts (pdf-lib and fontkit),
// gathered for one lazy load.

export { applyEdits } from "./edit";
export { fetchFont } from "./fonts";
export { addTextLayer } from "./ocr-layer";
export { addPageNumbers, addWatermark } from "./stamp";
export { openTextSession } from "./text-edit";
