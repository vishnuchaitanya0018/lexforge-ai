export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;
export async function extractDocument(file: File) {
  if (file.size > MAX_DOCUMENT_BYTES) throw new Error("Choose a document smaller than 20 MB.");
  if (!/\.(txt|pdf)$/i.test(file.name))
    throw new Error("Only PDF and TXT documents are supported.");
  if (/\.txt$/i.test(file.name)) {
    const bytes = await file.arrayBuffer();
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      throw new Error("Please upload a UTF-8 TXT document to preserve its wording.");
    }
    if (!text.trim()) throw new Error("This document contains no text.");
    if (text.length > 2_000_000)
      throw new Error("Document text exceeds the 2 million character limit.");
    return { text, pages: [{ page: 1, text }] };
  }
  const pdfjs = await import("pdfjs-dist");
  const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > 500) throw new Error("PDFs must contain 500 pages or fewer.");
    const pages: { page: number; text: string }[] = [];
    let total = 0;
    for (let page = 1; page <= pdf.numPages; page++) {
      const content = await (await pdf.getPage(page)).getTextContent();
      const text = content.items
        .map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : " ") : ""))
        .join("");
      total += text.length;
      if (total > 2_000_000)
        throw new Error("Document text exceeds the 2 million character limit.");
      pages.push({ page, text });
    }
    const text = pages.map((p) => p.text).join("\n\n");
    if (!text.trim())
      throw new Error(
        "No selectable text found. Scanned PDFs require manual transcription; OCR is not provided.",
      );
    return { text, pages };
  } finally {
    await task.destroy();
  }
}
