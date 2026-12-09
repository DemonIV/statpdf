import { describe, expect, it, vi } from "vitest";

// Load every module as the app build does, so the test reads the copy the
// app shows (IS_APP is read when a module loads).
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_BUILD_TARGET = "app";
});

import { pdfLabels } from "@/components/tools/pdf/kit/labels";
import { getGuideContent } from "@/content/guides";
import { enGuides } from "@/content/guides/en";
import { trGuides } from "@/content/guides/tr";
import { getToolContent } from "@/content/tools";
import { getUi } from "@/lib/i18n/ui";
import { tools } from "@/lib/tools/registry";
import { IS_APP } from "./target";
import { forDevice, forDeviceDeep } from "./device-copy";

// Browser wording that would describe where the app does its work. Sentences
// about browsers themselves ("Tarayıcı sekmesinde", "built into browsers")
// and Turkish "tarayıcı" meaning scanner ("Tarayıcıdan") do not match.
const BROWSER = {
  tr: /tarayıcınız|tarayıcıda\b|sayfayı yenile/i,
  en: /\b(?:in|inside) (?:your|the) browser|your browser|reload the page/i,
};

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((item) => strings(item, out));
  else if (value && typeof value === "object") Object.values(value).forEach((item) => strings(item, out));
  return out;
}

describe("app copy", () => {
  it("runs as the app build", () => expect(IS_APP).toBe(true));

  for (const locale of ["tr", "en"] as const) {
    it(`leaves no browser wording in the ${locale} app copy`, () => {
      const sources = {
        tools: tools.map((tool) => getToolContent(tool.id, locale)),
        guides: Object.keys(locale === "tr" ? trGuides : enGuides).map((id) => getGuideContent(id, locale)),
        ui: getUi(locale),
        pdf: pdfLabels(locale),
      };
      for (const [name, source] of Object.entries(sources)) {
        expect(strings(source).filter((text) => BROWSER[locale].test(text)), name).toEqual([]);
      }
    });
  }

  it("keeps sentences that are about browsers or scanners", () => {
    const kept = [
      "Tarayıcıdan ya da telefon kamerasından gelen belgelerdeki yazıyı tanır.",
      "Tarayıcı sekmesinde ve PDF okuyucuda dosya adı yerine başlık görünür.",
      "AES-256 şifreleme Adobe Acrobat, tarayıcıların yerleşik PDF görüntüleyicileri tarafından desteklenir.",
    ];
    for (const text of kept) expect(forDevice(text, "tr")).toBe(text);
    expect(forDevice("Browser tabs and PDF readers show the title.", "en")).toBe(
      "Browser tabs and PDF readers show the title.",
    );
  });

  it("rewrites where the work happens", () => {
    expect(forDevice("Dosyalar tarayıcınızda işlenir, sunucuya yüklenmez.", "tr")).toBe(
      "Dosyalar cihazınızda işlenir, sunucuya yüklenmez.",
    );
    expect(forDevice("Everything runs inside your browser.", "en")).toBe("Everything runs on your device.");
    expect(forDevice("held only in your browser's memory", "en")).toBe("held only in your device's memory");
  });

  it("keeps functions and non-plain values", () => {
    const fn = (n: number) => `${n} in your browser`;
    const out = forDeviceDeep({ fn, list: ["in your browser"], n: 3 }, "en");
    expect(out.fn).toBe(fn);
    expect(out.list).toEqual(["on your device"]);
    expect(out.n).toBe(3);
  });
});
