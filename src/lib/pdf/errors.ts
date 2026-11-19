// Errors shared by the editing code (pdf-lib) and the preview code (pdf.js).
// Kept free of dependencies so that importing it does not pull in either.

export type PdfErrorReason =
  /** The file needs a password and none was given. */
  | "encrypted"
  | "wrong-password"
  /** Certificate-based or vendor encryption: only the standard password handler is supported. */
  | "unsupported-encryption"
  | "invalid"
  | "empty";

export class PdfError extends Error {
  readonly reason: PdfErrorReason;

  constructor(reason: PdfErrorReason, options?: { cause?: unknown }) {
    super(`PDF error: ${reason}`, options);
    this.name = "PdfError";
    this.reason = reason;
  }
}
