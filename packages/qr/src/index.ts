import QRCode from "qrcode";

export type QrErrorCorrection = "L" | "M" | "Q" | "H";

export interface QrOptions {
  errorCorrectionLevel?: QrErrorCorrection;
  margin?: number;
  width?: number;
  darkColor?: string;
  lightColor?: string;
}

export type QrSvgResult =
  | { ok: true; svg: string; length: number }
  | { ok: false; code: "EMPTY_INPUT" | "TEXT_TOO_LONG" | "INVALID_COLOR" | "ENCODE_ERROR"; message: string };

const MAX_QR_LENGTH = 2_953;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/** Validates a 6-digit hex color string. */
export function isHexColor(value: string): boolean {
  return HEX_COLOR.test(value.trim());
}

/** Escapes special Wi-Fi QR payload characters (RFC-style backslash escaping). */
function escapeWifiValue(value: string): string {
  return value.replace(/([\\;,:"])/g, "\\$1");
}

/** Formats a standard Wi-Fi network QR payload string. */
export function buildWifiPayload(params: {
  ssid: string;
  password?: string;
  security?: "WPA" | "WEP" | "nopass";
  hidden?: boolean;
}): string {
  const ssid = params.ssid.trim();
  const security = params.security ?? (params.password ? "WPA" : "nopass");
  const pass = security === "nopass" ? "" : params.password ?? "";
  return `WIFI:T:${security};S:${escapeWifiValue(ssid)};P:${escapeWifiValue(pass)};H:${params.hidden ? "true" : "false"};;`;
}

/** Generates a crisp vector SVG QR code string with validation and length bounds. */
export async function generateQrSvg(
  text: string,
  options: QrOptions = {},
): Promise<QrSvgResult> {
  if (typeof text !== "string" || text.length === 0) {
    return {
      ok: false,
      code: "EMPTY_INPUT",
      message: "Enter text or a URL to generate a QR code.",
    };
  }
  if (text.length > MAX_QR_LENGTH) {
    return {
      ok: false,
      code: "TEXT_TOO_LONG",
      message: `Input exceeds the ${MAX_QR_LENGTH}-character QR code limit.`,
    };
  }
  const dark = (options.darkColor ?? "#123f34").trim();
  const light = (options.lightColor ?? "#ffffff").trim();
  if (!isHexColor(dark) || !isHexColor(light)) {
    return {
      ok: false,
      code: "INVALID_COLOR",
      message: "Colors must use 6-digit hex format (e.g. #123f34).",
    };
  }
  const margin = Math.max(0, Math.min(12, Math.round(options.margin ?? 2)));
  const width = Math.max(128, Math.min(1024, Math.round(options.width ?? 320)));
  const level = options.errorCorrectionLevel ?? "M";

  try {
    const svg = await QRCode.toString(text, {
      type: "svg",
      errorCorrectionLevel: level,
      margin,
      width,
      color: { dark, light },
    });
    return { ok: true, svg, length: text.length };
  } catch {
    return {
      ok: false,
      code: "ENCODE_ERROR",
      message: "Could not encode this input into a QR code. Try shortening it or lowering error correction.",
    };
  }
}
