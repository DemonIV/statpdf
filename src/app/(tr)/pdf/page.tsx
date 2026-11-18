import { HubView, hubMetadata } from "@/views/HubView";

export const metadata = hubMetadata("tr", "pdf");

export default function Page() {
  return <HubView locale="tr" category="pdf" />;
}
