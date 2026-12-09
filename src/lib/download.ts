import { isNativeApp } from "@/lib/app/target";

// Hands a finished file to the user. Browsers download it through a
// temporary link; the iOS web view ignores such downloads, so the app writes
// the file to its cache and opens the share sheet instead (Save to Files,
// AirDrop, Mail, …).

export function downloadBlob(blob: Blob, name: string): void {
  if (isNativeApp()) {
    void import("@/lib/app/share-file").then(({ shareFile }) => shareFile(blob, name));
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Some browsers start reading the file after click() returns.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
