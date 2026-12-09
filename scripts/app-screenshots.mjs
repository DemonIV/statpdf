// Makes the App Store screenshots from the app build, in Turkish and English:
// iPhone 6.9" (1320×2868) and iPad 13" (2064×2752), each as a plain
// screenshot and as a captioned version for the store listing.
//
//   npm run build:app
//   npm run preview:app                        (in another terminal)
//   node scripts/app-screenshots.mjs [base URL] [output folder]
//
// Needs Playwright with Chromium. The PDFs shown in the PDF tools are made
// here, from HTML, so no document of yours is involved. Output goes to
// app-store-screenshots/ (git ignores it).
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");

const base = process.argv[2] ?? "http://localhost:4321";
const outDir = process.argv[3] ?? "app-store-screenshots";
// SCREENSHOT_SCALE=0.34 makes small previews while adjusting the layout.
const preview = Number(process.env.SCREENSHOT_SCALE ?? 1);

const devices = {
  iphone: { viewport: { width: 440, height: 956 }, scale: 3, isMobile: true, hasTouch: true },
  ipad: { viewport: { width: 1032, height: 1376 }, scale: 2, isMobile: true, hasTouch: true },
};

const BRAND = { cobalt: "#2747c7", paper: "#f6f8fb", ink: "#16233b", wash: "#dfe6ff" };

// ── Copy ──────────────────────────────────────────────────────────────────

const copy = {
  tr: {
    paths: {
      home: "/",
      ttest: "/istatistik/bagimsiz-orneklem-t-testi",
      anova: "/istatistik/tek-yonlu-anova",
      selector: "/istatistik/hangi-istatistik-testi",
      editor: "/pdf/pdf-duzenle",
      merge: "/pdf/pdf-birlestir",
    },
    sample: "Örnek veri",
    selector: ["Grupları ya da ölçümleri karşılaştırmak", "Sürekli (puan, süre, ölçek toplamı)", "İki", "Bağımsız (her kişi tek grupta)", "Evet"],
    captions: {
      home: ["İstatistik ve PDF,", "tek uygulamada", "Tezin analizden teslime kadar"],
      ttest: ["APA 7 biçiminde", "hazır rapor", "Tablo ve rapor cümlesi tek dokunuşla kopyalanır"],
      anova: ["Yayına hazır", "grafikler", "SVG ve PNG olarak kaydedin"],
      selector: ["Hangi testi", "kullanmalıyım?", "Birkaç soruda doğru analiz"],
      editor: ["PDF'teki metni", "yerinde düzenleyin", "Türkçe karakterlerle, internetsiz"],
      merge: ["20 PDF aracı,", "dosyalar cihazda kalır", "Birleştir, böl, sıkıştır, imzala"],
    },
    docs: {
      paper: {
        title: "Üniversite Öğrencilerinde Sınav Kaygısı ve Akademik Başarı",
        author: "Ayşe Yılmaz · Eğitim Bilimleri Enstitüsü",
        sections: [
          ["Özet", "Bu çalışmada, nefes temelli bir kaygı yönetimi programının üniversite öğrencilerinin sınav kaygısı üzerindeki etkisi incelenmiştir. Araştırmaya 120 lisans öğrencisi katılmış, katılımcılar seçkisiz olarak deney ve kontrol gruplarına atanmıştır."],
          ["Bulgular", "Deney grubunun sınav kaygısı puanları kontrol grubundan anlamlı düzeyde düşüktür, t(118) = −4,19, p < ,001, d = 0,77. Etki büyüklüğü orta-yüksek düzeydedir."],
        ],
        table: { caption: "Tablo 1", title: "Gruplara Göre Sınav Kaygısı Puanları", head: ["Grup", "n", "Ort.", "SS"], rows: [["Deney", "60", "41,2", "8,4"], ["Kontrol", "60", "47,9", "9,1"]] },
        after: ["Tartışma", "Bulgular, kısa süreli nefes egzersizlerinin sınav öncesi kaygıyı azaltmada etkili olabileceğini göstermektedir. Program, ders saatlerine kolayca eklenebilir."],
      },
      merge: [
        ["Kapak", "cover", "YÜKSEK LİSANS TEZİ", "Üniversite Öğrencilerinde Sınav Kaygısı ve Akademik Başarı"],
        ["Yontem", "chapter", "BÖLÜM 3", "Yöntem"],
        ["Kaynakca", "refs", "", "Kaynakça"],
      ],
    },
  },
  en: {
    paths: {
      home: "/en",
      ttest: "/en/statistics/independent-samples-t-test",
      anova: "/en/statistics/one-way-anova",
      selector: "/en/statistics/which-statistical-test",
      editor: "/en/pdf/edit-pdf",
      merge: "/en/pdf/merge-pdf",
    },
    sample: "Sample data",
    selector: ["Compare groups or measurements", "Continuous (score, time, scale total)", "Two", "Independent (each person in one group)", "Yes"],
    captions: {
      home: ["Statistics and PDF", "in one app", "From analysis to submission"],
      ttest: ["APA 7 reports,", "ready to paste", "Copy the table and the sentence in one tap"],
      anova: ["Publication-ready", "charts", "Save as SVG or PNG"],
      selector: ["Which test", "should I use?", "The right analysis in a few questions"],
      editor: ["Edit the text", "in your PDFs", "Right in place, even offline"],
      merge: ["20 PDF tools,", "files stay on device", "Merge, split, compress, sign"],
    },
    docs: {
      paper: {
        title: "Test Anxiety and Academic Achievement in University Students",
        author: "Emily Carter · Graduate School of Education",
        sections: [
          ["Abstract", "This study examined the effect of a breathing-based anxiety management program on the test anxiety of university students. A total of 120 undergraduates took part and were randomly assigned to an experimental or a control group."],
          ["Results", "Test anxiety scores were significantly lower in the experimental group than in the control group, t(118) = −4.19, p < .001, d = 0.77. The effect size was medium to large."],
        ],
        table: { caption: "Table 1", title: "Test Anxiety Scores by Group", head: ["Group", "n", "M", "SD"], rows: [["Experimental", "60", "41.2", "8.4"], ["Control", "60", "47.9", "9.1"]] },
        after: ["Discussion", "The findings suggest that short breathing exercises can reduce anxiety before exams. The program fits easily into regular class hours."],
      },
      merge: [
        ["Title-page", "cover", "MASTER'S THESIS", "Test Anxiety and Academic Achievement in University Students"],
        ["Method", "chapter", "CHAPTER 3", "Method"],
        ["References", "refs", "", "References"],
      ],
    },
  },
};

// ── Sample PDFs ───────────────────────────────────────────────────────────

const docStyle = `
  @page { size: A4; margin: 22mm 24mm; }
  body { font-family: "Times New Roman", "FreeSerif", "DejaVu Serif", serif; font-size: 12pt; line-height: 1.5; color: #111; }
  h1 { font-size: 17pt; text-align: center; margin: 0 0 6pt; }
  .author { text-align: center; color: #444; margin: 0 0 18pt; }
  h2 { font-size: 13pt; margin: 16pt 0 4pt; }
  p { margin: 0 0 8pt; text-align: justify; }
  table { border-collapse: collapse; margin: 4pt 0 12pt; width: 70%; }
  th, td { padding: 3pt 8pt; text-align: left; }
  thead tr { border-top: 1.2pt solid #000; border-bottom: 0.8pt solid #000; }
  tbody tr:last-child { border-bottom: 1.2pt solid #000; }
  .cover { text-align: center; padding-top: 70mm; }
  .cover .kicker { letter-spacing: 2pt; color: #555; font-size: 11pt; }
  .cover .big { font-size: 24pt; font-weight: bold; margin-top: 14pt; }
`;

function paperHtml(doc) {
  const t = doc.table;
  return `<h1>${doc.title}</h1><p class="author">${doc.author}</p>
    ${doc.sections.map(([h, p]) => `<h2>${h}</h2><p>${p}</p>`).join("")}
    <p><b>${t.caption}</b><br><i>${t.title}</i></p>
    <table><thead><tr>${t.head.map((c) => `<th>${c}</th>`).join("")}</tr></thead>
    <tbody>${t.rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>
    <h2>${doc.after[0]}</h2><p>${doc.after[1]}</p><p>${doc.after[1]}</p>`;
}

// Real, correctly cited works, so the page reads like a thesis.
const REFERENCES = [
  "American Psychological Association. (2020). <i>Publication manual of the American Psychological Association</i> (7th ed.).",
  "Cohen, J. (1988). <i>Statistical power analysis for the behavioral sciences</i> (2nd ed.). Lawrence Erlbaum Associates.",
  "Field, A. (2018). <i>Discovering statistics using IBM SPSS Statistics</i> (5th ed.). SAGE.",
  "Spielberger, C. D. (1980). <i>Test Anxiety Inventory: Preliminary professional manual</i>. Consulting Psychologists Press.",
];

function mergeHtml([, kind, kicker, title], paper) {
  if (kind === "cover") {
    return `<div class="cover"><div class="kicker">${kicker}</div><div class="big">${title}</div>
      <p style="text-align:center;margin-top:40mm">${paper.author}<br>2026</p></div>`;
  }
  if (kind === "refs") {
    return `<h1>${title}</h1>${REFERENCES.map((r) => `<p style="padding-left:12mm;text-indent:-12mm;text-align:left">${r}</p>`).join("")}`;
  }
  const text = paper.sections.map(([, p]) => `<p>${p}</p>`).join("");
  return `<p class="author">${kicker}</p><h1>${title}</h1>${text}${text}${text}`;
}

async function makePdfs(browser, dir) {
  const page = await browser.newPage();
  const files = {};
  for (const [locale, c] of Object.entries(copy)) {
    const print = async (name, body) => {
      await page.setContent(`<!doctype html><meta charset="utf-8"><style>${docStyle}</style>${body}`);
      mkdirSync(join(dir, locale), { recursive: true });
      const path = join(dir, locale, `${name}.pdf`);
      writeFileSync(path, await page.pdf({ format: "A4", preferCSSPageSize: true }));
      return path;
    };
    files[locale] = {
      paper: await print("paper", paperHtml(c.docs.paper)),
      merge: [],
    };
    for (const entry of c.docs.merge) files[locale].merge.push(await print(entry[0], mergeHtml(entry, c.docs.paper)));
  }
  await page.close();
  return files;
}

// ── Screens ───────────────────────────────────────────────────────────────

async function hydrated(page) {
  await page.waitForFunction(() =>
    [...document.querySelectorAll("header button, main button, main input")].some((el) =>
      Object.keys(el).some((key) => key.startsWith("__react")),
    ),
  );
}

/**
 * Scrolls so that the element's top sits `gap` CSS pixels below the top of
 * the screen, and blanks what comes before it, so no half-cut card shows
 * above it. Layout is kept (visibility, not display), so nothing moves.
 */
async function focus(page, locator, gap = 28) {
  await locator.first().evaluate((el, g) => {
    for (let node = el; node && node.tagName !== "BODY"; node = node.parentElement) {
      for (let prev = node.previousElementSibling; prev; prev = prev.previousElementSibling) {
        prev.style.visibility = "hidden";
      }
    }
    // "instant": the site scrolls smoothly, and a screenshot would catch it midway.
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - g, behavior: "instant" });
  }, gap);
}

const screens = {
  async home() {},
  async ttest(page, c) {
    await page.getByRole("button", { name: c.sample, exact: true }).click();
    await page.locator("[data-tool-results] table").first().waitFor();
    await focus(page, page.locator("[data-tool-results]"));
  },
  async anova(page, c) {
    await page.getByRole("button", { name: c.sample, exact: true }).click();
    const chart = page.locator("[data-tool-results] figure:has(svg[role=img])");
    await chart.locator("svg[role=img] *").first().waitFor();
    await focus(page, chart);
  },
  async selector(page, c) {
    for (const answer of c.selector) await page.getByText(answer, { exact: true }).first().click();
    await page.locator("[data-tool-results]").first().waitFor();
    await focus(page, page.locator("main fieldset"));
  },
  async editor(page, c, pdfs) {
    await page.locator('input[type="file"]').first().setInputFiles(pdfs.paper);
    await page.locator("main img.select-none").first().waitFor({ timeout: 30000 });
    await page.waitForTimeout(2500);
    // The editor's tool row, with the page under it.
    await focus(page, page.locator("main .sticky:has(button[aria-pressed])"));
  },
  async merge(page, c, pdfs) {
    await page.locator('input[type="file"]').first().setInputFiles(pdfs.merge);
    await page.locator("main canvas, main img").nth(2).waitFor({ timeout: 30000 });
    await page.waitForTimeout(1500);
    await focus(page, page.locator("main h1"));
  },
};

// ── Captions ──────────────────────────────────────────────────────────────

/** The app's @font-face rules (STIX Two, IBM Plex Sans) and the family names it uses. */
async function appFonts(browser) {
  const page = await browser.newPage();
  await page.goto(base + "/");
  await hydrated(page);
  const fonts = await page.evaluate(() => {
    const faces = [];
    for (const sheet of document.styleSheets) {
      let rules;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      for (const rule of rules) {
        if (!(rule instanceof CSSFontFaceRule)) continue;
        faces.push(rule.cssText.replace(/url\("?([^")]+)"?\)/g, (_, url) => `url("${new URL(url, sheet.href ?? location.href).href}")`));
      }
    }
    return {
      faces: faces.join("\n"),
      serif: getComputedStyle(document.querySelector("h1")).fontFamily,
      sans: getComputedStyle(document.body).fontFamily,
    };
  });
  await page.close();
  return fonts;
}

/**
 * The store version of a screenshot: a headline over the app's cobalt, the
 * screen under it. Drawn on a blank page of the preview's origin (routed
 * here, not served), so the app's fonts load and no app code runs.
 */
async function caption(browser, fonts, raw, out, [line1, line2, sub], { width, height }) {
  const shotWidth = Math.round(width * 0.8);
  const html = `<!doctype html><meta charset="utf-8"><style>
    ${fonts.faces}
    html, body { margin: 0; background: ${BRAND.cobalt}; }
    .frame { position: relative; width: ${width}px; height: ${height}px; overflow: hidden; }
    h1 { position: absolute; top: ${height * 0.055}px; left: 0; right: 0; margin: 0; text-align: center; color: #fff;
         font: 700 ${width * 0.075}px/1.12 ${fonts.serif}; }
    p { position: absolute; top: ${height * 0.055 + width * 0.185}px; left: 0; right: 0; margin: 0; text-align: center;
        color: ${BRAND.wash}; font: 400 ${width * 0.034}px/1.3 ${fonts.sans}; }
    img { position: absolute; left: ${(width - shotWidth) / 2}px; top: ${height * 0.2}px; width: ${shotWidth}px;
          border-radius: ${width * 0.055}px; box-shadow: 0 ${width * 0.02}px ${width * 0.06}px rgba(8, 16, 48, .45);
          outline: ${Math.max(2, width * 0.004)}px solid rgba(255, 255, 255, .35); }
  </style><div class="frame"><h1>${line1}<br>${line2}</h1><p>${sub}</p><img src="${base}/__shot.png" alt=""></div>`;

  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.route(`${base}/__caption`, (route) => route.fulfill({ contentType: "text/html", body: html }));
  await page.route(`${base}/__shot.png`, (route) => route.fulfill({ contentType: "image/png", body: readFileSync(raw) }));
  await page.goto(`${base}/__caption`);
  // Load the faces the text needs (Turkish letters live in a separate
  // subset), then make sure they did load. The first family of each stack is
  // the app's own font; its "Fallback" faces name local fonts that may not
  // exist, and do not matter here.
  const loaded = await page.evaluate(
    async ([serif, sans]) => {
      await Promise.all([...document.images].map((img) => img.decode()));
      const want = [
        [`700 40px ${serif}`, document.querySelector("h1").textContent],
        [`400 20px ${sans}`, document.querySelector("p").textContent],
      ];
      await Promise.all(want.map(([font, text]) => document.fonts.load(font, text)));
      return want.every(([font, text]) => document.fonts.check(font, text));
    },
    [fonts.serif.split(",")[0], fonts.sans.split(",")[0]],
  );
  if (!loaded) throw new Error(`The app's fonts did not load for the caption of ${out}.`);
  await page.screenshot({ path: out });
  await context.close();
}

// ── Main ──────────────────────────────────────────────────────────────────

const browser = await chromium.launch();
const tmp = mkdtempSync(join(tmpdir(), "statpdf-shots-"));
try {
  const pdfs = await makePdfs(browser, tmp);
  const fonts = await appFonts(browser);
  const order = Object.keys(screens);
  for (const [deviceName, device] of Object.entries(devices)) {
    const scale = device.scale * preview;
    for (const locale of Object.keys(copy)) {
      const c = copy[locale];
      const dir = join(outDir, locale, deviceName);
      mkdirSync(join(dir, "raw"), { recursive: true });
      for (const [index, name] of order.entries()) {
        // A fresh context per screen: no free use spent, no state carried over.
        const context = await browser.newContext({
          viewport: device.viewport,
          deviceScaleFactor: scale,
          isMobile: device.isMobile,
          hasTouch: device.hasTouch,
          locale: locale === "tr" ? "tr-TR" : "en-US",
          colorScheme: "light",
        });
        const page = await context.newPage();
        await page.goto(base + c.paths[name]);
        await hydrated(page);
        await screens[name](page, c, pdfs[locale]);
        await page.waitForTimeout(400);
        const file = `${String(index + 1).padStart(2, "0")}-${name}.png`;
        const raw = join(dir, "raw", file);
        await page.screenshot({ path: raw });

        await context.close();
        await caption(browser, fonts, raw, join(dir, file), c.captions[name], {
          width: Math.round(device.viewport.width * scale),
          height: Math.round(device.viewport.height * scale),
        });
        console.log(`${locale}/${deviceName}/${file}`);
      }
    }
  }
} finally {
  await browser.close();
  rmSync(tmp, { recursive: true, force: true });
}
