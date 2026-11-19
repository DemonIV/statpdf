import type { KitLabels } from "@/components/tools/kit/labels";
import type { Locale } from "@/lib/i18n/config";

/** Props every chart takes: figure number and title, accessibility, export. */
export interface ChartBase {
  number: number;
  title: string;
  description: string;
  labels: KitLabels;
  toolId: string;
  fileName: string;
  locale: Locale;
}
