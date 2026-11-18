import { LegalView, legalMetadata } from "@/views/LegalView";

export const metadata = legalMetadata("en", "about");

export default function Page() {
  return <LegalView locale="en" id="about" />;
}
