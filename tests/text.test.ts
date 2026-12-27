import { describe, expect, it } from "vitest";
import { cleanupText, countText, diffLines } from "../packages/text/src";

describe("countText", () => {
  it("handles empty input", () =>
    expect(Object.values(countText(""))).toEqual([0, 0, 0, 0, 0, 0]));
  it("handles Malayalam", () => expect(countText("മല മലയാളം").words).toBe(2));
  it("counts mixed line endings", () =>
    expect(countText("a\r\nb\rc\n")).toMatchObject({
      lines: 4,
      characters: 6,
      nonSpace: 3,
      bytes: 7,
    }));
  it("preserves combining marks", () =>
    expect(countText("e\u0301")).toMatchObject({
      characters: 1,
      codePoints: 2,
      bytes: 3,
    }));
  it("combines emoji", () =>
    expect(countText("👍🏽")).toEqual({
      words: 0,
      characters: 1,
      codePoints: 2,
      bytes: 8,
      lines: 1,
      nonSpace: 1,
    }));
  it("excludes whitespace", () =>
    expect(countText(" \t\u00a0").nonSpace).toBe(0));
  it("rejects nonstrings", () =>
    expect(() => countText(null as unknown as string)).toThrow(TypeError));
  it("counts literal markup", () => expect(countText("<a>").characters).toBe(3));
});

describe("cleanupText", () => {
  it("normalizes line endings, trims lines, collapses blank lines, and deduplicates", () => {
    const input = "\r\n  alpha  \r\n\r\n\r\nalpha\n  beta  \n";
    const res = cleanupText(input, {
      normalizeLineEndings: true,
      trimLines: true,
      collapseBlankLines: true,
      deduplicateLines: true,
      trimOuter: true,
    });
    expect(res.output).toBe("alpha\n\nbeta");
    expect(res.stats.removedDuplicates).toBe(1);
    expect(res.stats.changed).toBe(true);
  });

  it("collapses internal spaces while preserving indentation when trimLines is false", () => {
    const res = cleanupText("    a   b\t\tc", {
      trimLines: false,
      collapseSpaces: true,
      trimOuter: false,
    });
    expect(res.output).toBe("    a b c");
  });

  it("supports case-insensitive deduplication, empty-line removal, and sorting", () => {
    const res = cleanupText("Banana\n\napple\nAPPLE\ncherry", {
      removeEmptyLines: true,
      deduplicateLines: true,
      caseSensitive: false,
      sortLines: "asc",
    });
    expect(res.output).toBe("Banana\napple\ncherry");
    expect(res.stats.removedDuplicates).toBe(1);
  });

  it("handles empty input and rejects non-strings", () => {
    expect(cleanupText("").output).toBe("");
    expect(() => cleanupText(42 as unknown as string)).toThrow(TypeError);
  });
});

describe("diffLines", () => {
  it("computes added, removed, and unchanged lines accurately", () => {
    const res = diffLines("alpha\nbeta\ngamma", "alpha\nbeta 2\ngamma\ndelta");
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.stats).toEqual({
      added: 2,
      removed: 1,
      unchanged: 2,
      totalLines: 5,
    });
    expect(res.unified).toContain("- beta");
    expect(res.unified).toContain("+ beta 2");
    expect(res.unified).toContain("+ delta");
  });

  it("supports ignoreCase, ignoreWhitespace, CRLF, and Unicode", () => {
    const res = diffLines("  Hello\r\nനമസ്കാരം", "hello\nനമസ്കാരം", {
      ignoreCase: true,
      ignoreWhitespace: true,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.stats.added).toBe(0);
    expect(res.stats.removed).toBe(0);
    expect(res.stats.unchanged).toBe(2);
  });

  it("handles identical and empty inputs cleanly", () => {
    const empty = diffLines("", "");
    expect(empty.ok).toBe(true);
    if (empty.ok) expect(empty.stats.totalLines).toBe(0);
  });

  it("enforces maxLines boundary", () => {
    const big = "line\n".repeat(100);
    const res = diffLines(big, big, { maxLines: 50 });
    expect(res.ok).toBe(false);
  });
});
