import { describe, expect, it } from "vitest";
import {
  formatJson,
  minifyJson,
  parseJson,
  validateJson,
} from "../packages/json/src";

describe("@privy-tools/json", () => {
  it("preserves arbitrary-precision integers, high-precision decimals, exponents, and -0", () => {
    const input =
      '{"big":90071992547409931234567890,"negBig":-9007199254740993,"dec":1.23456789012345678901,"zeros":1.500,"exp":1e500,"tiny":1e-500,"negZero":-0}';
    const formatted = formatJson(input, { indent: 2 });
    expect(formatted.ok).toBe(true);
    if (!formatted.ok) return;
    expect(formatted.output).toContain('"big": 90071992547409931234567890');
    expect(formatted.output).toContain('"negBig": -9007199254740993');
    expect(formatted.output).toContain('"dec": 1.23456789012345678901');
    expect(formatted.output).toContain('"zeros": 1.500');
    expect(formatted.output).toContain('"exp": 1e500');
    expect(formatted.output).toContain('"tiny": 1e-500');
    expect(formatted.output).toContain('"negZero": -0');
    expect(formatted.stats.numbers).toBe(7);
    expect(formatted.stats.largeNumbers).toBe(5);
  });

  it("formats with spaces, tabs, and stable key sorting", () => {
    const input = '{"z":1,"a":2,"m":[{"b":true,"a":null}]}';
    const res = formatJson(input, { indent: 4, sortKeys: true });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.output).toBe(
      [
        "{",
        '    "a": 2,',
        '    "m": [',
        "        {",
        '            "a": null,',
        '            "b": true',
        "        }",
        "    ],",
        '    "z": 1',
        "}",
      ].join("\n"),
    );

    const tabbed = formatJson('{"a":1}', { indent: "\t", trailingNewline: true });
    expect(tabbed.ok).toBe(true);
    if (!tabbed.ok) return;
    expect(tabbed.output).toBe('{\n\t"a": 1\n}\n');
  });

  it("minifies without losing escapes or Unicode", () => {
    const input = '{\n  "msg": "നമസ്കാരം 🌍 \\u0041",\n  "n": 9007199254740993\n}';
    const res = minifyJson(input);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.output).toBe(
      '{"msg":"നമസ്കാരം 🌍 \\u0041","n":9007199254740993}',
    );
  });

  it("reports accurate line, column, offset, and excerpt for syntax errors", () => {
    const trailingComma = '{\n  "a": 1,\n}';
    const r1 = validateJson(trailingComma);
    expect(r1.ok).toBe(false);
    if (!r1.ok) {
      expect(r1.error.code).toBe("TRAILING_COMMA");
      expect(r1.error.line).toBe(3);
      expect(r1.error.column).toBe(1);
      expect(r1.error.excerpt).toContain("}");
    }

    const crlf = '{\r\n  "a": 1\r\n  "b": 2\r\n}';
    const r2 = validateJson(crlf);
    expect(r2.ok).toBe(false);
    if (!r2.ok) {
      expect(r2.error.code).toBe("EXPECTED_COMMA_OR_END");
      expect(r2.error.line).toBe(3);
      expect(r2.error.column).toBe(3);
    }

    const badEscape = '{"k": "bad\\x20escape"}';
    const r3 = validateJson(badEscape);
    expect(r3.ok).toBe(false);
    if (!r3.ok) {
      expect(r3.error.code).toBe("INVALID_ESCAPE");
      expect(r3.error.line).toBe(1);
      expect(r3.error.column).toBe(11);
    }
  });

  it("rejects strict RFC 8259 violations", () => {
    expect(validateJson("").ok).toBe(false);
    expect(validateJson("\uFEFF{}").ok).toBe(false);
    expect(validateJson("{'a': 1}").ok).toBe(false);
    expect(validateJson("{a: 1}").ok).toBe(false);
    expect(validateJson("[1,]").ok).toBe(false);
    expect(validateJson("01").ok).toBe(false);
    expect(validateJson("+1").ok).toBe(false);
    expect(validateJson(".5").ok).toBe(false);
    expect(validateJson("1.").ok).toBe(false);
    expect(validateJson("1e").ok).toBe(false);
    expect(validateJson("NaN").ok).toBe(false);
    expect(validateJson("Infinity").ok).toBe(false);
    expect(validateJson("// comment\n{}").ok).toBe(false);
    expect(validateJson('{"a":1} trailing').ok).toBe(false);
    expect(validateJson('"line\nbreak"').ok).toBe(false);
    expect(validateJson('"\\u12G4"').ok).toBe(false);
    expect(validateJson(null as unknown as string).ok).toBe(false);
  });

  it("warns on duplicate object keys and preserves relative order when sorting", () => {
    const res = formatJson('{"b":1,"a":2,"a":3}', { indent: 0, sortKeys: true });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.output).toBe('{"a":2,"a":3,"b":1}');
    expect(res.warnings).toHaveLength(1);
    expect(res.warnings[0]).toMatchObject({
      code: "DUPLICATE_KEY",
      key: "a",
      line: 1,
      column: 14,
    });
  });

  it("enforces maxLength and maxDepth limits safely", () => {
    const deep = "[".repeat(40) + "]".repeat(40);
    const rDepth = parseJson(deep, { maxDepth: 20 });
    expect(rDepth.ok).toBe(false);
    if (!rDepth.ok) {
      expect(rDepth.error.code).toBe("MAX_DEPTH_EXCEEDED");
    }

    const rLen = parseJson("123456", { maxLength: 5 });
    expect(rLen.ok).toBe(false);
    if (!rLen.ok) {
      expect(rLen.error.code).toBe("MAX_LENGTH_EXCEEDED");
    }
  });

  it("computes accurate stats across nested structures", () => {
    const res = validateJson('{"a":[1,true,false,null,"x"],"b":{}}');
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.stats).toMatchObject({
      maxDepth: 2,
      objects: 2,
      arrays: 1,
      keys: 2,
      strings: 1,
      numbers: 1,
      booleans: 2,
      nulls: 1,
      largeNumbers: 0,
    });
  });
});
