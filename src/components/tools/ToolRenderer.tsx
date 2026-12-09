"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { GateProvider } from "@/components/paywall/GateProvider";
import { IS_APP } from "@/lib/app/target";
import type { Locale } from "@/lib/i18n/config";

// Maps a tool id to its interactive component. Each one is a separate
// chunk, so a tool page downloads only the code of its own tool.

export interface ToolProps {
  locale: Locale;
}

function Skeleton() {
  return (
    <div className="space-y-3 rounded-lg border border-line bg-surface p-5" aria-hidden="true">
      <div className="flex justify-end gap-2">
        <div className="h-8 w-28 rounded bg-sunken" />
        <div className="h-8 w-24 rounded bg-sunken" />
      </div>
      <div className="h-4 w-32 rounded bg-sunken" />
      <div className="h-36 rounded bg-sunken" />
      <div className="h-4 w-48 rounded bg-sunken" />
      <div className="h-9 w-64 rounded bg-sunken" />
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
  "cronbach-alpha": load(() => import("./stats/CronbachAlpha")),
  "cohen-kappa": load(() => import("./stats/CohenKappa")),
  "sample-size": load(() => import("./stats/SampleSize")),
  "power-analysis": load(() => import("./stats/PowerAnalysis")),
  "effect-size": load(() => import("./stats/EffectSize")),
  "confidence-interval": load(() => import("./stats/ConfidenceInterval")),
  "distribution-calculator": load(() => import("./stats/DistributionCalculator")),
  "p-value": load(() => import("./stats/PValue")),
  "z-table": load(() => import("./stats/Tables").then((m) => ({ default: m.ZTable }))),
  "t-table": load(() => import("./stats/Tables").then((m) => ({ default: m.TTable }))),
  "chi-square-table": load(() => import("./stats/Tables").then((m) => ({ default: m.ChiSquareTable }))),
  "f-table": load(() => import("./stats/Tables").then((m) => ({ default: m.FTable }))),
  "test-selector": load(() => import("./stats/TestSelector")),

  "merge-pdf": load(() => import("./pdf/MergePdf")),
  "split-pdf": load(() => import("./pdf/SplitPdf")),
  "organize-pdf": load(() => import("./pdf/OrganizePdf")),
  "rotate-pdf": load(() => import("./pdf/RotatePdf")),
  "delete-pages": load(() => import("./pdf/PickPages").then((m) => ({ default: m.DeletePages }))),
  "extract-pages": load(() => import("./pdf/PickPages").then((m) => ({ default: m.ExtractPages }))),
  "crop-pdf": load(() => import("./pdf/CropPdf")),

  "pdf-to-image": load(() => import("./pdf/PdfToImage")),
  "image-to-pdf": load(() => import("./pdf/ImageToPdf")),
  "pdf-to-text": load(() => import("./pdf/PdfToText")),
  "pdf-to-word": load(() => import("./pdf/PdfToWord")),
  "ocr-pdf": load(() => import("./pdf/OcrPdf")),

  "edit-pdf": load(() => import("./pdf/EditPdf").then((m) => ({ default: m.EditPdf }))),
  "sign-pdf": load(() => import("./pdf/EditPdf").then((m) => ({ default: m.SignPdf }))),
  "watermark-pdf": load(() => import("./pdf/WatermarkPdf")),
  "page-numbers": load(() => import("./pdf/PageNumbers")),
  "pdf-metadata": load(() => import("./pdf/PdfMetadata")),
  "compress-pdf": load(() => import("./pdf/CompressPdf")),
  "protect-pdf": load(() => import("./pdf/ProtectPdf")),
  "unlock-pdf": load(() => import("./pdf/UnlockPdf")),
};

export function hasTool(id: string): boolean {
  return id in components;
}

export function ToolRenderer({ id, locale }: { id: string; locale: Locale }) {
  const Component = components[id];
  if (!Component) return <Skeleton />;
  if (IS_APP) {
    // The app's paywall: one visit per tool page (see src/lib/paywall/policy.ts).
    return (
      <GateProvider key={id} toolId={id} locale={locale}>
        <Component locale={locale} />
      </GateProvider>
    );
  }
  return <Component locale={locale} />;
}
