"use client";

import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import type { ThumbnailCache } from "@/lib/pdf/render";
import type { PdfLabels } from "./labels";

// Page thumbnails: drawn only when they scroll into view, turned with CSS
// (so rotating is instant), and either selectable or sortable.

export interface GridPage {
  /** Stable key that survives reordering and duplication. */
  id: string;
  /** Zero-based page of the source document. */
  source: number;
  /** Clockwise turn added on top of the page's own rotation. */
  rotate: number;
}

const THUMB_WIDTH = 150;

export function Thumbnail({ thumbs, source, rotate, alt, dimmed = false }: { thumbs: ThumbnailCache; source: number; rotate: number; alt: string; dimmed?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    let live = true;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        thumbs.get(source + 1, THUMB_WIDTH).then(
          (u) => {
            if (live) setUrl(u);
          },
          () => {},
        );
      },
      { rootMargin: "400px" },
    );
    observer.observe(element);
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [thumbs, source]);

  return (
    <div ref={box} className="flex aspect-square items-center justify-center overflow-hidden rounded bg-sunken p-1.5">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- a local object URL; next/image cannot optimise it
        <img
          src={url}
          alt={alt}
          draggable={false}
          className={`max-h-full max-w-full bg-white shadow-sm ring-1 ring-line transition-transform duration-200 ${dimmed ? "opacity-35 grayscale" : ""}`}
          // In a square box a quarter turn still fits: the long side keeps its length.
          style={{ transform: rotate ? `rotate(${rotate}deg)` : undefined }}
        />
      ) : (
        <span className="h-[86%] w-[61%] animate-pulse rounded-sm bg-surface" aria-hidden="true" />
      )}
    </div>
  );
}

const gridClass = "grid grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] gap-3 sm:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))]";

/**
 * Thumbnails with a checkbox each: clicking a page toggles it and
 * Shift+click selects the run of pages up to it. `actions` adds buttons
 * under a page (such as rotating it) without affecting the selection.
 */
export function SelectablePages({
  thumbs,
  pages,
  selected,
  onChange,
  labels,
  tone = "select",
  actions,
}: {
  thumbs: ThumbnailCache;
  pages: GridPage[];
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
  labels: PdfLabels;
  /** "delete" shows selected pages struck out instead of highlighted. */
  tone?: "select" | "delete";
  actions?: (page: GridPage, index: number) => ReactNode;
}) {
  const anchor = useRef<number | null>(null);
  const shift = useRef(false);
  const toggle = (index: number) => {
    const next = new Set(selected);
    const id = pages[index].id;
    if (shift.current && anchor.current !== null) {
      const [from, to] = anchor.current < index ? [anchor.current, index] : [index, anchor.current];
      const on = !selected.has(id);
      for (let i = from; i <= to; i += 1) {
        if (on) next.add(pages[i].id);
        else next.delete(pages[i].id);
      }
    } else if (next.has(id)) next.delete(id);
    else next.add(id);
    anchor.current = index;
    onChange(next);
  };
  const remember = (event: { shiftKey: boolean }) => {
    shift.current = event.shiftKey;
  };

  return (
    <ul className={gridClass}>
      {pages.map((page, index) => {
        const on = selected.has(page.id);
        const deleting = tone === "delete" && on;
        return (
          <li
            key={page.id}
            className={`rounded-md border-2 p-1 transition-colors ${
              on ? (deleting ? "border-danger bg-[color-mix(in_srgb,var(--danger)_8%,transparent)]" : "border-cobalt bg-cobalt-wash") : "border-transparent hover:border-line"
            }`}
          >
            <label className="group relative block cursor-pointer" onPointerDown={remember} onKeyDown={remember}>
              <input type="checkbox" className="peer sr-only" checked={on} onChange={() => toggle(index)} />
              <Thumbnail thumbs={thumbs} source={page.source} rotate={page.rotate} alt={labels.thumbnailAlt(page.source + 1)} dimmed={deleting} />
              <span
                className={`absolute left-1.5 top-1.5 flex size-6 items-center justify-center rounded-full border shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-cobalt ${
                  on ? (deleting ? "border-danger bg-danger text-on-cobalt" : "border-cobalt bg-cobalt text-on-cobalt") : "border-line bg-surface text-transparent group-hover:text-ink-3"
                }`}
                aria-hidden="true"
              >
                <Icon name={deleting ? "trash" : "check"} size={14} />
              </span>
              <span className="sr-only">{labels.page(page.source + 1)}</span>
            </label>
            <div className="mt-1 flex min-h-8 items-center justify-between gap-1">
              <span className="pl-1 text-sm tabular-nums text-ink-2" aria-hidden="true">
                {labels.page(page.source + 1)}
              </span>
              {actions ? <div className="flex">{actions(page, index)}</div> : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function useDragAnnouncements(labels: PdfLabels, nameOf: (id: string) => string, positionOf: (id: string) => number): Announcements {
  return {
    onDragStart: ({ active }) => labels.dndPicked(nameOf(String(active.id))),
    onDragOver: ({ active, over }) => (over ? labels.dndOver(nameOf(String(active.id)), positionOf(String(over.id))) : undefined),
    onDragEnd: ({ active, over }) => (over ? labels.dndDropped(nameOf(String(active.id)), positionOf(String(over.id))) : labels.dndCancelled(nameOf(String(active.id)))),
    onDragCancel: ({ active }) => labels.dndCancelled(nameOf(String(active.id))),
  };
}

export function useSortSensors() {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // A long press starts dragging on touch screens, so swiping still scrolls.
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
}

function SortablePage({ page, index, thumbs, labels, actions }: { page: GridPage; index: number; thumbs: ThumbnailCache; labels: PdfLabels; actions: ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: page.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative rounded-md border border-line bg-surface p-1.5 ${isDragging ? "z-10 shadow-lg ring-2 ring-cobalt" : ""}`}
    >
      <div
        {...attributes}
        {...listeners}
        aria-label={`${index + 1}. ${labels.page(page.source + 1)} · ${labels.dragHandle}`}
        aria-roledescription={labels.dragHandle}
        className="relative cursor-grab touch-manipulation rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt active:cursor-grabbing"
      >
        <Thumbnail thumbs={thumbs} source={page.source} rotate={page.rotate} alt={labels.thumbnailAlt(page.source + 1)} />
        <span className="absolute bottom-1 left-1 rounded-sm bg-surface/90 px-1.5 text-xs tabular-nums text-ink-2 shadow-sm" aria-hidden="true">
          {page.source + 1}
        </span>
      </div>
      <div className="mt-1 flex items-center justify-between">{actions}</div>
    </li>
  );
}

/** Thumbnails that can be dragged into a new order, with per-page buttons. */
export function SortablePages({
  thumbs,
  pages,
  onReorder,
  labels,
  actions,
}: {
  thumbs: ThumbnailCache;
  pages: GridPage[];
  onReorder: (next: GridPage[]) => void;
  labels: PdfLabels;
  actions: (page: GridPage, index: number) => ReactNode;
}) {
  const sensors = useSortSensors();
  const announcements = useDragAnnouncements(
    labels,
    (id) => labels.page((pages.find((p) => p.id === id)?.source ?? 0) + 1),
    (id) => pages.findIndex((p) => p.id === id) + 1,
  );
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = pages.findIndex((p) => p.id === active.id);
    const to = pages.findIndex((p) => p.id === over.id);
    if (from >= 0 && to >= 0) onReorder(arrayMove(pages, from, to));
  };
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{ announcements, screenReaderInstructions: { draggable: labels.dndInstructions } }}
    >
      <SortableContext items={pages.map((p) => p.id)} strategy={rectSortingStrategy}>
        <ul className={gridClass}>
          {pages.map((page, index) => (
            <SortablePage key={page.id} page={page} index={index} thumbs={thumbs} labels={labels} actions={actions(page, index)} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

/** A small square icon button for page actions. */
export function PageAction({ icon, label, onClick, tone }: { icon: Parameters<typeof Icon>[0]["name"]; label: string; onClick: () => void; tone?: "danger" }) {
  return (
    <button
      type="button"
      className={`flex size-8 items-center justify-center rounded text-ink-2 hover:bg-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-cobalt ${tone === "danger" ? "hover:text-danger" : ""}`}
      title={label}
      aria-label={label}
      onClick={onClick}
    >
      <Icon name={icon} size={17} />
    </button>
  );
}

/** Pages 0…n-1 as grid items. */
export function initialPages(count: number): GridPage[] {
  return Array.from({ length: count }, (_, i) => ({ id: `p${i}`, source: i, rotate: 0 }));
}

/** Select-all / none / invert, with the count. */
export function SelectionBar({
  pages,
  selected,
  onChange,
  labels,
  children,
}: {
  pages: GridPage[];
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
  labels: PdfLabels;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
      <button type="button" className="btn btn-quiet btn-sm" onClick={() => onChange(new Set(pages.map((p) => p.id)))}>
        {labels.selectAll}
      </button>
      <button type="button" className="btn btn-quiet btn-sm" onClick={() => onChange(new Set())} disabled={selected.size === 0}>
        {labels.selectNone}
      </button>
      <button type="button" className="btn btn-quiet btn-sm" onClick={() => onChange(new Set(pages.filter((p) => !selected.has(p.id)).map((p) => p.id)))}>
        {labels.invertSelection}
      </button>
      {children}
      <span className="ml-auto text-sm tabular-nums text-ink-3" aria-live="polite">
        {labels.selectedCount(selected.size, pages.length)}
      </span>
    </div>
  );
}
