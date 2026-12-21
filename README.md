# Privy Tools

Free browser utilities with reusable TypeScript modules. The first working
preview counts words, grapheme clusters, non-whitespace characters, lines,
UTF-8 bytes and Unicode code points. No account required.

![Counter with English and Malayalam example text](docs/counter.png)

## Try it locally

Use Node.js 24 and npm. From the repository root run:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Choose **Try an example**, then clear
the editor and paste 👍🏽 to see one character, two code points and eight
bytes. Use **Copy counts** to share the summary without the text.
The editor processes up to 500,000 UTF-16 units per draft to bound worker
cost. It reports oversized input without truncation.

## Self-host

Run `npm run build` and serve the contents of dist/ at the origin root over
HTTPS. Use the policies in public/_headers as HTTP response headers. On
servers that ignore this file, configure equivalent headers manually. Use
`npx vite preview` for local testing. A fresh page load needs access to
the host. The loaded counter can keep working offline.

See the [library example](packages/text/README.md), [privacy notes](PRIVACY.md),
[security reporting](SECURITY.md), [contributing guide](CONTRIBUTING.md),
[roadmap](ROADMAP.md) and [verified status](PROJECT_STATUS.md). MIT licensed.
