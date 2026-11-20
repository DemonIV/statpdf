// Makes the PDFs the text editing tests read, from three producers, so the
// tests see the font layouts real documents have:
//
// - chromium-text.pdf: Chromium (Skia) writes subset TrueType fonts as Type0
//   with Identity-H, as Chrome and Word exports do.
// - cairo-text.pdf: the same page through cairo (pdftocairo), which embeds
//   each font twice, once per encoding, and switches copies letter by
//   letter, as Word does for Turkish text.
// - libreoffice-text.pdf: a LibreOffice export, with simple TrueType subsets.
//
// Needs Playwright's Chromium, poppler's pdftocairo and LibreOffice (soffice);
// run with `node scripts/text_fixture.mjs`.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

const OUT = "src/lib/pdf/__fixtures__";

// Playwright is not a dependency of the site; load whichever copy is installed.
const { chromium } = createRequire(import.meta.url)("playwright");

const font = (file) => `data:font/ttf;base64,${readFileSync(join("public/fonts", file)).toString("base64")}`;
const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><style>
@font-face{font-family:FixSans;src:url(${font("Arimo-Regular.ttf")})}
@font-face{font-family:FixSans;font-weight:700;src:url(${font("Arimo-Bold.ttf")})}
@font-face{font-family:FixSerif;src:url(${font("Tinos-Regular.ttf")})}
body{margin:60px;font:14px FixSans;color:#111}
p{margin:0 0 14px}
.just{width:330px;text-align:justify;font:13px FixSerif}
.row{display:flex;gap:120px}
</style></head><body>
<p>Fatura no: 2024-117 / Tarih: 19.11.2026</p>
<p><b>Toplam tutar: 1.250,00 TL</b></p>
<p style="font-family:FixSerif">Sayın Ayşe Yılmaz, başvurunuz alınmıştır.</p>
<p style="color:#1f3a93">Mavi renkli bir satır</p>
<div class="row"><span>Ad: Ali</span><span>Soyad: Veli</span></div>
<p class="just">Bu paragraf iki yana yaslanmıştır; satırlar arasındaki boşluklar genişler ve her satır kendi içinde ayrı bir parça olarak okunur. Düzenleme yalnızca değişen kısmı yeniden çizer.</p>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.pdf({ path: join(OUT, "chromium-text.pdf"), format: "A4", printBackground: true });
await browser.close();

execFileSync("pdftocairo", ["-pdf", join(OUT, "chromium-text.pdf"), join(OUT, "cairo-text.pdf")]);

// LibreOffice lays out its own document with the fonts it finds (Carlito,
// Caladea and DejaVu Sans Mono stand in for Calibri, Cambria and Consolas).
const office = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><style>
body{font-family:'Carlito';font-size:11pt}
h1{font-family:'Caladea';font-size:18pt}
.mono{font-family:'DejaVu Sans Mono'}
.just{text-align:justify}
</style></head><body>
<h1>Kira Sözleşmesi</h1>
<p>Kiracı: <b>Mehmet Öztürk</b> — T.C. Kimlik No: 12345678901</p>
<p>Aylık kira bedeli <i>15.750,00 TL</i> olup her ayın 5'inde ödenir.</p>
<p class="just">Kiracı, kiralananı özenle kullanmak ve komşulara saygı göstermek zorundadır. Kira süresi bir yıl olup taraflardan biri feshetmediği takdirde aynı şartlarla uzar. Ödemeler banka hesabına yapılır.</p>
<p class="mono">IBAN: TR12 0006 4000 0011 2345 6789 01</p>
<p>İstanbul, 20 Kasım 2026</p>
</body></html>`;
const dir = mkdtempSync(join(tmpdir(), "office-"));
writeFileSync(join(dir, "libreoffice-text.html"), office);
execFileSync("soffice", ["--headless", "--convert-to", "pdf", "--outdir", dir, join(dir, "libreoffice-text.html")], { stdio: "ignore" });
writeFileSync(join(OUT, "libreoffice-text.pdf"), readFileSync(join(dir, "libreoffice-text.pdf")));
rmSync(dir, { recursive: true, force: true });
