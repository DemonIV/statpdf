import { LegalView, legalMetadata } from "@/views/LegalView";

export const metadata = legalMetadata("tr", "about");

export default function Page() {
  return <LegalView locale="tr" id="about" />;
}
