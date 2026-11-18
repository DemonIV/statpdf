import { LegalView, legalMetadata } from "@/views/LegalView";

export const metadata = legalMetadata("en", "cookies");

export default function Page() {
  return <LegalView locale="en" id="cookies" />;
}
