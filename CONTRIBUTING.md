# Contributing

Use Node 24. Start with npm ci. For a first contribution, add a synthetic
Unicode fixture and explain what it tests. Discuss large changes in an issue.
Keep browser-independent logic in packages/ and the editor in src/. Document
new network activity, dependencies, licenses and accessibility effects.

```sh
npm run lint
npm run check
npm test
npm run build
npx playwright install chromium
npm run e2e
```

Use CHROMIUM_PATH to override the browser executable. Check keyboard use and
both themes. Include verification results and gaps in the pull request. Use
only invented examples. Follow the [code of conduct](CODE_OF_CONDUCT.md).
