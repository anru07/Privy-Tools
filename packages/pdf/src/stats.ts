export interface PdfCompressionStats {
  originalBytes: number;
  compressedBytes: number;
  savedBytes: number;
  savedPercent: number;
  smaller: boolean;
}

/** Computes exact byte and percentage delta between original and compressed PDFs. */
export function computePdfCompressionStats(
  originalBytes: number,
  compressedBytes: number,
): PdfCompressionStats {
  const orig = Number.isFinite(originalBytes) && originalBytes > 0 ? originalBytes : 0;
  const comp =
    Number.isFinite(compressedBytes) && compressedBytes >= 0 ? compressedBytes : 0;
  const savedBytes = orig - comp;
  const savedPercent = orig > 0 ? (savedBytes / orig) * 100 : 0;
  return {
    originalBytes: orig,
    compressedBytes: comp,
    savedBytes,
    savedPercent,
    smaller: comp < orig,
  };
}
