"use client";

import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import type { PdfLabels } from "./labels";
import { useDragAnnouncements, useSortSensors } from "./PageGrid";

// A list of files that can be reordered by dragging the handle, or with the
// arrow buttons for anyone who prefers not to drag.

export interface ListItem {
  id: string;
  name: string;
}

function Row<T extends ListItem>({
  item,
  index,
  count,
  labels,
  onMove,
  onRemove,
  children,
}: {
  item: T;
  index: number;
  count: number;
  labels: PdfLabels;
  onMove: (from: number, to: number) => void;
  onRemove: () => void;
  children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-2 bg-surface px-2 py-2 sm:gap-3 ${isDragging ? "relative z-10 rounded-md shadow-lg ring-2 ring-cobalt" : ""}`}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        className="flex size-9 shrink-0 cursor-grab touch-manipulation items-center justify-center rounded text-ink-3 hover:bg-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-cobalt active:cursor-grabbing"
        aria-label={`${item.name} · ${labels.dragHandle}`}
      >
        <Icon name="grip" size={18} />
      </button>
      <span className="w-6 shrink-0 text-right text-sm tabular-nums text-ink-3">{index + 1}</span>
      <div className="min-w-0 flex-1">{children}</div>
      <div className="flex shrink-0">
        <button
          type="button"
          className="hidden size-8 items-center justify-center rounded text-ink-2 hover:bg-sunken hover:text-ink disabled:opacity-30 sm:flex"
          aria-label={`${labels.moveUp}: ${item.name}`}
          title={labels.moveUp}
          disabled={index === 0}
          onClick={() => onMove(index, index - 1)}
        >
          <Icon name="arrow-up" size={17} />
        </button>
        <button
          type="button"
          className="hidden size-8 items-center justify-center rounded text-ink-2 hover:bg-sunken hover:text-ink disabled:opacity-30 sm:flex"
          aria-label={`${labels.moveDown}: ${item.name}`}
          title={labels.moveDown}
          disabled={index === count - 1}
          onClick={() => onMove(index, index + 1)}
        >
          <Icon name="arrow-down" size={17} />
        </button>
        <button
          type="button"
          className="flex size-8 items-center justify-center rounded text-ink-2 hover:bg-sunken hover:text-danger"
          aria-label={`${labels.remove}: ${item.name}`}
          title={labels.remove}
          onClick={onRemove}
        >
          <Icon name="trash" size={17} />
        </button>
      </div>
    </li>
  );
}

export function SortableList<T extends ListItem>({
  items,
  onChange,
  labels,
  render,
}: {
  items: T[];
  onChange: (next: T[]) => void;
  labels: PdfLabels;
  render: (item: T, index: number) => ReactNode;
}) {
  const sensors = useSortSensors();
  const announcements = useDragAnnouncements(
    labels,
    (id) => items.find((i) => i.id === id)?.name ?? "",
    (id) => items.findIndex((i) => i.id === id) + 1,
  );
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    onChange(arrayMove(items, from, to));
  };
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    move(
      items.findIndex((i) => i.id === active.id),
      items.findIndex((i) => i.id === over.id),
    );
  };
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{ announcements, screenReaderInstructions: { draggable: labels.dndInstructions } }}
    >
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <ul className="divide-y divide-line overflow-hidden rounded-md border border-line">
          {items.map((item, index) => (
            <Row
              key={item.id}
              item={item}
              index={index}
              count={items.length}
              labels={labels}
              onMove={move}
              onRemove={() => onChange(items.filter((i) => i.id !== item.id))}
            >
              {render(item, index)}
            </Row>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
