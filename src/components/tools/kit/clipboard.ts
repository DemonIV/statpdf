import { isNativeApp } from "@/lib/app/target";

// Copying results so that they paste well into Word or Google Docs: rich
// HTML (italics, APA table rules) plus a plain-text fallback. In the iOS app
// the web clipboard may be unavailable; the native clipboard then takes the
// plain text.

async function copyNative(text: string): Promise<boolean> {
  if (!isNativeApp()) return false;
  try {
    const { writeNativeClipboard } = await import("@/lib/app/native-clipboard");
    await writeNativeClipboard(text);
    return true;
  } catch {
    return false;
  }
}

/** Copies plain text; false when the clipboard refused it. */
export async function copyPlain(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the native clipboard.
  }
  return copyNative(text);
}

export async function copyRich(html: string, text: string): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.clipboard) return copyNative(text);
  try {
    if (typeof ClipboardItem !== "undefined" && typeof navigator.clipboard.write === "function") {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([text], { type: "text/plain" }),
        }),
      ]);
      return true;
    }
  } catch {
    // Some browsers refuse rich clipboard data; fall back to plain text.
  }
  return copyPlain(text);
}

const CELL = "padding:3pt 7pt;vertical-align:top;";
const RULE = "1px solid #000";

/**
 * An APA-style copy of a rendered results table: bold number, italic title,
 * horizontal rules only, Times New Roman 12 pt, then the note.
 */
export function tableClipboard(
  table: HTMLTableElement,
  heading: { number: string; title: string; note?: string; noteLabel: string },
): { html: string; text: string } {
  const clone = table.cloneNode(true) as HTMLTableElement;
  clone.querySelector("caption")?.remove();
  clone.removeAttribute("class");
  clone.setAttribute(
    "style",
    "border-collapse:collapse;font-family:'Times New Roman',Times,serif;font-size:12pt;color:#000;",
  );

  const sourceCells = Array.from(table.querySelectorAll<HTMLElement>("th, td"));
  const cloneCells = Array.from(clone.querySelectorAll<HTMLElement>("th, td"));
  cloneCells.forEach((cell, i) => {
    const align = window.getComputedStyle(sourceCells[i]).textAlign;
    cell.removeAttribute("class");
    cell.setAttribute("style", `${CELL}text-align:${align === "right" || align === "end" ? "right" : align === "center" ? "center" : "left"};`);
  });

  const headRows = Array.from(clone.tHead?.rows ?? []);
  headRows[0]?.querySelectorAll<HTMLElement>("th, td").forEach((c) => (c.style.borderTop = RULE));
  headRows[headRows.length - 1]?.querySelectorAll<HTMLElement>("th, td").forEach((c) => (c.style.borderBottom = RULE));
  // A spanning header gets a rule under it, as in APA tables.
  headRows.slice(0, -1).forEach((row) =>
    row.querySelectorAll<HTMLElement>("th, td").forEach((c) => {
      if (Number(c.getAttribute("colspan") ?? 1) > 1) c.style.borderBottom = RULE;
    }),
  );
  const bodyRows = Array.from(clone.tBodies[0]?.rows ?? []);
  bodyRows[bodyRows.length - 1]?.querySelectorAll<HTMLElement>("th, td").forEach((c) => (c.style.borderBottom = RULE));
  clone.querySelectorAll("button, [data-noclip]").forEach((el) => el.remove());

  const p = "margin:0;font-family:'Times New Roman',Times,serif;font-size:12pt;";
  const html =
    `<p style="${p}"><b>${escape(heading.number)}</b></p>` +
    `<p style="${p}margin-bottom:6pt;"><i>${escape(heading.title)}</i></p>` +
    clone.outerHTML +
    (heading.note ? `<p style="${p}margin-top:6pt;"><i>${escape(heading.noteLabel)}</i> ${escape(heading.note)}</p>` : "");

  const lines: string[] = [heading.number, heading.title];
  for (const row of Array.from(table.rows)) {
    const cells: string[] = [];
    for (const cell of Array.from(row.cells)) {
      if (cell.closest("caption")) continue;
      cells.push((cell.textContent ?? "").trim());
      for (let k = 1; k < cell.colSpan; k += 1) cells.push("");
    }
    lines.push(cells.join("\t"));
  }
  if (heading.note) lines.push(`${heading.noteLabel} ${heading.note}`);
  return { html, text: lines.join("\n") };
}

function escape(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
