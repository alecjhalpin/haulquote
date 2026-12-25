# Working on Haulworth

iPhone app that prices junk removal jobs. Expo SDK 58, Expo Router, TypeScript. No server, no account, no tracking.

- `src/core` is plain TypeScript with no React: prices, jobs, quotes, reports. Every rule about money lives here and has a test.
- `src/store` keeps the data. Anything read back from disk goes through `schema.ts`, so a bad record can't stop the app.
- `src/iap` is the App Store side of Pro. `src/lib` wraps phone features, and each `.web.ts` twin exists so the screens can be tested in a browser.
- `src/app` holds the screens. `src/ui` holds the shared pieces.
- There is no `ios/` folder on purpose. `npx expo prebuild -p ios` makes it from `app.json`.

Expo changes a lot between versions. Read https://docs.expo.dev/versions/v58.0.0/ before using one of its APIs.

Before you push:

```
npm run typecheck && npm test
EXPO_PUBLIC_DEMO=1 npx expo export -p web --output-dir dist-web --clear
node tests/screens/run.cjs dist-web screen-results
```

`EXPO_PUBLIC_DEMO=1` adds sample jobs and a fake shop. Never set it for a release. Both workflows fail if sample jobs end up in release code.

Rules that are easy to break:

- A saved job keeps the rates it was priced with. Changing Setup must not change old quotes.
- Changing a signed job clears its signature.
- Deleting a quote doesn't give a free one back.
- The privacy page and the App Store privacy answers say nothing leaves the phone. Adding analytics, ads or a server breaks that promise, so change those first.
