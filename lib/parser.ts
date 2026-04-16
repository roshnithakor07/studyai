export async function extractTextFromBuffer(
  buffer: Buffer,
  mimeType: string,
  filename: string
): Promise<{ text: string; pageCount?: number }> {
  const ext = filename.split('.').pop()?.toLowerCase();

  if (mimeType === 'application/pdf' || ext === 'pdf') {
    const pdfParse = await import('pdf-parse');
    const fn = (pdfParse as any).default ?? pdfParse;
    const data = await fn(buffer, { max: 300 });
    return { text: data.text, pageCount: data.numpages };
  }

  if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    ext === 'docx'
  ) {
    const mammoth = await import('mammoth');
    const result = await mammoth.extractRawText({ buffer });
    return { text: result.value };
  }

  if (mimeType === 'text/plain' || ext === 'txt') {
    return { text: buffer.toString('utf-8') };
  }

  throw new Error(`Unsupported file type: ${mimeType || ext}`);
}
