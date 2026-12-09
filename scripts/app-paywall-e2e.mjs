// End-to-end check of the app's paywall against the simulated App Store:
// free use, sample data, the paywall in statistics and PDF tools, purchase,
// cancelled purchase, restore, and the in-app legal pages.
//
//   npm run build:app -- --mock
//   npm run preview:app            (in another terminal)
//   node scripts/app-paywall-e2e.mjs [base URL] [sample PDF]
//
// Build the App Store version again (npm run build:app) before cap:sync.
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");

const base = process.argv[2] ?? "http://localhost:4321";
const samplePdf = process.argv[3] ?? "src/lib/pdf/__fixtures__/chromium-text.pdf";
const results = [];
let failed = 0;

function check(name, ok, detail = "") {
  results.push(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failed += 1;
}

async function visible(locator, timeout = 8000) {
  try {
    await locator.first().waitFor({ state: "visible", timeout });
    return true;
  } catch {
    return false;
  }
}

async function absent(locator, settle = 600) {
  await new Promise((r) => setTimeout(r, settle));
  return (await locator.count()) === 0 || !(await locator.first().isVisible());
}

async function hydrated(page) {
  // Typing before React hydrates fires no onChange; a real user cannot be that fast.
  await page.waitForFunction(() => {
    const el = document.querySelector("main textarea, main input");
    return Boolean(el) && Object.keys(el).some((key) => key.startsWith("__reactProps"));
  });
}

async function newPage(browser, errors) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const page = await context.newPage();
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`${page.url()}: ${msg.text()}`);
  });
  page.on("pageerror", (err) => errors.push(`${page.url()}: ${err.message}`));
  return { context, page };
}

{
  const browser = await chromium.launch();
  const errors = [];

  // ── Statistics, Turkish ────────────────────────────────────────────────
  {
    const { context, page } = await newPage(browser, errors);
    const sd = `${base}/istatistik/standart-sapma-hesaplama`;
    const paywall = page.getByRole("heading", { name: "Sonucunuz hazır" });
    const sdResult = page.getByText("Örneklem standart sapması (s)", { exact: true });
    const trial = page.getByText("Ücretsiz kullanım hakkınızı bu araçta kullanıyorsunuz", { exact: false });

    await page.goto(sd);
    await hydrated(page);
    check("badge offers one free use", await visible(page.getByText("1 ücretsiz kullanım hakkınız var").first()));

    await page.getByRole("button", { name: "Örnek veri" }).click();
    check("sample data shows the result", await visible(sdResult));
    check("sample data spends nothing (no trial note)", await absent(trial));
    check("no paywall on sample data", await absent(paywall));

    await page.locator("textarea").first().fill("4 8 15 16 23 42");
    check("own data on first visit shows the result", await visible(sdResult));
    check("trial note appears once the free use is spent", await visible(trial));
    const used = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage))));
    check("free use recorded in storage", /used|statpdf/.test(used), used.slice(0, 160));

    await page.locator("textarea").first().fill("1 2 3 4 5 6 7");
    check("same visit stays free after more edits", (await visible(sdResult)) && (await absent(paywall)));

    // A new visit to another tool.
    await page.goto(`${base}/istatistik/tanimlayici-istatistikler`);
    await hydrated(page);
    check(
      "badge says results need the full version",
      await visible(page.getByText("Sonuçlar için tam sürüm gerekir · Örnek veri ücretsiz")),
    );
    await page.getByRole("button", { name: "Örnek veri" }).click();
    const output = page.locator(".apa-table");
    check("sample data is free after the free use", (await visible(output)) && (await absent(paywall)));

    await page.locator("textarea").first().fill("3 5 7 9 11 13 2 4");
    check("own data shows the paywall", await visible(paywall));
    check("locked result is not in the page", await absent(output, 200));
    check("price from the store", await visible(page.getByRole("button", { name: /Tam sürümü aç · ₺149,99/ })));

    await page.getByRole("button", { name: "Örnek veri" }).click();
    check("back to sample data unlocks the view", (await visible(output)) && (await absent(paywall)));

    await page.locator("textarea").first().fill("3 5 7 9 11 13 2 4 6");
    await visible(paywall);
    page.once("dialog", (dialog) => dialog.dismiss());
    await page.getByRole("button", { name: /Tam sürümü aç/ }).first().click();
    await new Promise((r) => setTimeout(r, 800));
    check("cancelled purchase keeps the paywall, no error", (await visible(paywall)) && (await absent(page.getByText("İşlem tamamlanamadı"))));

    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: /Tam sürümü aç/ }).first().click();
    check("purchase unlocks the result", (await visible(output)) && (await absent(paywall)));
    check("thank-you notice", await visible(page.getByText("Tam sürüm açıldı. Teşekkür ederiz!")));

    await page.goto(sd);
    await hydrated(page);
    await page.locator("textarea").first().fill("10 20 30 40");
    check("full version persists across visits", (await visible(sdResult)) && (await absent(paywall)));
    check("no free-use badge once owned", await absent(page.getByText("1 ücretsiz kullanım hakkınız var")));
    await context.close();
  }

  // ── Free use already spent elsewhere; restore ──────────────────────────
  {
    const { context, page } = await newPage(browser, errors);
    const paywall = page.getByRole("heading", { name: "Sonucunuz hazır" });
    await page.goto(`${base}/istatistik/standart-sapma-hesaplama`);
    await hydrated(page);
    await page.locator("textarea").first().fill("1 2 3 4 5");
    await visible(page.getByText("Örneklem standart sapması (s)", { exact: true }));
    // Leaving the tool page ends the visit, even on a client-side navigation.
    await page.goto(`${base}/istatistik/z-puani-hesaplama`);
    await hydrated(page);
    await page.goto(`${base}/istatistik/standart-sapma-hesaplama`);
    await hydrated(page);
    await page.locator("textarea").first().fill("1 2 3 4 5 6");
    check("returning to the free tool is a new, locked visit", await visible(paywall));

    await page.getByRole("button", { name: "Satın alımları geri yükle" }).first().click();
    check(
      "restore with nothing bought says so",
      await visible(page.getByText("Bu Apple Kimliğinde geri yüklenecek bir satın alım bulunamadı.")),
    );
    await page.evaluate(() => localStorage.setItem("statpdf-mock-owned", "1"));
    await page.getByRole("button", { name: "Satın alımları geri yükle" }).first().click();
    check("restore unlocks", (await visible(page.getByText("Örneklem standart sapması (s)", { exact: true }))) && (await absent(paywall)));
    check("restored notice", await visible(page.getByText("Satın alımınız geri yüklendi. Tam sürüm açık.")));

    await context.close();
  }

  // ── PDF, English ───────────────────────────────────────────────────────
  {
    const { context, page } = await newPage(browser, errors);
    const paywall = page.getByRole("heading", { name: "Your result is ready" });
    const download = page.getByRole("button", { name: "Download", exact: true });

    await page.goto(`${base}/en/pdf/compress-pdf`);
    await hydrated(page);
    check("EN badge offers one free use", await visible(page.getByText(/1 free use/i)));
    await page.locator('input[type="file"]').first().setInputFiles(samplePdf);
    await page.getByRole("button", { name: "Compress", exact: true }).click();
    check("first PDF result is free", (await visible(download, 20000)) && (await absent(paywall)));
    const [file] = await Promise.all([page.waitForEvent("download", { timeout: 10000 }).catch(() => null), download.click()]);
    check("download works in the browser preview", Boolean(file), file ? file.suggestedFilename() : "no download");

    await page.goto(`${base}/en/pdf/add-page-numbers-to-pdf`);
    await hydrated(page);
    await page.locator('input[type="file"]').first().setInputFiles(samplePdf);
    await page.getByRole("button", { name: "Add page numbers", exact: true }).click();
    check("second PDF tool shows the paywall", await visible(paywall, 20000));
    check("no download while locked", await absent(download, 200));

    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: /Unlock full version/ }).first().click();
    check("purchase reveals the finished file", (await visible(download)) && (await absent(paywall)));
    await context.close();
  }

  // ── Always-free tool and legal pages ───────────────────────────────────
  {
    const { context, page } = await newPage(browser, errors);
    await page.goto(`${base}/istatistik/hangi-istatistik-testi`);
    await hydrated(page);
    const status = page.url();
    check("test selector reachable", !/404/.test(await page.title()), status);
    await page.goto(`${base}/gizlilik-politikasi`);
    check("in-app privacy policy", await visible(page.getByText("iOS uygulaması gizlilik politikası", { exact: false }).or(page.getByText("Anahtar Zinciri", { exact: false }))));
    await page.goto(`${base}/en/terms`);
    check("in-app terms mention the purchase", await visible(page.getByText("Full version and in-app purchase", { exact: false })));
    await page.goto(`${base}/yok-boyle-bir-sayfa`);
    check("unknown path falls back to 404 page", await visible(page.getByRole("heading").first()));
    await context.close();
  }

  await browser.close();
  console.log(results.join("\n"));
  const relevant = errors.filter((e) => !/favicon|Failed to load resource: the server responded with a status of 404/.test(e));
  console.log(`\nconsole errors: ${relevant.length}`);
  for (const e of relevant.slice(0, 15)) console.log("  " + e.slice(0, 300));
  console.log(`\n${failed} failed`);
  process.exit(failed ? 1 : 0);
}
