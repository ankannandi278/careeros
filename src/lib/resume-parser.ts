import mammoth from "mammoth";

export class ResumeParseError extends Error {}

/**
 * Extracts plain text from an uploaded resume file (PDF or DOCX).
 * Throws ResumeParseError with a user-facing message on invalid/empty/corrupt files.
 */
export async function extractResumeText(
  buffer: Buffer,
  fileName: string
): Promise<string> {
  const ext = fileName.toLowerCase().split(".").pop();

  let text = "";

  if (ext === "pdf") {
    try {
      // pdf-parse has no ESM types; require keeps this working in the Node runtime route.
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const pdfParse = require("pdf-parse");
      const result = await pdfParse(buffer);
      text = result.text ?? "";
    } catch (err) {
      throw new ResumeParseError(
        "Couldn't read this PDF. It may be corrupted, password-protected, or a scanned image without selectable text."
      );
    }
  } else if (ext === "docx") {
    try {
      const result = await mammoth.extractRawText({ buffer });
      text = result.value ?? "";
    } catch (err) {
      throw new ResumeParseError(
        "Couldn't read this DOCX file. It may be corrupted or in an unsupported format."
      );
    }
  } else {
    throw new ResumeParseError(
      "Unsupported file type. Please upload a PDF or DOCX resume."
    );
  }

  const cleaned = text.replace(/\s+/g, " ").trim();

  if (cleaned.length < 50) {
    throw new ResumeParseError(
      "This resume appears to be empty or nearly empty. If it's a scanned image, try uploading a text-based version instead."
    );
  }

  return cleaned;
}
