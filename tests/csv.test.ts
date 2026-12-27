import { describe, expect, it } from "vitest";
import {
  csvToJson,
  isFormulaRisk,
  jsonRowsToCsv,
  parseCsv,
} from "../packages/csv/src";

describe("@privy-tools/csv", () => {
  it("parses RFC 4180 quoted fields, escaped quotes, embedded newlines, and Unicode", () => {
    const csv =
      'name,note,city\r\n"Alice","line 1\n""quoted""","കൊച്ചി"\r\n"Bob","a, b","Delhi"';
    const res = parseCsv(csv);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.headers).toEqual(["name", "note", "city"]);
    expect(res.rows[1]).toEqual(["Alice", 'line 1\n"quoted"', "കൊച്ചി"]);
    expect(res.rows[2]).toEqual(["Bob", "a, b", "Delhi"]);
    expect(res.stats.rows).toBe(2);
    expect(res.stats.columns).toBe(3);
  });

  it("strips leading BOM and warns on ragged rows and duplicate headers", () => {
    const csv = "\uFEFFid,id\n1,2\n3";
    const res = csvToJson(csv, { indent: 0 });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.output).toBe('[{"id":"1","id_2":"2"},{"id":"3","id_2":""}]');
    const codes = res.warnings.map((w) => w.code);
    expect(codes).toContain("BOM_STRIPPED");
    expect(codes).toContain("DUPLICATE_HEADER");
    expect(codes).toContain("ROW_LENGTH_MISMATCH");
  });

  it("preserves leading zeros and huge integer strings when converting CSV to JSON", () => {
    const csv = "zip,bigId,balance\n00701,90071992547409931234567890,-42.50";
    const res = csvToJson(csv, { indent: 0 });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.output).toBe(
      '[{"zip":"00701","bigId":"90071992547409931234567890","balance":"-42.50"}]',
    );
    expect(res.stats.formulaRisks).toBe(0);
  });

  it("detects formula-injection risks while allowing plain negative numbers", () => {
    expect(isFormulaRisk("=SUM(A1:A2)")).toBe(true);
    expect(isFormulaRisk("+cmd|' /C calc'!A0")).toBe(true);
    expect(isFormulaRisk("@HYPERLINK(\"x\")")).toBe(true);
    expect(isFormulaRisk("-cmd")).toBe(true);
    expect(isFormulaRisk("-42.5")).toBe(false);
    expect(isFormulaRisk("+100")).toBe(false);
    expect(isFormulaRisk("hello")).toBe(false);
  });

  it("serializes JSON rows to CSV and neutralizes formula cells when requested", () => {
    const res = jsonRowsToCsv(
      [
        { name: "Alice", note: "hello, world", amount: "-10" },
        { name: "Bob", note: "=SUM(A1:A2)", amount: "20" },
      ],
      { neutralizeFormulas: true },
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.output).toBe(
      'name,note,amount\nAlice,"hello, world",-10\nBob,\'=SUM(A1:A2),20',
    );
    expect(res.neutralizedCount).toBe(1);
    expect(res.stats.formulaRisks).toBe(1);
  });

  it("reports unclosed and unexpected quotes with line and column", () => {
    const unclosed = 'a,b\n"hello';
    const r1 = parseCsv(unclosed);
    expect(r1.ok).toBe(false);
    if (!r1.ok) {
      expect(r1.error.code).toBe("UNCLOSED_QUOTE");
      expect(r1.error.line).toBe(2);
      expect(r1.error.column).toBe(1);
    }

    const unexpected = 'a,b\nfoo"bar,baz';
    const r2 = parseCsv(unexpected);
    expect(r2.ok).toBe(false);
    if (!r2.ok) {
      expect(r2.error.code).toBe("UNEXPECTED_QUOTE");
      expect(r2.error.line).toBe(2);
      expect(r2.error.column).toBe(4);
    }
  });

  it("supports custom delimiters and enforces maxRows/maxColumns", () => {
    const semi = "a;b\n1;2";
    const r = parseCsv(semi, { delimiter: ";" });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.rows[1]).toEqual(["1", "2"]);

    const tooMany = "a\n1\n2\n3\n4";
    const rLimit = parseCsv(tooMany, { maxRows: 2 });
    expect(rLimit.ok).toBe(false);
    if (!rLimit.ok) expect(rLimit.error.code).toBe("MAX_ROWS_EXCEEDED");
  });
});
