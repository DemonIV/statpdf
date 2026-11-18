import { LegalView, legalMetadata } from "@/views/LegalView";

export const metadata = legalMetadata("tr", "contact");

export default function Page() {
  return <LegalView locale="tr" id="contact" />;
}
