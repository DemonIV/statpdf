import { publicEnv } from "@/lib/env";

// Browser-only text recognition with tesseract.js. The worker script, the
// WebAssembly cores and the language data (a few MB per language) are all
// served from public/vendor, downloaded only when the tool is used and then
// cached by the browser. The document itself never leaves the device.

export type OcrLanguage = "tur" | "eng" | "tur+eng";

export interface OcrWordPx {
  text: string;
  confidence: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface OcrResult {
  text: string;
  words: OcrWordPx[];
}

export interface OcrEngine {
  recognize(image: HTMLCanvasElement, onProgress?: (fraction: number) => void): Promise<OcrResult>;
  terminate(): Promise<void>;
}

const absolute = (path: string) => new URL(path, window.location.href).href;

/** Starts a recognition worker; `onLoad` reports the share of language data loaded. */
export async function createOcr(language: OcrLanguage, onLoad?: (fraction: number) => void): Promise<OcrEngine> {
  const { createWorker, OEM } = await import("tesseract.js");
  let report: ((fraction: number) => void) | undefined;
  const worker = await createWorker(language.split("+"), OEM.LSTM_ONLY, {
    workerPath: absolute("/vendor/tesseract/worker.min.js"),
    corePath: absolute("/vendor/tesseract/core"),
    langPath: absolute(publicEnv.tessdataUrl || "/vendor/tessdata"),
    workerBlobURL: false,
    logger: (message: { status: string; progress: number }) => {
      if (message.status === "recognizing text") report?.(message.progress);
      else if (message.status.startsWith("loading")) onLoad?.(message.progress);
    },
  });
  return {
    async recognize(image, onProgress) {
      report = onProgress;
      const { data } = await worker.recognize(image, {}, { text: true, blocks: true });
      report = undefined;
      const words: OcrWordPx[] = [];
      for (const block of data.blocks ?? []) {
        for (const paragraph of block.paragraphs) {
          for (const line of paragraph.lines) {
            for (const word of line.words) {
              if (word.text.trim()) words.push({ text: word.text, confidence: word.confidence, ...word.bbox });
            }
          }
        }
      }
      return { text: data.text, words };
    },
    terminate: () => worker.terminate().then(() => undefined),
  };
}
