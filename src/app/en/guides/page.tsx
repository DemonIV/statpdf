import { GuidesIndexView, guidesIndexMetadata } from "@/views/GuideViews";

export const metadata = guidesIndexMetadata("en");

export default function Page() {
  return <GuidesIndexView locale="en" />;
}
