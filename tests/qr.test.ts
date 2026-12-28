import { describe, expect, it } from "vitest";
import { buildWifiPayload, generateQrSvg, isHexColor } from "../packages/qr/src";

describe("@privy-tools/qr", () => {
  it("generates valid SVG QR codes and rejects empty, oversized, or invalid-color input", async () => {
    const res = await generateQrSvg("https://privy-tools.web.app", {
      errorCorrectionLevel: "M",
      width: 256,
      margin: 2,
      darkColor: "#123f34",
      lightColor: "#ffffff",
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.svg).toContain("<svg");
      expect(res.svg).toContain("</svg>");
    }

    expect((await generateQrSvg("")).ok).toBe(false);
    expect((await generateQrSvg("a".repeat(3000))).ok).toBe(false);
    expect((await generateQrSvg("hi", { darkColor: "red" })).ok).toBe(false);
    expect(isHexColor("#123f34")).toBe(true);
    expect(isHexColor("not-hex")).toBe(false);
  });

  it("formats and escapes Wi-Fi QR payloads properly", () => {
    expect(
      buildWifiPayload({ ssid: "My;Home:Net", password: "a\\b", security: "WPA" }),
    ).toBe("WIFI:T:WPA;S:My\\;Home\\:Net;P:a\\\\b;H:false;;");
    expect(buildWifiPayload({ ssid: "Guest", security: "nopass" })).toBe(
      "WIFI:T:nopass;S:Guest;P:;H:false;;",
    );
  });
});
