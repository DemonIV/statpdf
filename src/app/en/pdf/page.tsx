import { HubView, hubMetadata } from "@/views/HubView";

export const metadata = hubMetadata("en", "pdf");

export default function Page() {
  return <HubView locale="en" category="pdf" />;
}
