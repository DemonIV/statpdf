import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { safeFileName, stripExtension, uniqueName, zipFiles } from "./zip";

describe("file names", () => {
  it("strips one extension", () => {
    expect(stripExtension("Tez (son).PDF")).toBe("Tez (son)");
    expect(stripExtension("arşiv.tar.gz")).toBe("arşiv.tar");
    expect(stripExtension("README")).toBe("README");
  });

  it("removes characters file systems reject", () => {
    expect(safeFileName('rapor: "ek"/1?.pdf')).toBe("rapor- -ek-1-.pdf");
    expect(safeFileName("  ..gizli.pdf  ")).toBe("gizli.pdf");
    expect(safeFileName("CON")).toBe("file");
    expect(safeFileName("")).toBe("file");
    expect(safeFileName(`${"ş".repeat(200)}.pdf`)).toHaveLength(120);
  });

  it("numbers repeated names, ignoring case", () => {
    const used = new Set<string>();
    expect(["a.pdf", "A.pdf", "a.pdf", "b"].map((n) => uniqueName(n, used))).toEqual(["a.pdf", "A (2).pdf", "a (3).pdf", "b"]);
  });
});

describe("zip", () => {
  it("round-trips Turkish names and contents", () => {
    const zip = zipFiles([
      { name: "Bölüm 1.pdf", bytes: new TextEncoder().encode("bir") },
      { name: "Bölüm 1.pdf", bytes: new TextEncoder().encode("iki") },
    ]);
    const files = unzipSync(zip);
    expect(Object.keys(files)).toEqual(["Bölüm 1.pdf", "Bölüm 1 (2).pdf"]);
    expect(strFromU8(files["Bölüm 1 (2).pdf"])).toBe("iki");
  });
});
