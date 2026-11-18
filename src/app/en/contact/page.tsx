import { LegalView, legalMetadata } from "@/views/LegalView";

export const metadata = legalMetadata("en", "contact");

export default function Page() {
  return <LegalView locale="en" id="contact" />;
}
