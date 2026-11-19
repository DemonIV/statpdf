import { LIGHT } from "./palette";

// Turns an on-screen chart into a standalone SVG or PNG file: theme
// variables resolved to the light palette, a white background, a system
// font stack (the page's web fonts are not available inside an image).

function serialize(svg: SVGSVGElement): { markup: string; width: number; height: number } {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const [, , vw, vh] = (svg.getAttribute("viewBox") ?? "0 0 640 360").split(/\s+/).map(Number);
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(vw));
  clone.setAttribute("height", String(vh));
  clone.setAttribute("font-family", "Arial, Helvetica, sans-serif");
  clone.removeAttribute("class");
  clone.removeAttribute("style");
  clone.querySelectorAll("[data-export='skip']").forEach((el) => el.remove());

  const background = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  background.setAttribute("width", "100%");
  background.setAttribute("height", "100%");
  background.setAttribute("fill", "#ffffff");
  clone.insertBefore(background, clone.firstChild);

  const markup = new XMLSerializer()
    .serializeToString(clone)
    .replace(/var\(--([a-z0-9-]+)\)/g, (_, name: string) => LIGHT[name] ?? "#16233b");
  return { markup, width: vw, height: vh };
}

function save(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadChart(svg: SVGSVGElement, format: "svg" | "png", fileName: string): Promise<void> {
  const { markup, width, height } = serialize(svg);
  if (format === "svg") {
    save(new Blob([markup], { type: "image/svg+xml;charset=utf-8" }), `${fileName}.svg`);
    return;
  }
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  await image.decode();
  // At least 1600 px wide, which prints sharply at full text width.
  const scale = Math.min(4, Math.max(2, 1600 / width));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (blob) save(blob, `${fileName}.png`);
}
