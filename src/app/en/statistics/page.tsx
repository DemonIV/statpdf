import { HubView, hubMetadata } from "@/views/HubView";

export const metadata = hubMetadata("en", "stats");

export default function Page() {
  return <HubView locale="en" category="stats" />;
}
