import { HubView, hubMetadata } from "@/views/HubView";

export const metadata = hubMetadata("tr", "stats");

export default function Page() {
  return <HubView locale="tr" category="stats" />;
}
