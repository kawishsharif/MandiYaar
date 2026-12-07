# MandiYaar front-end

Monorepo following the Front-End Developer Guide v1.2 (one React Native app, role-based login).

| Path | What |
|---|---|
| `packages/shared` | Tokens (`tokens.json` → CSS vars + TS theme), EN/UR translations, validation, cutoff rules, auth contract + **dev-only mock API** |
| `apps/web` | Next.js: landing page L1, sign-in, role home stub (website W1–W9 next) |
| `apps/app` | Expo / React Native: one app. Login (C2) → role navigator (client / mandi / driver), lazy-loaded |

```bash
npm install          # also generates tokens
npm run web          # http://localhost:3000
npm run app          # Expo dev server
npm run typecheck
```

Demo logins (PIN `1234`): `03000000001` client · `…02` mandi · `…03` driver · `…04` admin · `…05` pending · `…06` rejected · `…07` blocked.
Set `NEXT_PUBLIC_SUPPORT_PHONE` for the support number (later: from admin settings A25).

## Open items
- Figma assets (logo, hero illustration, icons) could not be downloaded in the build sandbox; placeholders are used. Drop exports into `apps/web/public/img` and swap in `Logo.tsx` / the `.scene` block.
- Urdu copy is a first draft and needs native review (keys are stable).
- Dark-mode `band` colours are a guess; confirm against the Figma dark frames.
- Mock auth must be replaced by the real API client (`AuthApi` in `packages/shared/src/auth.ts`).
