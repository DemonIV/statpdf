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

const components: Record<string, ComponentType<ToolProps>> = {
  "descriptive-statistics": load(() => import("./stats/Descriptive")),
  "standard-deviation": load(() => import("./stats/StandardDeviation")),
  "normality-test": load(() => import("./stats/Normality")),
  "z-score": load(() => import("./stats/ZScore")),
  "one-sample-t-test": load(() => import("./stats/OneSampleT")),
  "independent-t-test": load(() => import("./stats/IndependentT")),
  "paired-t-test": load(() => import("./stats/PairedT")),
  "one-way-anova": load(() => import("./stats/OneWayAnova")),
  "repeated-measures-anova": load(() => import("./stats/RepeatedAnova")),
  "two-way-anova": load(() => import("./stats/TwoWayAnova")),
  "proportion-test": load(() => import("./stats/ProportionTest")),
  "mann-whitney-u": load(() => import("./stats/MannWhitney")),
  "wilcoxon-signed-rank": load(() => import("./stats/Wilcoxon")),
  "kruskal-wallis": load(() => import("./stats/KruskalWallis")),
  friedman: load(() => import("./stats/Friedman")),
  "chi-square-independence": load(() => import("./stats/ChiSquareIndependence")),
  "chi-square-goodness": load(() => import("./stats/ChiSquareGoodness")),
  mcnemar: load(() => import("./stats/McNemar")),
  correlation: load(() => import("./stats/Correlation")),
  "linear-regression": load(() => import("./stats/LinearRegression")),
  "multiple-regression": load(() => import("./stats/MultipleRegression")),
  "logistic-regression": load(() => import("./stats/LogisticRegression")),
};

export function hasTool(id: string): boolean {
  return id in components;
}

export function ToolRenderer({ id, locale }: { id: string; locale: Locale }) {
  const Component = components[id];
  if (!Component) return <Skeleton />;
  return <Component locale={locale} />;
}
