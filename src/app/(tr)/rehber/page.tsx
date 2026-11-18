import { GuidesIndexView, guidesIndexMetadata } from "@/views/GuideViews";

export const metadata = guidesIndexMetadata("tr");

export default function Page() {
  return <GuidesIndexView locale="tr" />;
}
