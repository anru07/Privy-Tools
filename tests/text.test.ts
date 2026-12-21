import { expect, it } from "vitest";
import { countText } from "../packages/text/src";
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
