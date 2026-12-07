# MandiYaar front-end

Monorepo following the Front-End Developer Guide v1.2 (one React Native app, role-based login).

| Path | What |
|---|---|
| `packages/shared` | Tokens (`tokens.json` → CSS vars + TS theme), EN/UR translations, validation, cutoff rules, auth contract + **dev-only mock API** |
| `apps/web` | Next.js website: landing, sign-in, sign-up, client order/orders/khata+pay/standing/bills (EN/UR, dark) |
| `apps/admin` | Next.js admin panel (desktop only, min 1280): staff roles, tables with all states, confirm dialogs P1–P8 |
| `apps/app` | Expo / React Native: one app. Login (C2) → role navigator (client / mandi / driver), lazy-loaded |

```bash
npm install          # also generates tokens
npm run web          # http://localhost:3000
npm run app          # Expo dev server
npm run dev -w @mandiyaar/admin   # admin on http://localhost:3001
npm test -w @mandiyaar/shared     # domain rules + offline queue tests
npm run typecheck
```

Demo logins (PIN `1234`): `03000000001` client · `…02` mandi · `…03` driver · `…04` admin · `…05` pending · `…06` rejected · `…07` blocked.
Admin demo logins (PIN `1234`): `03000000010` super admin · `…11` accounts · `…12` dispatcher · `…13` support.
Set `NEXT_PUBLIC_SUPPORT_PHONE` / `EXPO_PUBLIC_SUPPORT_PHONE` for the support number (later: from admin settings A25).

## Status
| Area | State |
|---|---|
| Tokens, EN/UR (RTL), dark mode | Built; checked in Chromium (app 360 px, web 1280 px) |
| Website (landing, login, sign-up, order, orders, khata/pay, standing) | Built to the Figma frames; browser-tested EN/UR, light/dark, desktop/phone |
| Admin panel (A1–A25) | Every section follows its Figma frame (clients + profile, orders, buying plan, dispatch + live-map placeholder, users, products, mandi cash, complaints, stock, staff, AI logs, reports, payment accounts, pricing, payments, dashboard). Data is mock; several screens keep state in the page only |
| App: client (C1–C22) | Built incl. voice order (sample transcript, no speech service), report a problem, standing edit, awaiting payment, full-screen state screens for login blocks, offline order, payment and complaint outcomes |
| App: mandi, driver | Built (buy list, cash, handover, run, pickup, stop, photo, issue, complete); driver location bar and call button not built |
| Verification | `npm run typecheck`, `npm test -w @mandiyaar/shared`, `next build` (web, admin) and `expo export --platform android` all pass. The app has **not** been run on a device or emulator, only as Expo web |
| Urdu / dark checks | Client, mandi, driver app screens and the website checked. Admin is English only |

## Open items (honest list)
- **Images, logo, icons**: Figma asset downloads were blocked here. Placeholders are used. Drop exports into `apps/web/public/img` and swap in `Logo.tsx`, the `.scene` block, `PhotoTile` and `ui/Icon.tsx`.
- **Urdu copy is my draft** and needs native review (keys are stable).
- **No real backend**: all data comes from the dev-only mocks in `packages/shared` (`MockBackend`, `MockAdmin`, `mockAuth`). Replace with the real API client (`AuthApi` in `packages/shared/src/auth.ts`). Mock data should send message keys, not English text.
- **Voice order** shows a labelled sample transcript; no speech service is connected. The user always confirms.
- **Not built**: push notifications (FCM), live map tiles (needs a map vendor), Storybook, sign-up wired to a backend, admin dialogs P1–P8 as separate frames (confirm dialogs exist), 1920 px admin variants, real-device test on a low-end Android.
- Some Figma state frames (cart blocks, empty lists, loading, camera denied) appear as in-screen banners/cards rather than separate screens.
- Dark-mode `band` colours on the website are a guess; confirm against the Figma dark frames.
