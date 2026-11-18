import { LegalView, legalMetadata } from "@/views/LegalView";

export const metadata = legalMetadata("tr", "terms");

export default function Page() {
  return <LegalView locale="tr" id="terms" />;
}
