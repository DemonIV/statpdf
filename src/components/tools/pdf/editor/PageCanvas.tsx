"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { pageSize, type PageSize } from "@/lib/pdf/render";
import type { PdfFile } from "../kit/hooks";
import type { PdfLabels } from "../kit/labels";
import { CSS_FAMILY, inkBounds, isBoxed, moveItem, type BoxItem, type Item, type Styles, type Tool } from "./model";

// One page of the editor: the rendered page with a layer on top where
// items are drawn, created and moved. Everything is stored in points; the
// layer converts pointer positions with the page's on-screen scale.

export interface PageCanvasProps {
  index: number;
  file: PdfFile;
  items: Item[];
  selectedId: string | null;
  editingId: string | null;
  tool: Tool;
  styles: Styles;
  imageUrl: (bytes: Uint8Array) => string;
  labels: PdfLabels;
  newId: () => string;
  onSelect: (id: string | null) => void;
  onEdit: (id: string | null) => void;
  /** Called once before a change, so it can be undone. */
  onBegin: () => void;
  onChange: (item: Item) => void;
  onRemove: (id: string) => void;
  onVisible: (index: number) => void;
}

type Drag =
  | { mode: "move"; id: string; start: [number, number]; item: Item; moved: boolean }
  | { mode: "resize"; id: string; start: [number, number]; item: BoxItem }
  | { mode: "draw"; id: string; item: Item & { kind: "ink" } }
  | { mode: "box"; id: string; origin: [number, number]; item: BoxItem };

const MIN_BOX = 3;

export function PageCanvas(props: PageCanvasProps) {
  const { index, file, items, selectedId, editingId, tool, styles, imageUrl, labels } = props;
  const box = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [size, setSize] = useState<PageSize | null>(null);
  const [cssWidth, setCssWidth] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const onVisible = props.onVisible;

  useEffect(() => {
    let live = true;
    void pageSize(file.doc, index + 1).then((s) => live && setSize(s));
    return () => {
      live = false;
    };
  }, [file, index]);

  // Width on screen, and whether the page is the one being looked at.
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const resize = new ResizeObserver(([entry]) => setCssWidth(Math.round(entry.contentRect.width)));
    resize.observe(element);
    const seen = new IntersectionObserver(([entry]) => entry.isIntersecting && onVisible(index), { threshold: 0.55 });
    seen.observe(element);
    return () => {
      resize.disconnect();
      seen.disconnect();
    };
  }, [index, onVisible]);

  // Draw the page once it is near the viewport, at a width rounded up so that small resizes reuse it.
  const renderWidth = cssWidth > 0 ? Math.min(1000, Math.ceil(cssWidth / 200) * 200) : 0;
  useEffect(() => {
    const element = box.current;
    if (!element || renderWidth === 0) return;
    let live = true;
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        file.thumbs.get(index + 1, renderWidth).then(
          (u) => live && setUrl(u),
          () => {},
        );
      },
      { rootMargin: "600px" },
    );
    near.observe(element);
    return () => {
      live = false;
      near.disconnect();
    };
  }, [file, index, renderWidth]);

  const width = size?.width ?? 595;
  const height = size?.height ?? 842;
  const scale = cssWidth > 0 ? cssWidth / width : 1;

  const toPoint = (event: { clientX: number; clientY: number }): [number, number] => {
    const rect = layer.current!.getBoundingClientRect();
    return [((event.clientX - rect.left) / rect.width) * width, ((event.clientY - rect.top) / rect.height) * height];
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !layer.current) return;
    const target = event.target as HTMLElement;
    if (target.closest("[contenteditable]")) return;
    const p = toPoint(event);
    const hitId = target.closest<HTMLElement>("[data-id]")?.dataset.id ?? null;
    const hit = hitId ? items.find((i) => i.id === hitId) : undefined;
    const handle = target.closest<HTMLElement>("[data-handle]");

    const capture = () => layer.current?.setPointerCapture(event.pointerId);
    if (handle && hit && isBoxed(hit)) {
      event.preventDefault();
      props.onBegin();
      drag.current = { mode: "resize", id: hit.id, start: p, item: hit };
      capture();
      return;
    }
    if (tool === "select" || (tool === "text" && hit?.kind === "text")) {
      if (!hit) {
        props.onSelect(null);
        props.onEdit(null);
        return;
      }
      event.preventDefault();
      props.onSelect(hit.id);
      if (tool === "text" && hit.kind === "text") {
        props.onEdit(hit.id);
        return;
      }
      props.onBegin();
      drag.current = { mode: "move", id: hit.id, start: p, item: hit, moved: false };
      capture();
      return;
    }
    event.preventDefault();
    const id = props.newId();
    if (tool === "text") {
      const { family, bold, size: fontSize, color } = styles.text;
      props.onBegin();
      props.onChange({ id, kind: "text", page: index, x: p[0], y: Math.max(0, p[1] - fontSize * 0.6), text: "", family, bold, size: fontSize, color });
      props.onSelect(id);
      props.onEdit(id);
      return;
    }
    props.onBegin();
    props.onSelect(null);
    if (tool === "ink") {
      const item: Item & { kind: "ink" } = { id, kind: "ink", page: index, strokes: [[p]], color: styles.ink.color, width: styles.ink.width };
      drag.current = { mode: "draw", id, item };
      props.onChange(item);
    } else {
      const base = { id, page: index, x: p[0], y: p[1], width: 0, height: 0 };
      const item: BoxItem =
        tool === "rect"
          ? { ...base, kind: "rect", stroke: styles.rect.stroke, strokeWidth: styles.rect.width, fill: null }
          : tool === "highlight"
            ? { ...base, kind: "highlight", color: styles.highlight.color }
            : { ...base, kind: "whiteout", color: "#ffffff" };
      drag.current = { mode: "box", id, origin: p, item };
      props.onChange(item);
    }
    capture();
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const [px, py] = toPoint(event);
    const clampX = (v: number) => Math.max(0, Math.min(width, v));
    const clampY = (v: number) => Math.max(0, Math.min(height, v));
    if (d.mode === "move") {
      const dx = px - d.start[0];
      const dy = py - d.start[1];
      if (!d.moved && Math.hypot(dx, dy) < 1.5) return;
      d.moved = true;
      props.onChange(moveItem(d.item, dx, dy));
    } else if (d.mode === "resize") {
      let w = Math.max(MIN_BOX, d.item.width + px - d.start[0]);
      let h = Math.max(MIN_BOX, d.item.height + py - d.start[1]);
      if (d.item.kind === "image") {
        // Images keep their shape.
        const ratio = d.item.height / d.item.width;
        if (w * ratio > h) h = w * ratio;
        else w = h / ratio;
      }
      props.onChange({ ...d.item, width: w, height: h });
    } else if (d.mode === "draw") {
      const stroke = d.item.strokes[0];
      const [lx, ly] = stroke[stroke.length - 1];
      if (Math.hypot(px - lx, py - ly) < 0.8) return;
      d.item = { ...d.item, strokes: [[...stroke, [clampX(px), clampY(py)]]] };
      props.onChange(d.item);
    } else {
      const [ox, oy] = d.origin;
      const x = clampX(px);
      const y = clampY(py);
      d.item = { ...d.item, x: Math.min(ox, x), y: Math.min(oy, y), width: Math.abs(x - ox), height: Math.abs(y - oy) };
      props.onChange(d.item);
    }
  };

  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.mode === "box") {
      if (d.item.width < MIN_BOX || d.item.height < MIN_BOX) props.onRemove(d.id);
      else props.onSelect(d.id);
    }
  };

  const px = (v: number) => v * scale;
  const shapes = items.filter((i) => i.kind !== "text" && i.kind !== "image");
  const selected = items.find((i) => i.id === selectedId);
  const selectionBox = selected
    ? selected.kind === "ink"
      ? inkBounds(selected)
      : isBoxed(selected)
        ? { x: selected.x, y: selected.y, width: selected.width, height: selected.height }
        : null
    : null;
  const drawing = tool !== "select";

  return (
    <div className="mx-auto w-full max-w-[1000px]">
      <div ref={box} data-page={index} className="relative w-full bg-white shadow-sm ring-1 ring-line" style={{ aspectRatio: `${width} / ${height}` }}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element -- a locally rendered page
          <img src={url} alt={labels.thumbnailAlt(index + 1)} className="absolute inset-0 size-full select-none" draggable={false} />
        ) : (
          <div className="absolute inset-0 animate-pulse bg-sunken" aria-hidden="true" />
        )}
        <div
          ref={layer}
          className="absolute inset-0 select-none"
          style={{ touchAction: drawing ? "none" : "pan-x pan-y", cursor: tool === "text" ? "text" : drawing ? "crosshair" : "default" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
            {shapes.map((item) => {
              const common = { "data-id": item.id, style: { cursor: tool === "select" ? "move" : undefined } };
              if (item.kind === "ink") {
                const d = item.strokes.map((s) => s.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ") + (s.length === 1 ? " l0.01 0" : "")).join(" ");
                return (
                  <g key={item.id} {...common}>
                    <path d={d} fill="none" stroke="transparent" strokeWidth={Math.max(item.width, 10)} strokeLinecap="round" pointerEvents="stroke" />
                    <path d={d} fill="none" stroke={item.color} strokeWidth={item.width} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />
                  </g>
                );
              }
              if (item.kind === "rect") {
                return (
                  <rect key={item.id} {...common} x={item.x} y={item.y} width={item.width} height={item.height} fill={item.fill ?? "transparent"} stroke={item.stroke} strokeWidth={item.strokeWidth} pointerEvents="all" />
                );
              }
              if (item.kind === "highlight") {
                return <rect key={item.id} {...common} x={item.x} y={item.y} width={item.width} height={item.height} fill={item.color} style={{ ...common.style, mixBlendMode: "multiply" }} />;
              }
              return <rect key={item.id} {...common} x={item.x} y={item.y} width={item.width} height={item.height} fill={item.color} />;
            })}
          </svg>

          {items.map((item) => {
            if (item.kind === "image") {
              return (
                // eslint-disable-next-line @next/next/no-img-element -- a local image the user placed
                <img
                  key={item.id}
                  data-id={item.id}
                  src={imageUrl(item.bytes)}
                  alt=""
                  draggable={false}
                  className="absolute"
                  style={{ left: px(item.x), top: px(item.y), width: px(item.width), height: px(item.height), cursor: tool === "select" ? "move" : undefined }}
                />
              );
            }
            if (item.kind !== "text") return null;
            const style = {
              left: px(item.x),
              top: px(item.y),
              fontFamily: CSS_FAMILY[item.family],
              fontWeight: item.bold ? 700 : 400,
              fontSize: px(item.size),
              lineHeight: 1.2,
              color: item.color,
            };
            if (item.id === editingId) {
              return (
                <div
                  key={item.id}
                  data-id={item.id}
                  contentEditable="plaintext-only"
                  suppressContentEditableWarning
                  role="textbox"
                  aria-multiline="true"
                  aria-label={labels.page(index + 1)}
                  className="absolute min-w-[1ch] whitespace-pre outline-2 outline-offset-2 outline-cobalt"
                  style={{ ...style, outlineStyle: "dashed" }}
                  ref={(element) => {
                    if (element && document.activeElement !== element) {
                      element.innerText = item.text;
                      element.focus();
                      const range = document.createRange();
                      range.selectNodeContents(element);
                      range.collapse(false);
                      window.getSelection()?.removeAllRanges();
                      window.getSelection()?.addRange(range);
                    }
                  }}
                  onInput={(event) => props.onChange({ ...item, text: (event.currentTarget.innerText ?? "").replace(/\n$/, "") })}
                  onBlur={(event) => {
                    const text = (event.currentTarget.innerText ?? "").replace(/\n$/, "");
                    props.onEdit(null);
                    if (!text.trim()) props.onRemove(item.id);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") event.currentTarget.blur();
                  }}
                />
              );
            }
            return (
              <div
                key={item.id}
                data-id={item.id}
                className={`absolute whitespace-pre ${item.id === selectedId ? "outline-2 outline-offset-2 outline-cobalt" : ""}`}
                style={{ ...style, outlineStyle: item.id === selectedId ? "solid" : undefined, cursor: tool === "select" ? "move" : "text" }}
                onDoubleClick={() => props.onEdit(item.id)}
              >
                {item.text || " "}
              </div>
            );
          })}

          {selectionBox && selected?.kind !== "text" ? (
            <div
              className="pointer-events-none absolute outline-2 outline-offset-2 outline-cobalt"
              style={{ left: px(selectionBox.x), top: px(selectionBox.y), width: px(selectionBox.width), height: px(selectionBox.height), outlineStyle: "solid" }}
            >
              {selected && isBoxed(selected) ? (
                <span
                  data-handle="resize"
                  data-id={selected.id}
                  className="pointer-events-auto absolute -bottom-2.5 -right-2.5 size-4 cursor-nwse-resize touch-none rounded-sm border-2 border-cobalt bg-surface"
                />
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      <p className="mt-1.5 text-center text-sm tabular-nums text-ink-3">
        {labels.page(index + 1)} / {file.pageCount}
      </p>
    </div>
  );
}

