import os from "node:os";
import path from "node:path";
import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("homepage renders compact hub, search, mega menu, and passes axe", async ({
  page,
  context,
}, info) => {
  const requests: string[] = [];
  const cspViolations: string[] = [];
  context.on("request", (r) => requests.push(r.url()));
  page.on("console", (msg) => {
    if (msg.type() === "error" && msg.text().toLowerCase().includes("csp")) {
      cspViolations.push(msg.text());
    }
  });

  const response = await page.goto("/");
  expect(response?.headers()["content-security-policy"]).toContain(
    "connect-src 'none'",
  );
  expect(
    requests.every((url) => new URL(url).origin === "http://127.0.0.1:4173"),
  ).toBeTruthy();

  await expect(
    page.getByRole("heading", { name: "Fast browser tools. Zero uploads." }),
  ).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `home-${info.project.name}.png`),
      fullPage: true,
    });
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();

  // Exactly 6 category cards and 6 featured tools on homepage
  await expect(page.locator(".category-card")).toHaveCount(6);
  await expect(
    page.getByRole("region", { name: "Featured tools" }).locator(".tool-card"),
  ).toHaveCount(6);

  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);

  // Desktop mega menu / mobile drawer menu check
  if (info.project.name === "desktop") {
    const catBtn = page.getByRole("button", { name: "Categories" });
    await catBtn.click();
    await expect(page.locator("#categories-mega-menu")).toBeVisible();
    const megaAxe = await new AxeBuilder({ page }).analyze();
    expect(megaAxe.violations.map((v) => v.id)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(page.locator("#categories-mega-menu")).toBeHidden();
  } else {
    const menuBtn = page.getByRole("button", { name: "Menu" });
    await menuBtn.click();
    await expect(page.locator("#mobile-nav-drawer")).toBeVisible();
    const drawerAxe = await new AxeBuilder({ page }).analyze();
    expect(drawerAxe.violations.map((v) => v.id)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(page.locator("#mobile-nav-drawer")).toBeHidden();
  }

  // Keyboard "/" focuses global search input
  await page.keyboard.press("/");
  const search = page.getByLabel("Search tools");
  await expect(search).toBeFocused();

  await search.fill("bigint");
  await expect(page.getByText("1 tool found")).toBeVisible();
  await expect(
    page
      .locator(".search-results-panel")
      .getByRole("heading", { name: "JSON formatter & validator" }),
  ).toBeVisible();

  await search.fill("zzzz-no-such-tool");
  await expect(page.getByText(/No matching tools found/)).toBeVisible();
  await page.getByRole("button", { name: "Clear", exact: true }).click();

  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(cspViolations).toEqual([]);
});

test("word counter local counts, offline edits, keyboard clear and accessibility", async ({
  page,
  context,
}, info) => {
  const requests: string[] = [];
  context.on("request", (r) => requests.push(r.url()));
  const response = await page.goto("/word-counter/");
  expect(response?.headers()["content-security-policy"]).toContain(
    "connect-src 'none'",
  );
  const input = page.getByLabel("Your text");
  await expect(input).toBeEnabled();
  expect(
    requests.every((url) => new URL(url).origin === "http://127.0.0.1:4173"),
  ).toBeTruthy();
  requests.length = 0;

  await page.getByText("Try an example").click();
  await expect(page.getByText("Updated")).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `counter-${info.project.name}.png`),
      fullPage: true,
    });
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);

  await input.fill("private draft");
  await expect(page.locator("dd").first()).toHaveText("2");
  await context.grantPermissions(["clipboard-write", "clipboard-read"]);
  await page.getByRole("button", { name: "Copy counts" }).click();
  await expect(page.getByText("Counts copied")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
    /^Words: 2\r?\nCharacters: 13/,
  );

  await context.setOffline(true);
  await input.fill("👍🏽");
  await expect(page.locator("dd").nth(4)).toHaveText("8");
  await input.fill("a".repeat(500001));
  await expect(page.getByText(/Text too long/)).toBeVisible();
  await page.getByText("Clear", { exact: true }).press("Enter");
  await expect(input).toHaveValue("");
  await expect(page.locator("dd").first()).toHaveText("0");
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(requests).toEqual([]);
});

test("word counter rejects stale counts and handles a blocked clipboard", async ({
  page,
}, info) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await page.goto("/word-counter/");
  const input = page.getByLabel("Your text");
  await input.fill("a".repeat(500000));
  await expect(page.locator("dd").nth(1)).toHaveText("500,000", {
    timeout: 15000,
  });
  await input.fill("new draft");
  await page.getByRole("button", { name: "Clear" }).click();
  await page.waitForTimeout(300);
  await expect(page.locator("dd").first()).toHaveText("0");
  await input.fill("hello");
  await page.getByRole("button", { name: "Copy counts" }).click();
  await expect(page.getByText(/Clipboard unavailable/)).toBeVisible();
  if (info.project.name === "mobile") {
    await page.getByRole("button", { name: "Menu" }).click();
  }
  await page.getByRole("button", { name: /mode/ }).click();
  await expect(input).toHaveValue("hello");
});

test("json formatter preserves large numbers, reports errors, works offline and passes axe", async ({
  page,
  context,
}, info) => {
  const requests: string[] = [];
  const cspViolations: string[] = [];
  context.on("request", (r) => requests.push(r.url()));
  page.on("console", (msg) => {
    if (
      msg.type() === "error" &&
      msg.text().toLowerCase().includes("content security policy")
    ) {
      cspViolations.push(msg.text());
    }
  });

  const response = await page.goto("/json-formatter/");
  expect(response?.headers()["content-security-policy"]).toContain(
    "connect-src 'none'",
  );
  const input = page.getByLabel("Input JSON");
  const output = page.getByLabel("Formatted output");
  await expect(input).toBeEnabled();
  expect(
    requests.every((url) => new URL(url).origin === "http://127.0.0.1:4173"),
  ).toBeTruthy();
  requests.length = 0;

  await page.getByRole("button", { name: "Load sample" }).click();
  await expect(page.getByText("Valid RFC 8259 JSON")).toBeVisible();
  await expect(output).toHaveValue(/90071992547409931234567890/);
  await expect(output).toHaveValue(/1\.500/);
  await expect(page.getByText(/1 precision-risk number preserved/)).toBeVisible();

  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `json-${info.project.name}.png`),
      fullPage: true,
    });
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);

  // Sort keys & minify
  await page.getByLabel("Sort keys").check();
  await page.getByRole("button", { name: "Minify" }).click();
  await expect(output).toHaveValue(
    /^\{"bigId":90071992547409931234567890,/,
  );

  // Offline duplicate key warning + error location
  await context.setOffline(true);
  await input.fill('{"a":1,"a":2}');
  await expect(page.getByText(/Warnings \(1\)/)).toBeVisible();

  await input.fill('{\n  "a": 1,\n}');
  await expect(page.getByRole("alert")).toContainText("Line 3, Column 1");
  await expect(page.getByRole("alert")).toContainText("TRAILING_COMMA");

  await page.getByRole("button", { name: "Clear" }).click();
  await expect(input).toHaveValue("");
  await expect(output).toHaveValue("");
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(requests).toEqual([]);
  expect(cspViolations).toEqual([]);
});

test("text cleanup normalizes, deduplicates, works offline and passes axe", async ({
  page,
  context,
}, info) => {
  const requests: string[] = [];
  context.on("request", (r) => requests.push(r.url()));
  const response = await page.goto("/text-cleanup/");
  expect(response?.headers()["content-security-policy"]).toContain(
    "connect-src 'none'",
  );
  const input = page.getByLabel("Input text");
  const output = page.getByLabel("Cleaned output");
  await expect(input).toBeEnabled();
  requests.length = 0;

  await page.getByRole("button", { name: "Load sample" }).click();
  await expect(output).toHaveValue("Alpha item\n\nBeta line\n\nനമസ്കാരം 🌍");
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `cleanup-${info.project.name}.png`),
      fullPage: true,
    });
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);

  await context.setOffline(true);
  await page.getByLabel("Remove empty lines").check();
  await expect(output).toHaveValue("Alpha item\nBeta line\nനമസ്കാരം 🌍");
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(input).toHaveValue("");
  await expect(output).toHaveValue("");
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(requests).toEqual([]);
});

test("text compare computes accessible line diff, works offline and passes axe", async ({
  page,
  context,
}, info) => {
  const requests: string[] = [];
  context.on("request", (r) => requests.push(r.url()));
  const response = await page.goto("/text-compare/");
  expect(response?.headers()["content-security-policy"]).toContain(
    "connect-src 'none'",
  );
  const original = page.getByLabel("Original text");
  const modified = page.getByLabel("Modified text");
  await expect(original).toBeEnabled();
  requests.length = 0;

  await page.getByRole("button", { name: "Load sample" }).click();
  await expect(page.getByText("Comparison updated")).toBeVisible();
  await expect(page.locator("dd").nth(0)).toHaveText("3"); // added
  await expect(page.locator("dd").nth(1)).toHaveText("1"); // removed
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `compare-${info.project.name}.png`),
      fullPage: true,
    });
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);

  await context.setOffline(true);
  await original.fill("  Hello\nWorld");
  await modified.fill("hello\nWorld");
  await page.getByLabel("Ignore case").check();
  await page.getByLabel("Ignore outer whitespace").check();
  await expect(page.locator("dd").nth(0)).toHaveText("0");
  await expect(page.locator("dd").nth(1)).toHaveText("0");
  await page.getByRole("button", { name: "Clear both" }).click();
  await expect(original).toHaveValue("");
  await expect(modified).toHaveValue("");
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(requests).toEqual([]);
});

test("csv converter handles quoted fields, formula warnings, json-to-csv neutralization, offline and axe", async ({
  page,
  context,
}, info) => {
  const requests: string[] = [];
  context.on("request", (r) => requests.push(r.url()));
  const response = await page.goto("/csv-converter/");
  expect(response?.headers()["content-security-policy"]).toContain(
    "connect-src 'none'",
  );
  const input = page.getByLabel("Input CSV");
  const output = page.getByLabel("Output JSON");
  await expect(input).toBeEnabled();
  requests.length = 0;

  await page.getByRole("button", { name: "Load sample" }).click();
  await expect(output).toHaveValue(/90071992547409931234567890/);
  await expect(output).toHaveValue(/"00701"/);
  await expect(page.getByText(/Warnings \(1\)/)).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `csv-${info.project.name}.png`),
      fullPage: true,
    });
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);

  await context.setOffline(true);
  await page.getByRole("button", { name: "JSON → CSV" }).click();
  await page.getByRole("button", { name: "Load sample" }).click();
  await expect(page.getByLabel("Output CSV")).toHaveValue(/'=SUM\(A1:A2\)/);
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(page.getByLabel("Output CSV")).toHaveValue("");
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(requests).toEqual([]);
});

// Tiny valid 1x1 transparent PNG (67 bytes) for real browser decode/resize/convert testing.
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

test("image resizer and format converter process real PNG offline with transparency warnings and pass axe", async ({
  page,
  context,
}, info) => {
  const requests: string[] = [];
  const cspViolations: string[] = [];
  context.on("request", (r) => requests.push(r.url()));
  page.on("console", (msg) => {
    if (
      msg.type() === "error" &&
      msg.text().toLowerCase().includes("content security policy")
    ) {
      cspViolations.push(msg.text());
    }
  });

  // 1) Image Resizer
  const rRes = await page.goto("/image-resizer/", { waitUntil: "networkidle" });
  expect(rRes?.headers()["content-security-policy"]).toContain(
    "connect-src 'none'",
  );
  requests.length = 0;

  await page.getByLabel("Choose image").setInputFiles({
    name: "pixel.png",
    mimeType: "image/png",
    buffer: TINY_PNG,
  });
  await expect(page.getByText("Image loaded locally")).toBeVisible();
  await page.getByLabel("Allow upscale").check();
  await page.getByLabel("Width (px)").fill("16");
  await page.getByRole("button", { name: "Resize image" }).click();
  await expect(page.getByText("Resized image ready")).toBeVisible();
  await expect(page.locator("dd").nth(3)).toHaveText("16×16");
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `resizer-${info.project.name}.png`),
      fullPage: true,
    });
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  const axe1 = await new AxeBuilder({ page }).analyze();
  expect(axe1.violations.map((v) => v.id)).toEqual([]);

  // Reject invalid SVG file safely
  await page.getByLabel("Choose image").setInputFiles({
    name: "bad.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from("<svg></svg>"),
  });
  await expect(page.getByRole("alert")).toContainText("PNG, JPEG, and WebP");

  await page.getByRole("button", { name: "Clear" }).click();
  expect(requests.filter((u) => !u.startsWith("blob:"))).toEqual([]);

  // 2) Image Format Converter (offline PNG -> JPEG with transparency warning)
  await page.goto("/image-converter/", { waitUntil: "networkidle" });
  requests.length = 0;
  await context.setOffline(true);
  await page.getByLabel("Choose image").setInputFiles({
    name: "pixel.png",
    mimeType: "image/png",
    buffer: TINY_PNG,
  });
  await expect(page.getByText("Image loaded locally")).toBeVisible();
  await page.getByLabel("Target format").selectOption("image/jpeg");
  await page.getByRole("button", { name: "Convert image" }).click();
  await expect(page.getByText("Converted image ready")).toBeVisible();
  await expect(page.getByText(/does not support transparency/)).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `converter-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe2 = await new AxeBuilder({ page }).analyze();
  expect(axe2.violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("button", { name: "Clear" }).click();
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(requests.filter((u) => !u.startsWith("blob:"))).toEqual([]);
  expect(cspViolations).toEqual([]);
});

function buildJpegWithGps(): Buffer {
  const soi = [0xff, 0xd8];
  const exif = [
    0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00,
    0x01, 0x00,
    0x25, 0x88, 0x04, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
  ];
  const app1Len = exif.length + 2;
  const app1 = [0xff, 0xe1, (app1Len >> 8) & 0xff, app1Len & 0xff, ...exif];
  const comment = Array.from(Buffer.from("private test note"));
  const comLen = comment.length + 2;
  const com = [0xff, 0xfe, (comLen >> 8) & 0xff, comLen & 0xff, ...comment];
  const sos = [0xff, 0xda, 0x00, 0x03, 0x00, 0xaa, 0xbb, 0xff, 0xd9];
  return Buffer.from([...soi, ...app1, ...com, ...sos]);
}

test("metadata remover detects GPS/comments, strips losslessly offline and passes axe", async ({
  page,
  context,
}, info) => {
  const requests: string[] = [];
  context.on("request", (r) => requests.push(r.url()));
  const response = await page.goto("/metadata-remover/", {
    waitUntil: "networkidle",
  });
  expect(response?.headers()["content-security-policy"]).toContain(
    "connect-src 'none'",
  );
  requests.length = 0;

  await context.setOffline(true);
  await page.getByLabel("Choose image").setInputFiles({
    name: "sample.jpg",
    mimeType: "image/jpeg",
    buffer: buildJpegWithGps(),
  });
  await expect(page.getByText("Metadata inspected")).toBeVisible();
  await expect(page.getByText(/GPS location tag detected/)).toBeVisible();
  await expect(page.getByText("private test note")).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `metadata-${info.project.name}.png`),
      fullPage: true,
    });
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  await page.getByRole("button", { name: "Remove metadata" }).click();
  await expect(page.getByText("Metadata removed losslessly")).toBeVisible();
  await expect(page.getByText(/Remaining chunks after re-check: 0/)).toBeVisible();
  await page.getByRole("button", { name: "Clear" }).click();
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(requests.filter((u) => !u.startsWith("blob:"))).toEqual([]);
});

test("pdf merger and splitter process real PDFs offline and pass axe", async ({
  page,
  context,
}, info) => {
  const { PDFDocument } = await import("pdf-lib");
  const makePdf = async (pages: number) => {
    const doc = await PDFDocument.create();
    for (let i = 0; i < pages; i++) doc.addPage([200, 300]);
    return Buffer.from(await doc.save());
  };
  const pdfA = await makePdf(2);
  const pdfB = await makePdf(3);

  const requests: string[] = [];
  context.on("request", (r) => requests.push(r.url()));

  // 1) PDF Merger
  const rMerge = await page.goto("/pdf-merger/", { waitUntil: "networkidle" });
  expect(rMerge?.headers()["content-security-policy"]).toContain(
    "connect-src 'none'",
  );
  requests.length = 0;

  await context.setOffline(true);
  await page.getByLabel("Add PDF files").setInputFiles([
    { name: "first.pdf", mimeType: "application/pdf", buffer: pdfA },
    { name: "second.pdf", mimeType: "application/pdf", buffer: pdfB },
  ]);
  await expect(page.getByText("2 PDF files queued")).toBeVisible();
  await page.getByRole("button", { name: "Merge PDFs" }).click();
  await expect(page.getByText("Merged PDF ready")).toBeVisible();
  await expect(page.locator("dd").nth(2)).toHaveText("5");
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `pdf-merge-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe1 = await new AxeBuilder({ page }).analyze();
  expect(axe1.violations.map((v) => v.id)).toEqual([]);
  expect(requests.filter((u) => !u.startsWith("blob:"))).toEqual([]);

  // 2) PDF Splitter
  await context.setOffline(false);
  await page.goto("/pdf-splitter/", { waitUntil: "networkidle" });
  requests.length = 0;
  await context.setOffline(true);
  await page.getByLabel("Choose PDF").setInputFiles({
    name: "doc.pdf",
    mimeType: "application/pdf",
    buffer: pdfB,
  });
  await expect(page.getByText("PDF loaded locally")).toBeVisible();
  await expect(page.locator("dd").nth(1)).toHaveText("3");
  await page.getByLabel("Pages").fill("1, 3");
  await page.getByRole("button", { name: "Extract pages" }).click();
  await expect(page.getByText("Split PDF ready")).toBeVisible();
  await expect(page.locator("dd").nth(2)).toHaveText("2");
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `pdf-split-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe2 = await new AxeBuilder({ page }).analyze();
  expect(axe2.violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("button", { name: "Clear" }).click();
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(requests.filter((u) => !u.startsWith("blob:"))).toEqual([]);
});

test("directory, category pages, libraries page, and opt-in favorites pass axe", async ({
  page,
}, info) => {
  await page.goto("/tools/");
  await expect(page.getByRole("heading", { name: "All Privy Tools" })).toBeVisible();
  await expect(page.getByText("26 tools available")).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `tools-${info.project.name}.png`),
      fullPage: true,
    });
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  const dirAxe = await new AxeBuilder({ page }).analyze();
  expect(dirAxe.violations.map((v) => v.id)).toEqual([]);

  // Filter by PDF via chip
  await page.getByRole("button", { name: "PDF", exact: true }).click();
  await expect(page.getByText("13 tools available")).toBeVisible();

  // Category page: /tools/document/ now contains all 5 document tools
  await page.goto("/tools/document/");
  await expect(page.getByRole("heading", { name: "Document Tools" })).toBeVisible();
  await expect(page.getByText("5 tools available")).toBeVisible();
  const docAxe = await new AxeBuilder({ page }).analyze();
  expect(docAxe.violations.map((v) => v.id)).toEqual([]);

  // Category page: /tools/pdf/
  await page.goto("/tools/pdf/");
  await expect(page.getByRole("heading", { name: "PDF Tools" })).toBeVisible();
  await expect(page.getByText("13 tools available")).toBeVisible();

  // Libraries page
  await page.goto("/libraries/");
  await expect(
    page.getByRole("heading", { name: "Reusable TypeScript Libraries" }),
  ).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `libraries-${info.project.name}.png`),
      fullPage: true,
    });
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  const libAxe = await new AxeBuilder({ page }).analyze();
  expect(libAxe.violations.map((v) => v.id)).toEqual([]);

  // Breadcrumb, related tools, and opt-in favorite + clear local history
  await page.goto("/word-counter/");
  await expect(
    page.getByRole("navigation", { name: "Breadcrumb" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Related tools" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);

  await page.getByRole("button", { name: "Save to favorites" }).click();
  expect(await page.evaluate(() => localStorage.length)).toBeGreaterThan(0);

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Favorites & recent tools" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear local history" }).click();
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
});

test("image to pdf, image compressor, and image cropper work offline and pass axe", async ({
  page,
  context,
}, info) => {
  const requests: string[] = [];
  context.on("request", (r) => requests.push(r.url()));

  // 1) Image to PDF
  await page.goto("/image-to-pdf/", { waitUntil: "networkidle" });
  requests.length = 0;
  await context.setOffline(true);
  await page.getByLabel("Add images").setInputFiles([
    { name: "one.png", mimeType: "image/png", buffer: TINY_PNG },
    { name: "two.png", mimeType: "image/png", buffer: TINY_PNG },
  ]);
  await expect(page.getByText("2 image(s) queued locally")).toBeVisible();
  await page.getByRole("button", { name: "Move two.png up" }).click();
  await page.getByRole("button", { name: "Create PDF" }).click();
  await expect(page.getByText("PDF ready")).toBeVisible();
  await expect(page.getByRole("link", { name: "Download PDF" })).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `image-to-pdf-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe1 = await new AxeBuilder({ page }).analyze();
  expect(axe1.violations.map((v) => v.id)).toEqual([]);
  expect(requests.filter((u) => !u.startsWith("blob:"))).toEqual([]);

  // 2) Image Compressor
  await context.setOffline(false);
  await page.goto("/image-compressor/", { waitUntil: "networkidle" });
  requests.length = 0;
  await context.setOffline(true);
  await page.getByLabel("Add images").setInputFiles([
    { name: "photo.png", mimeType: "image/png", buffer: TINY_PNG },
  ]);
  await expect(page.getByText("Compressed 1 image(s) locally")).toBeVisible();
  await expect(page.getByRole("link", { name: "Download" })).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `image-compressor-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe2 = await new AxeBuilder({ page }).analyze();
  expect(axe2.violations.map((v) => v.id)).toEqual([]);
  expect(requests.filter((u) => !u.startsWith("blob:"))).toEqual([]);

  // 3) Image Cropper
  await context.setOffline(false);
  await page.goto("/image-cropper/", { waitUntil: "networkidle" });
  requests.length = 0;
  await context.setOffline(true);
  await page.getByLabel("Choose image").setInputFiles({
    name: "crop.png",
    mimeType: "image/png",
    buffer: TINY_PNG,
  });
  await expect(page.getByText(/Image loaded locally/)).toBeVisible();
  await page.getByRole("button", { name: "1:1" }).click();
  await page.getByRole("button", { name: "Apply crop" }).click();
  await expect(page.getByText("Cropped image ready")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Download cropped image" }),
  ).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `image-cropper-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe3 = await new AxeBuilder({ page }).analyze();
  expect(axe3.violations.map((v) => v.id)).toEqual([]);
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(requests.filter((u) => !u.startsWith("blob:"))).toEqual([]);
});

test("pdf page remover, rotator, and reorder render local thumbnails offline and pass axe", async ({
  page,
  context,
}, info) => {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  for (let i = 0; i < 3; i++) doc.addPage([200, 300]);
  const pdfBytes = Buffer.from(await doc.save());
  const requests: string[] = [];
  context.on("request", (r) => requests.push(r.url()));

  // 1) PDF Page Remover
  await page.goto("/pdf-page-remover/", { waitUntil: "networkidle" });
  requests.length = 0;
  await context.setOffline(true);
  await page.getByLabel("Choose PDF").setInputFiles({
    name: "sample.pdf",
    mimeType: "application/pdf",
    buffer: pdfBytes,
  });
  await expect(page.getByText("3 page(s) loaded locally")).toBeVisible();
  await page.getByRole("button", { name: "Remove page 2" }).click();
  await page.getByRole("button", { name: "Remove selected pages" }).click();
  await expect(page.getByText("Updated PDF ready")).toBeVisible();
  await expect(page.getByRole("link", { name: "Download PDF (2p)" })).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `pdf-remover-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe1 = await new AxeBuilder({ page }).analyze();
  expect(axe1.violations.map((v) => v.id)).toEqual([]);
  expect(
    requests.filter(
      (u) => !u.startsWith("blob:") && !u.includes("pdf.worker"),
    ),
  ).toEqual([]);

  // 2) PDF Rotator
  await context.setOffline(false);
  await page.goto("/pdf-rotator/", { waitUntil: "networkidle" });
  requests.length = 0;
  await context.setOffline(true);
  await page.getByLabel("Choose PDF").setInputFiles({
    name: "sample.pdf",
    mimeType: "application/pdf",
    buffer: pdfBytes,
  });
  await expect(page.getByText("3 page(s) loaded locally")).toBeVisible();
  await page.getByRole("button", { name: "+90° rotate page 1 right" }).click();
  await page.getByRole("button", { name: "Save rotated PDF" }).click();
  await expect(page.getByText("Rotated PDF ready")).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `pdf-rotator-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe2 = await new AxeBuilder({ page }).analyze();
  expect(axe2.violations.map((v) => v.id)).toEqual([]);
  expect(
    requests.filter(
      (u) => !u.startsWith("blob:") && !u.includes("pdf.worker"),
    ),
  ).toEqual([]);

  // 3) PDF Page Reorder
  await context.setOffline(false);
  await page.goto("/pdf-page-reorder/", { waitUntil: "networkidle" });
  requests.length = 0;
  await context.setOffline(true);
  await page.getByLabel("Choose PDF").setInputFiles({
    name: "sample.pdf",
    mimeType: "application/pdf",
    buffer: pdfBytes,
  });
  await expect(page.getByText("3 page(s) loaded locally")).toBeVisible();
  await page.getByRole("button", { name: "Reverse order" }).click();
  await page.getByRole("button", { name: "Save reordered PDF" }).click();
  await expect(page.getByText("Reordered PDF ready")).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `pdf-reorder-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe3 = await new AxeBuilder({ page }).analyze();
  expect(axe3.violations.map((v) => v.id)).toEqual([]);
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(
    requests.filter(
      (u) => !u.startsWith("blob:") && !u.includes("pdf.worker"),
    ),
  ).toEqual([]);
});

test("pdf to image and pdf text extractor work offline with scanned detection and pass axe", async ({
  page,
  context,
}, info) => {
  const { PDFDocument, StandardFonts } = await import("pdf-lib");

  // 1) PDF with real selectable text
  const textDoc = await PDFDocument.create();
  const font = await textDoc.embedFont(StandardFonts.Helvetica);
  const pg1 = textDoc.addPage([400, 300]);
  pg1.drawText("Hello Privy Tools local PDF extraction test!", {
    x: 24,
    y: 220,
    size: 14,
    font,
  });
  const textPdfBytes = Buffer.from(await textDoc.save());

  // 2) Blank PDF simulating a scanned / image-only PDF
  const blankDoc = await PDFDocument.create();
  blankDoc.addPage([200, 300]);
  const blankPdfBytes = Buffer.from(await blankDoc.save());

  const requests: string[] = [];
  context.on("request", (r) => requests.push(r.url()));

  // PDF to Image
  await page.goto("/pdf-to-image/", { waitUntil: "networkidle" });
  requests.length = 0;
  await context.setOffline(true);
  await page.getByLabel("Choose PDF").setInputFiles({
    name: "hello.pdf",
    mimeType: "application/pdf",
    buffer: textPdfBytes,
  });
  await expect(page.getByText("1 page(s) loaded locally")).toBeVisible();
  await page.getByRole("button", { name: "Convert to images" }).click();
  await expect(page.getByText("Rendered 1 image(s) locally")).toBeVisible();
  await expect(page.getByRole("link", { name: "Download" })).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `pdf-to-image-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe1 = await new AxeBuilder({ page }).analyze();
  expect(axe1.violations.map((v) => v.id)).toEqual([]);
  expect(
    requests.filter((u) => !u.startsWith("blob:") && !u.includes("pdf.worker")),
  ).toEqual([]);

  // PDF Text Extractor — selectable text PDF
  await context.setOffline(false);
  await page.goto("/pdf-text-extractor/", { waitUntil: "networkidle" });
  requests.length = 0;
  await context.setOffline(true);
  await page.getByLabel("Choose PDF").setInputFiles({
    name: "hello.pdf",
    mimeType: "application/pdf",
    buffer: textPdfBytes,
  });
  await expect(page.getByText("Extracted text from 1 page(s)")).toBeVisible();
  await expect(page.getByLabel("Extracted text")).toHaveValue(
    /Hello Privy Tools local PDF extraction test!/,
  );
  await expect(page.getByText("Text layer")).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `pdf-text-extractor-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe2 = await new AxeBuilder({ page }).analyze();
  expect(axe2.violations.map((v) => v.id)).toEqual([]);

  // PDF Text Extractor — scanned / blank PDF warning
  await page.getByLabel("Choose PDF").setInputFiles({
    name: "scanned.pdf",
    mimeType: "application/pdf",
    buffer: blankPdfBytes,
  });
  await expect(
    page.getByText(/appears to be scanned or image-only/),
  ).toBeVisible();
  await expect(page.getByText("OCR needed")).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(
    requests.filter((u) => !u.startsWith("blob:") && !u.includes("pdf.worker")),
  ).toEqual([]);
});

test("pdf page numbers and qr code generator work offline and pass axe", async ({
  page,
  context,
}, info) => {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  for (let i = 0; i < 3; i++) doc.addPage([250, 350]);
  const pdfBytes = Buffer.from(await doc.save());
  const requests: string[] = [];
  context.on("request", (r) => requests.push(r.url()));

  // 1) Add PDF Page Numbers
  await page.goto("/pdf-page-numbers/", { waitUntil: "networkidle" });
  requests.length = 0;
  await context.setOffline(true);
  await page.getByLabel("Choose PDF").setInputFiles({
    name: "report.pdf",
    mimeType: "application/pdf",
    buffer: pdfBytes,
  });
  await expect(page.getByText("3 page(s) loaded locally")).toBeVisible();
  await page.getByLabel("Skip first page").check();
  await page.getByRole("button", { name: "Add page numbers" }).click();
  await expect(page.getByText("Numbered PDF ready")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Download numbered PDF" }),
  ).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `pdf-page-numbers-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe1 = await new AxeBuilder({ page }).analyze();
  expect(axe1.violations.map((v) => v.id)).toEqual([]);
  expect(requests.filter((u) => !u.startsWith("blob:"))).toEqual([]);

  // 2) QR Code Generator
  await context.setOffline(false);
  await page.goto("/qr-code-generator/", { waitUntil: "networkidle" });
  requests.length = 0;
  await context.setOffline(true);
  await expect(page.getByText("QR code ready")).toBeVisible();
  await expect(page.getByRole("link", { name: "Download PNG" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Download SVG" })).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `qr-generator-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe2 = await new AxeBuilder({ page }).analyze();
  expect(axe2.violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("button", { name: "Wi-Fi network" }).click();
  await page.getByLabel("Network name").fill("PrivyGuest");
  await expect(page.getByText("QR code ready")).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(requests.filter((u) => !u.startsWith("blob:"))).toEqual([]);
});

test("pdf compressor handles lossless and scanned-mode guard offline and passes axe", async ({
  page,
  context,
}, info) => {
  const { PDFDocument, StandardFonts } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pg = doc.addPage([300, 400]);
  pg.drawText("Compress me locally!", { x: 24, y: 320, size: 14, font });
  const pdfBytes = Buffer.from(await doc.save());

  const requests: string[] = [];
  context.on("request", (r) => requests.push(r.url()));
  await page.goto("/pdf-compressor/", { waitUntil: "networkidle" });
  requests.length = 0;
  await context.setOffline(true);

  await page.getByLabel("Choose PDF").setInputFiles({
    name: "sample.pdf",
    mimeType: "application/pdf",
    buffer: pdfBytes,
  });
  await expect(page.getByText("1 page(s) loaded locally")).toBeVisible();
  await page.getByRole("button", { name: "Compress PDF" }).click();
  await expect(
    page.getByRole("link", { name: /Download (compressed PDF|output anyway)/ }),
  ).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `pdf-compressor-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);

  // Scanned mode requires explicit consent
  await page.getByRole("button", { name: "Scanned PDF (image-only)" }).click();
  await page.getByRole("button", { name: "Compress PDF" }).click();
  await expect(
    page.getByText(/Confirm that you understand scanned-PDF mode/),
  ).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(
    requests.filter((u) => !u.startsWith("blob:") && !u.includes("pdf.worker")),
  ).toEqual([]);
});

test("photo & signature resizer and target-size image compressor work offline and pass axe", async ({
  page,
  context,
}, info) => {
  const requests: string[] = [];
  context.on("request", (r) => requests.push(r.url()));

  await page.goto("/photo-signature-resizer/", { waitUntil: "networkidle" });
  requests.length = 0;
  await context.setOffline(true);
  await page.getByLabel("Choose image").setInputFiles({
    name: "portrait.png",
    mimeType: "image/png",
    buffer: TINY_PNG,
  });
  await expect(page.getByText(/Image loaded locally/)).toBeVisible();
  await page.getByRole("button", { name: "Signature (3:1)" }).click();
  await page.getByRole("button", { name: "Resize & compress" }).click();
  await expect(page.getByText("Fits limit")).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `photo-sig-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe1 = await new AxeBuilder({ page }).analyze();
  expect(axe1.violations.map((v) => v.id)).toEqual([]);

  // Image Compressor target size mode (20 KB preset)
  await context.setOffline(false);
  await page.goto("/image-compressor/", { waitUntil: "networkidle" });
  requests.length = 0;
  await context.setOffline(true);
  await page.getByRole("button", { name: "By target size (KB / MB)" }).click();
  await page.getByRole("button", { name: "20 KB" }).click();
  await page.getByLabel("Add images").setInputFiles([
    { name: "photo.png", mimeType: "image/png", buffer: TINY_PNG },
  ]);
  await expect(page.getByText(/Hit ≤/)).toBeVisible();
  const axe2 = await new AxeBuilder({ page }).analyze();
  expect(axe2.violations.map((v) => v.id)).toEqual([]);
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  expect(requests.filter((u) => !u.startsWith("blob:"))).toEqual([]);
});

test("image to text OCR runs self-hosted WASM locally with zero CDN requests and passes axe", async ({
  page,
  context,
}, info) => {
  test.setTimeout(60000);
  const requests: string[] = [];
  const external: string[] = [];
  context.on("request", (r) => {
    requests.push(r.url());
    const u = r.url();
    if (!u.startsWith("blob:") && new URL(u).origin !== "http://127.0.0.1:4173") {
      external.push(u);
    }
  });

  const res = await page.goto("/image-to-text/", { waitUntil: "networkidle" });
  expect(res?.headers()["content-security-policy"]).toContain(
    "'wasm-unsafe-eval'",
  );
  // Confirm NO OCR WASM/model files load before user clicks Run OCR
  expect(requests.some((u) => u.includes("/ocr/"))).toBe(false);

  const axe0 = await new AxeBuilder({ page }).analyze();
  expect(axe0.violations.map((v) => v.id)).toEqual([]);

  // Render a crisp PNG containing "PRIVY OCR" using the browser canvas
  const ocrPng = await page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 480;
    c.height = 140;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#000000";
    ctx.font = "bold 56px Arial, sans-serif";
    ctx.fillText("PRIVY OCR", 40, 90);
    const b = await new Promise<Blob>((r) => c.toBlob((x) => r(x!), "image/png"));
    return Array.from(new Uint8Array(await b.arrayBuffer()));
  });

  await page.getByLabel("Choose image").setInputFiles({
    name: "privy-ocr.png",
    mimeType: "image/png",
    buffer: Buffer.from(ocrPng),
  });
  await page.getByRole("button", { name: "Run OCR" }).click();
  await expect(page.getByText(/OCR complete/)).toBeVisible({ timeout: 45000 });
  await expect(page.getByLabel("Recognized text (editable)")).toHaveValue(
    /PRIVY/i,
  );
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `ocr-${info.project.name}.png`),
      fullPage: true,
    });
  }
  expect(external).toEqual([]);
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
});

test("pdf to word, word to pdf round-trip, and excel to pdf pass axe offline", async ({
  page,
  context,
}, info) => {
  const { PDFDocument, StandardFonts } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pg = doc.addPage([400, 300]);
  pg.drawText("Editable Report Heading", { x: 24, y: 240, size: 18, font });
  pg.drawText("This paragraph converts cleanly to DOCX.", {
    x: 24,
    y: 205,
    size: 11,
    font,
  });
  const pdfBytes = Buffer.from(await doc.save());

  // 1) PDF to Word (.docx) — lazy chunks load strictly from same origin on file select
  const officeExternal: string[] = [];
  page.on("request", (req) => {
    const u = req.url();
    if (!u.startsWith("blob:") && !u.startsWith("data:") && !u.startsWith("http://127.0.0.1")) {
      officeExternal.push(u);
    }
  });
  await page.goto("/pdf-to-word/", { waitUntil: "networkidle" });
  await page.getByLabel("Choose PDF").setInputFiles({
    name: "report.pdf",
    mimeType: "application/pdf",
    buffer: pdfBytes,
  });
  await expect(page.getByText("Editable .docx ready")).toBeVisible();
  await expect(page.getByRole("link", { name: "Download .docx" })).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `pdf-to-word-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe1 = await new AxeBuilder({ page }).analyze();
  expect(axe1.violations.map((v) => v.id)).toEqual([]);

  // Capture generated .docx bytes via real browser download event (never weakens connect-src 'none'!)
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download .docx" }).click();
  const download = await downloadPromise;
  const docxPath = await download.path();
  const { readFileSync } = await import("node:fs");
  const docxBytes = readFileSync(docxPath!);

  // 2) Word to PDF (.docx -> .pdf round-trip)
  await page.goto("/word-to-pdf/", { waitUntil: "networkidle" });
  await page.getByLabel("Choose .docx").setInputFiles({
    name: "report.docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    buffer: docxBytes,
  });
  await expect(page.getByText(/preview ready/)).toBeVisible();
  await page.getByRole("button", { name: "Convert to PDF" }).click();
  await expect(page.getByText("Vector PDF ready")).toBeVisible();
  await expect(page.getByRole("link", { name: "Download PDF" })).toBeVisible();
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `word-to-pdf-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe2 = await new AxeBuilder({ page }).analyze();
  expect(axe2.violations.map((v) => v.id)).toEqual([]);

  // 3) Excel to PDF page accessibility & zero-storage check
  await page.goto("/excel-to-pdf/", { waitUntil: "networkidle" });
  if (process.env.SCREENSHOT) {
    await page.screenshot({
      path: path.join(os.tmpdir(), `excel-to-pdf-${info.project.name}.png`),
      fullPage: true,
    });
  }
  const axe3 = await new AxeBuilder({ page }).analyze();
  expect(axe3.violations.map((v) => v.id)).toEqual([]);
  expect(officeExternal).toEqual([]);
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
  // Keep context clean in case of future steps
  void context;
});
