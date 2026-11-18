import { LegalView, legalMetadata } from "@/views/LegalView";

export const metadata = legalMetadata("tr", "cookies");

export default function Page() {
  return <LegalView locale="tr" id="cookies" />;
}
