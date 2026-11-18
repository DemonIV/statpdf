import { NotFoundView, notFoundMetadata } from "@/views/NotFoundView";

export const metadata = notFoundMetadata("tr");

export default function NotFound() {
  return <NotFoundView locale="tr" />;
}
