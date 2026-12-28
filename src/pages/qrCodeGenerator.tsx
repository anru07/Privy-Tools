import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import {
  buildWifiPayload,
  generateQrSvg,
  type QrErrorCorrection,
} from "../../packages/qr/src";
import { Layout } from "../components/Layout";

type InputMode = "text" | "wifi";

export function QrCodeGeneratorPage() {
  const [mode, setMode] = useState<InputMode>("text");
  const [text, setText] = useState("https://privy-tools.web.app");
  const [wifiSsid, setWifiSsid] = useState("");
  const [wifiPassword, setWifiPassword] = useState("");
  const [wifiSecurity, setWifiSecurity] = useState<"WPA" | "WEP" | "nopass">("WPA");
  const [wifiHidden, setWifiHidden] = useState(false);

  const [level, setLevel] = useState<QrErrorCorrection>("M");
  const [size, setSize] = useState(320);
  const [margin, setMargin] = useState(2);
  const [darkColor, setDarkColor] = useState("#123f34");
  const [lightColor, setLightColor] = useState("#ffffff");

  const [status, setStatus] = useState("Ready — generated locally in your tab");
  const [error, setError] = useState("");
  const [svgUrl, setSvgUrl] = useState<string>();
  const [pngUrl, setPngUrl] = useState<string>();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const svgUrlRef = useRef<string | undefined>(undefined);
  const pngUrlRef = useRef<string | undefined>(undefined);

  const payload =
    mode === "text"
      ? text
      : wifiSsid.trim()
        ? buildWifiPayload({
            ssid: wifiSsid,
            password: wifiPassword,
            security: wifiSecurity,
            hidden: wifiHidden,
          })
        : "";

  function revokeUrls() {
    if (svgUrlRef.current) URL.revokeObjectURL(svgUrlRef.current);
    if (pngUrlRef.current) URL.revokeObjectURL(pngUrlRef.current);
    svgUrlRef.current = undefined;
    pngUrlRef.current = undefined;
  }

  useEffect(() => {
    const onPageHide = () => revokeUrls();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      revokeUrls();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function render() {
      revokeUrls();
      setSvgUrl(undefined);
      setPngUrl(undefined);
      setError("");
      if (!payload) {
        setStatus("Enter text, URL, or Wi-Fi details");
        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext("2d");
          ctx?.clearRect(0, 0, canvas.width, canvas.height);
        }
        return;
      }

      const svgRes = await generateQrSvg(payload, {
        errorCorrectionLevel: level,
        width: size,
        margin,
        darkColor,
        lightColor,
      });
      if (cancelled) return;
      if (!svgRes.ok) {
        setError(svgRes.message);
        setStatus("Could not generate QR code");
        return;
      }

      const svgBlob = new Blob([svgRes.svg], { type: "image/svg+xml;charset=utf-8" });
      const nextSvgUrl = URL.createObjectURL(svgBlob);
      svgUrlRef.current = nextSvgUrl;
      setSvgUrl(nextSvgUrl);

      const canvas = canvasRef.current;
      if (canvas) {
        try {
          await QRCode.toCanvas(canvas, payload, {
            errorCorrectionLevel: level,
            width: size,
            margin,
            color: { dark: darkColor, light: lightColor },
          });
          if (cancelled) return;
          canvas.toBlob((blob) => {
            if (cancelled || !blob) return;
            const nextPngUrl = URL.createObjectURL(blob);
            pngUrlRef.current = nextPngUrl;
            setPngUrl(nextPngUrl);
          }, "image/png");
        } catch {
          if (!cancelled) {
            setError("Could not render PNG preview.");
          }
        }
      }
      setStatus("QR code ready");
    }
    void render();
    return () => {
      cancelled = true;
    };
  }, [payload, level, size, margin, darkColor, lightColor]);

  function clearAll() {
    setText("");
    setWifiSsid("");
    setWifiPassword("");
    setError("");
    revokeUrls();
    setSvgUrl(undefined);
    setPngUrl(undefined);
    setStatus("Cleared");
  }

  return (
    <Layout current="qr-code-generator" toolId="qr-code-generator">
      <p className="tag">LOCAL QR GENERATOR</p>
      <h1>QR code generator</h1>
      <p className="subtitle">
        Create crisp QR codes for URLs, plain text, and Wi-Fi networks directly
        inside your browser. Download lossless SVG or PNG files — zero uploads,
        zero tracking.
      </p>

      <div className="grid">
        <section className="editor-panel" aria-label="QR code input">
          <div className="row">
            <span className="section-label">Content</span>
            <span className="status-text" role="status">
              {status}
            </span>
          </div>

          <div className="chip-row chip-row-spaced" role="group" aria-label="QR content type">
            <button
              type="button"
              className="chip"
              aria-pressed={mode === "text"}
              onClick={() => setMode("text")}
            >
              URL / Text
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={mode === "wifi"}
              onClick={() => setMode("wifi")}
            >
              Wi-Fi network
            </button>
          </div>

          {mode === "text" ? (
            <>
              <label className="field-label mt-4" htmlFor="qr-text">
                URL or text
              </label>
              <textarea
                id="qr-text"
                className="code-area"
                value={text}
                onChange={(e) => setText(e.currentTarget.value)}
                placeholder="https://example.org or any plain text"
              />
            </>
          ) : (
            <div className="options-grid mt-4">
              <label className="inline-field">
                <span>Network name</span>
                <input
                  type="text"
                  className="search-input"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.currentTarget.value)}
                  placeholder="My Wi-Fi"
                />
              </label>
              <label className="inline-field">
                <span>Security</span>
                <select
                  value={wifiSecurity}
                  onChange={(e) =>
                    setWifiSecurity(
                      e.currentTarget.value as "WPA" | "WEP" | "nopass",
                    )
                  }
                >
                  <option value="WPA">WPA / WPA2 / WPA3</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">None (open)</option>
                </select>
              </label>
              {wifiSecurity !== "nopass" && (
                <label className="inline-field">
                  <span>Password</span>
                  <input
                    type="text"
                    className="search-input"
                    value={wifiPassword}
                    onChange={(e) => setWifiPassword(e.currentTarget.value)}
                    placeholder="Wi-Fi password"
                    autoComplete="off"
                  />
                </label>
              )}
              <label className="inline-checkbox">
                <input
                  type="checkbox"
                  checked={wifiHidden}
                  onChange={(e) => setWifiHidden(e.currentTarget.checked)}
                />
                <span>Hidden network</span>
              </label>
            </div>
          )}

          <div className="options-grid mt-4">
            <label className="inline-field">
              <span>Error correction</span>
              <select
                value={level}
                onChange={(e) =>
                  setLevel(e.currentTarget.value as QrErrorCorrection)
                }
              >
                <option value="L">L (7% recovery)</option>
                <option value="M">M (15% recovery)</option>
                <option value="Q">Q (25% recovery)</option>
                <option value="H">H (30% recovery)</option>
              </select>
            </label>
            <label className="inline-field">
              <span>Size (px)</span>
              <input
                type="number"
                className="num-input"
                min={128}
                max={1024}
                step={32}
                value={size}
                onChange={(e) => {
                  const v = Number(e.currentTarget.value);
                  setSize(Number.isFinite(v) ? Math.max(128, Math.min(1024, v)) : 320);
                }}
              />
            </label>
            <label className="inline-field">
              <span>Margin (modules)</span>
              <input
                type="number"
                className="num-input"
                min={0}
                max={12}
                value={margin}
                onChange={(e) => {
                  const v = Number(e.currentTarget.value);
                  setMargin(Number.isFinite(v) ? Math.max(0, Math.min(12, v)) : 2);
                }}
              />
            </label>
            <label className="inline-field">
              <span>Foreground</span>
              <input
                type="color"
                value={darkColor}
                onChange={(e) => setDarkColor(e.currentTarget.value)}
              />
            </label>
            <label className="inline-field">
              <span>Background</span>
              <input
                type="color"
                value={lightColor}
                onChange={(e) => setLightColor(e.currentTarget.value)}
              />
            </label>
          </div>

          {error && (
            <div className="callout callout-error" role="alert">
              {error}
            </div>
          )}

          <div className="toolbar mt-4">
            <button type="button" onClick={clearAll}>
              Clear
            </button>
          </div>
        </section>

        <aside className="stats-aside" aria-label="QR preview and download">
          <h2>Preview</h2>
          <div className="crop-stage-wrap">
            <canvas
              ref={canvasRef}
              className="pdf-thumb-img"
              aria-label="Generated QR code preview"
            />
          </div>
          <dl>
            <div>
              <dt>Characters</dt>
              <dd>{payload.length}</dd>
            </div>
            <div>
              <dt>Resolution</dt>
              <dd>{size}×{size}</dd>
            </div>
          </dl>
          <p className="aside-note">
            Generated locally using <code>@privy-tools/qr</code> (MIT{" "}
            <code>qrcode</code>). Never transmitted or logged.
          </p>
          <div className="aside-actions">
            {pngUrl && (
              <a
                className="btn btn-panel-primary"
                href={pngUrl}
                download="privy-qr.png"
              >
                Download PNG
              </a>
            )}
            {svgUrl && (
              <a
                className="btn btn-panel-secondary"
                href={svgUrl}
                download="privy-qr.svg"
              >
                Download SVG
              </a>
            )}
          </div>
        </aside>
      </div>
    </Layout>
  );
}
