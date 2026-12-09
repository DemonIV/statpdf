import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

// iOS only (see downloadBlob): writes a file to the app's cache and opens
// the share sheet on it. Files are written in chunks, since the native bridge
// carries them as base64 strings, and the previous export is removed first
// so the cache does not grow with every download.

const FOLDER = "exports";
/** A multiple of 3, so the base64 of consecutive chunks joins up exactly. */
const CHUNK = 3 * 1024 * 1024;

function base64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

/** File names as iOS shows them: no path separators or control characters. */
function safeName(name: string): string {
  const cleaned = name.replace(/[\\/:\u0000-\u001f]+/g, "-").trim();
  return cleaned || "file";
}

export async function shareFile(blob: Blob, name: string): Promise<void> {
  try {
    await Filesystem.rmdir({ path: FOLDER, directory: Directory.Cache, recursive: true });
  } catch {
    // Nothing exported yet.
  }
  const path = `${FOLDER}/${Date.now()}/${safeName(name)}`;
  const bytes = new Uint8Array(await blob.arrayBuffer());
  for (let offset = 0; offset === 0 || offset < bytes.length; offset += CHUNK) {
    const data = base64(bytes.subarray(offset, offset + CHUNK));
    if (offset === 0) await Filesystem.writeFile({ path, data, directory: Directory.Cache, recursive: true });
    else await Filesystem.appendFile({ path, data, directory: Directory.Cache });
  }
  const { uri } = await Filesystem.getUri({ path, directory: Directory.Cache });
  try {
    await Share.share({ files: [uri], title: name });
  } catch (error) {
    // Closing the share sheet rejects with "Share canceled"; that is not an error.
    if (!/cancel/i.test(String((error as Error)?.message ?? error))) throw error;
  }
}
