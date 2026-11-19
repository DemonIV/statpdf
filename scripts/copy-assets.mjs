// Copies runtime assets of pdf.js and tesseract.js from node_modules into
// public/vendor so they are served as plain static files. The bundler never
// touches them, which keeps worker loading independent of the build tool.
// Runs on postinstall, predev and prebuild; safe to run repeatedly.
import { cp, mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const nm = join(root, 'node_modules');
const out = join(root, 'public', 'vendor');

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function copyDir(from, to, filter = () => true) {
  await mkdir(to, { recursive: true });
  for (const name of await readdir(from)) {
    if (!filter(name)) continue;
    await cp(join(from, name), join(to, name), { recursive: true });
  }
}

async function main() {
  const pdfjs = join(nm, 'pdfjs-dist');
  const tesseract = join(nm, 'tesseract.js');
  const tesseractCore = join(nm, 'tesseract.js-core');

  if (!(await exists(pdfjs))) {
    console.warn('[copy-assets] pdfjs-dist is not installed yet, skipping.');
    return;
  }

  await rm(out, { recursive: true, force: true });

  // pdf.js: worker + data files it fetches on demand
  const pdfOut = join(out, 'pdfjs');
  await mkdir(pdfOut, { recursive: true });
  await cp(
    join(pdfjs, 'legacy', 'build', 'pdf.worker.min.mjs'),
    join(pdfOut, 'pdf.worker.min.mjs'),
  );
  await copyDir(join(pdfjs, 'cmaps'), join(pdfOut, 'cmaps'));
  await copyDir(join(pdfjs, 'standard_fonts'), join(pdfOut, 'standard_fonts'));
  await copyDir(join(pdfjs, 'iccs'), join(pdfOut, 'iccs'));
  // quickjs is the form-scripting sandbox; we never execute PDF scripts
  await copyDir(join(pdfjs, 'wasm'), join(pdfOut, 'wasm'), (n) => !n.startsWith('quickjs'));
  // The files are served to everyone, so their licences travel with them.
  await cp(join(pdfjs, 'LICENSE'), join(pdfOut, 'LICENSE'));

  // tesseract.js: worker script + LSTM cores (the browser picks one of three)
  if (await exists(tesseract)) {
    const tOut = join(out, 'tesseract');
    await mkdir(join(tOut, 'core'), { recursive: true });
    await cp(join(tesseract, 'dist', 'worker.min.js'), join(tOut, 'worker.min.js'));
    for (const name of [
      'tesseract-core-lstm.wasm.js',
      'tesseract-core-simd-lstm.wasm.js',
      'tesseract-core-relaxedsimd-lstm.wasm.js',
    ]) {
      await cp(join(tesseractCore, name), join(tOut, 'core', name));
    }
    await cp(join(tesseract, 'LICENSE.md'), join(tOut, 'LICENSE.md'));
    await cp(join(tesseractCore, 'LICENSE'), join(tOut, 'core', 'LICENSE'));
  }

  // OCR language data, served from our own origin so that recognising a
  // document contacts no third party. LSTM-only ("best_int") models match
  // the engine mode the tool uses.
  const tessdata = join(out, 'tessdata');
  for (const lang of ['tur', 'eng']) {
    const file = join(nm, '@tesseract.js-data', lang, '4.0.0_best_int', `${lang}.traineddata.gz`);
    if (!(await exists(file))) continue;
    await mkdir(tessdata, { recursive: true });
    await cp(file, join(tessdata, `${lang}.traineddata.gz`));
  }
  if (await exists(tessdata)) {
    await writeFile(
      join(tessdata, 'NOTICE.txt'),
      'Trained models from the Tesseract OCR project (https://github.com/tesseract-ocr/tessdata_best),\n' +
        'licensed under the Apache License, Version 2.0. Packaged by tesseract.js-data (MIT).\n',
    );
  }

  console.log('[copy-assets] public/vendor is ready.');
}

main().catch((err) => {
  console.error('[copy-assets] failed:', err);
  process.exit(1);
});
