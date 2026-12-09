import { Clipboard } from "@capacitor/clipboard";

/** Writes plain text to the iOS clipboard. */
export async function writeNativeClipboard(text: string): Promise<void> {
  await Clipboard.write({ string: text });
}
