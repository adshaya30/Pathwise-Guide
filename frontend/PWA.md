# PathWise Progressive Web App

PathWise uses the same Next.js frontend, backend and authentication as the website. No new backend, database or package dependency is required.

## Install

- Android: open the HTTPS website in Chrome and use **Install PathWise App**, or the browser menu.
- iOS: open the site in Safari, tap Share, then Add to Home Screen.
- Desktop: supported browsers expose an install prompt or browser menu. The in-app button appears when the browser offers a prompt.
- Existing standalone installations hide the install button.

## Verify the production build

Run `npm ci`, `npm run build` and `npm start`. Open localhost or a deployed HTTPS URL. Check the manifest, service worker and Cache Storage in Chromium DevTools. Verify the home-screen installation on a real Android/iOS device. Dev mode intentionally does not register the service worker.

`node --test tests/pwa-worker.test.cjs` checks worker fetch policy. The existing Playwright CI job also exercises the served manifest, icons, service worker and offline navigation.

## Privacy / offline scope

Only the static public offline screen is stored by the service worker. Authenticated page HTML, API responses, chat history, student data and credentials are never added to its Cache Storage. API requests and non-navigation requests bypass it. No push notifications, automatic background data sync or full offline course data are included. Online application behavior is unchanged. When updating the public offline screen, increment the worker cache version. Keep the service worker at the root and revalidation enabled.

The icons reuse PathWise's existing graduation-cap artwork. The PWA's current teal theme matches the production palette.
