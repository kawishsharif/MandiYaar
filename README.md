# MandiYaar front-end

Monorepo following the Front-End Developer Guide v1.2 (one React Native app, role-based login).

| Path | What |
|---|---|
| `packages/shared` | Tokens (`tokens.json` → CSS vars + TS theme), EN/UR translations, validation, cutoff rules, auth contract + **dev-only mock API** |
| `apps/web` | Next.js: landing page L1, sign-in, role home stub (website W1–W9 next) |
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

## Open items
- Figma assets (logo, hero illustration, icons) could not be downloaded in the build sandbox; placeholders are used. Drop exports into `apps/web/public/img` and swap in `Logo.tsx` / the `.scene` block.
- Urdu copy is a first draft and needs native review (keys are stable).
- Dark-mode `band` colours are a guess; confirm against the Figma dark frames.
- Mock auth must be replaced by the real API client (`AuthApi` in `packages/shared/src/auth.ts`).

## Status by area
| Area | State |
|---|---|
| Landing L1, sign-in, tokens, EN/UR RTL, dark | Built and browser-tested |
| Website W3–W8 | Built and browser-tested end to end (EN/UR, desktop/phone) |
| Admin A1–A25 | Built (config-driven tables, dialogs, role menus); browser-tested. Several screens are generic tables, not bespoke layouts |
| App: client, mandi, driver | Built; typechecks and bundles for Android; **not run on a device/emulator** |
| Offline queue | Unit-tested (ordered, local-first, never loses entries); SQLite adapter and NetInfo sync untested on device |
| Not built yet | AI voice bot UI (C21/M7/D12), Storybook, push notifications (FCM), admin bespoke layouts/charts, live map tiles, real API, Figma pixel pass, icons (Material Symbols), splash/C1 language screen, sign-up forms (L3/C3–C5/W9), mandi M3/M6/M8-M14 and driver D2-D3/D6-D16 extras |

## Figma pass status (app)
Rebuilt against the frames (English, light): client C1-C13, C16-C20 and sign-up C3-C5; mandi M1-M6 + settings; driver D1-D8, D9 profile.
Still to do: C14/C15/C21/C22, Urdu/dark checks of every screen, all empty/error/offline/permission variants, D10-D16, the website and the admin panel pass,
and real Figma assets (logo, photos, illustrations, Material Symbols). The driver "Location shared with admin" bar is not built (needs expo-location and a backend).

Website: W2 login, W3-W8 client site and W9 sign-up rebuilt to the frames (tables, 3-column order page). Admin: Figma shell, dashboard, daily pricing and payments queue rebuilt; the other admin sections are still generic role-filtered tables.

- Admin Figma pass: Clients (A6) + profile (A7), Orders (A8), Buying plan (A9), Dispatch (A11, tap-to-assign instead of drag) and Users and approvals (A16) now follow the frames. Still config tables: Products, Mandi cash, Complaints, Stock, Staff, AI logs, Reports, Payment accounts.

- Admin Figma pass complete for A3 Products, A10 Mandi cash, A12 Live map (placeholder map, no tiles), A14 Complaints, A15 Stock, A17 Staff, A19 AI logs, A20-A23 Reports (tabs, sample figures) and A24 Payment accounts. These screens keep their data in the page for now (not the mock store). Not yet done: admin dialogs P1-P8 as separate frames, 1920 variants, A3b/A3c variants beyond the add/remove flow.

- App Figma pass: C14 Standing order edit, C15/C15b Report a problem, C21 Order by voice (stages: start, listening, making, draft, not understood; transcript is a labelled SAMPLE until a speech service is connected, user always confirms), C22 Awaiting payment (screen built, not yet reachable from a real household flow). Demo data now has one past delivered order (ORD-0042).

- App state screens: reusable full-screen StateScreen now used for login blocks (C2b wrong PIN, C2c too many tries, C2d blocked, pending, rejected) and S3 offline when placing an order. Other Figma state variants (C17b-d, C15c-e, C9x, S1/S2/S4) still show as in-screen banners/cards.

- Urdu + dark pass (client app, 360 px, Chromium): login, home, catalog, orders (upcoming/past), order detail, report a problem, khata, profile, standing orders list + edit, voice order and login-block state checked in Urdu (RTL) and dark; no layout breaks or page errors found. Not yet checked in Urdu/dark: cart, pay, notifications, bills, mandi and driver screens, website, admin (admin is English only by design). Urdu copy is a draft needing native review.

- Urdu + dark sweep 2: client catalog, product sheet, cart, pay, mandi (buy list, cash, history, profile) and driver (run, history, profile) checked in Urdu and dark. Fixed driver run showing English 'kg' in Urdu. Notifications, bills, signup and the website in Urdu/dark are still unchecked.

- Urdu + dark sweep 3: app notifications, bills, sign-up and website (landing, login, sign up, order, orders, khata/pay, standing) checked in Urdu and dark. Fixed English-only notification text and the English 'phone to be supplied' placeholder in Urdu. Mock data should send message keys, not English text (notifications now do).
