// Prints src/lib/pdf/__fixtures__/chromium-text.pdf, the browser-made PDF the
// text editing tests read: Skia writes subset TrueType fonts as Type0 with
// Identity-H, the layout Word and Chrome exports use. Needs Playwright's
// Chromium (npx playwright install chromium); run with `node scripts/text_fixture.mjs`.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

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
await page.pdf({ path: "src/lib/pdf/__fixtures__/chromium-text.pdf", format: "A4", printBackground: true });
await browser.close();
