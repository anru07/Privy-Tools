export interface TextStats {
  words: number;
  characters: number;
  codePoints: number;
  bytes: number;
  lines: number;
  nonSpace: number;
}

/** Counts extended grapheme clusters without normalizing line endings. */
export function countText(input: string, locale = "en"): TextStats {
  if (typeof input !== "string") throw new TypeError("Expected a string");
  const result = {
    words: 0,
    characters: 0,
    codePoints: 0,
    bytes: new TextEncoder().encode(input).length,
    lines: input ? 1 : 0,
    nonSpace: 0,
  };
  for (const part of new Intl.Segmenter(locale, {
    granularity: "word",
  }).segment(input)) {
    if (part.isWordLike) result.words++;
  }
  for (const { segment } of new Intl.Segmenter(locale).segment(input)) {
    result.characters++;
    if (!/^\s+$/u.test(segment)) result.nonSpace++;
    if (/^[\r\n\u2028\u2029]/u.test(segment)) result.lines++;
    result.codePoints += Array.from(segment).length;
  }
  return result;
}
