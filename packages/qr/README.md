# @privy-tools/qr

Typed QR code SVG and Wi-Fi payload utilities with strict input validation and
bounds checking, built on the MIT-licensed [`qrcode`](https://www.npmjs.com/package/qrcode)
library.

## Usage

```ts
import { buildWifiPayload, generateQrSvg } from "@privy-tools/qr";

const res = await generateQrSvg("https://privy-tools.web.app", {
  errorCorrectionLevel: "M",
  width: 320,
  margin: 2,
  darkColor: "#123f34",
  lightColor: "#ffffff",
});

const wifi = buildWifiPayload({ ssid: "Home", password: "secret", security: "WPA" });
```

## License

MIT
