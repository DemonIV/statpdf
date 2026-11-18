"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { Locale } from "@/lib/i18n/config";

// Maps a tool id to its interactive component. Each one is a separate
// chunk, so a tool page downloads only the code of its own tool.

export interface ToolProps {
  locale: Locale;
}

function Skeleton() {
  return (
    <div
      className="grid min-h-[22rem] gap-6 rounded-lg border border-line bg-surface p-5 lg:grid-cols-2"
      aria-hidden="true"
    >
      <div className="space-y-3">
        <div className="h-4 w-32 rounded bg-sunken" />
        <div className="h-28 rounded bg-sunken" />
        <div className="h-4 w-24 rounded bg-sunken" />
        <div className="h-10 rounded bg-sunken" />
      </div>
      <div className="space-y-3">
        <div className="h-4 w-40 rounded bg-sunken" />
        <div className="h-40 rounded bg-sunken" />
      </div>
    </div>
  );
}

const load = (loader: () => Promise<{ default: ComponentType<ToolProps> }>) =>
  dynamic(loader, { loading: Skeleton });

const components: Record<string, ComponentType<ToolProps>> = {};

export function hasTool(id: string): boolean {
  return id in components;
}

export function ToolRenderer({ id, locale }: { id: string; locale: Locale }) {
  const Component = components[id];
  if (!Component) return <Skeleton />;
  return <Component locale={locale} />;
}

// Kept so `load` stays referenced until the first tool is registered.
export const toolLoader = load;
