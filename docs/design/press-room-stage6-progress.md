# Press Room stage 6 progress

Stage 6 moves every page not yet covered onto the Press Room design system: auth, pricing, legal and info pages, account, billing and admin pages, the new `not-found` / `error` / `loading` states, the shared `ToolFAQ`, and a derived dark-theme dialog backdrop. Stages 1-5 are done; Studio, the Analyzer, tool workspaces, backend and worker are not touched.

## 6.1 Page list (from the app router)

| Route | File | Components used | Needs sign-in |
|---|---|---|---|
| `/login` | `app/(site)/login/page.tsx` | `GoogleLoginButton`, `PolicyConsentDialog`, `PasswordField` | no |
| `/register` | `app/(site)/register/page.tsx` | same | no |
| `/forgot-password`, `/reset-password` | `app/(site)/forgot-password`, `reset-password` | `PasswordField` | no |
| `/verify-email` | `app/(site)/verify-email/page.tsx` | none | no |
| `/subscribe` (and `/pricing`, which re-exports it) | `app/(site)/subscribe/page.tsx` | `PlanButtons`, `PaddleTransactionBridge` | no (free mode redirects to `/tools`) |
| `/about`, `/privacy`, `/terms`, `/cookies`, `/refund`, `/security`, `/acceptable-use`, `/developing-tools` | `app/(site)/<route>/page.tsx` | `ContactCard` | no |
| `/contact` | `components/contact/ContactForm.tsx` | | no |
| `/dashboard`, `/dashboard/settings`, `/dashboard/studio-sessions` | `app/(site)/dashboard/**` | `StudioSessions`, `DashboardAuthGuard` | yes |
| `/billing/complete` (`/billing` renders nothing) | `app/billing/complete/page.tsx` | | no |
| `/admin`, `/admin/content`, `/admin/contact` | `app/(site)/admin/**` | `components/admin/*` | admin |
| any unknown URL, route error, route loading | none exist yet | | |
| shared | `components/SEO/ToolFAQ.tsx`, `components/ui/surfaces.ts` (dialog backdrop), `components/auth/AuthModal.tsx` | | |

`/studio`, `/studio-v2`, `/tools`, `/`, tool pages and `/design` are out of scope (stages 3-5).

## 6.2 Inventory before migration (HEAD)

Counts per file. "tw-named" is the Tailwind bridge-name utilities (`bg-card`, `border-border`, `text-muted-foreground`, `bg-accent`, `text-foreground/90`, ...); "bridge" is the legacy variable names. `inv6.py` is the counting script (regex over the files listed above).

| File | lines | bridge | palette | hex/rgb | gradient | <11px | raw button | native field | tw-named | dark: | tint /N | opacity text |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| app/(site)/about/layout.tsx | 16 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/(site)/about/page.tsx | 334 | 18 | 20 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 12 | 0 |
| app/(site)/acceptable-use/page.tsx | 183 | 21 | 14 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 4 | 0 |
| app/(site)/admin/contact/page.tsx | 29 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/(site)/admin/content/page.tsx | 316 | 9 | 3 | 2 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 0 |
| app/(site)/admin/layout.tsx | 9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/(site)/admin/page.tsx | 826 | 77 | 76 | 13 | 3 | 1 | 11 | 6 | 0 | 0 | 17 | 0 |
| app/(site)/contact/page.tsx | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/(site)/cookies/page.tsx | 245 | 25 | 21 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 8 | 0 |
| app/(site)/dashboard/layout.tsx | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/(site)/dashboard/page.tsx | 385 | 32 | 37 | 0 | 3 | 1 | 1 | 0 | 0 | 0 | 9 | 0 |
| app/(site)/dashboard/settings/page.tsx | 668 | 58 | 43 | 0 | 0 | 0 | 8 | 12 | 0 | 0 | 8 | 0 |
| app/(site)/dashboard/studio-sessions/page.tsx | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/(site)/developing-tools/page.tsx | 116 | 13 | 2 | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 1 | 0 |
| app/(site)/forgot-password/layout.tsx | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/(site)/forgot-password/page.tsx | 89 | 5 | 14 | 0 | 0 | 0 | 1 | 1 | 0 | 1 | 6 | 0 |
| app/(site)/login/layout.tsx | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/(site)/login/page.tsx | 272 | 15 | 20 | 0 | 0 | 0 | 3 | 1 | 0 | 1 | 7 | 0 |
| app/(site)/pricing/layout.tsx | 15 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/(site)/pricing/page.tsx | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/(site)/privacy/page.tsx | 339 | 26 | 8 | 0 | 1 | 0 | 0 | 0 | 71 | 0 | 4 | 0 |
| app/(site)/refund/page.tsx | 230 | 25 | 21 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 8 | 0 |
| app/(site)/register/layout.tsx | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/(site)/register/page.tsx | 366 | 21 | 27 | 0 | 0 | 0 | 3 | 1 | 0 | 0 | 8 | 0 |
| app/(site)/reset-password/layout.tsx | 12 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/(site)/reset-password/page.tsx | 136 | 6 | 16 | 0 | 0 | 0 | 1 | 0 | 0 | 1 | 6 | 0 |
| app/(site)/security/page.tsx | 252 | 22 | 22 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 0 |
| app/(site)/subscribe/layout.tsx | 17 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/(site)/subscribe/page.tsx | 569 | 32 | 57 | 1 | 10 | 2 | 3 | 0 | 0 | 6 | 24 | 0 |
| app/(site)/terms/page.tsx | 406 | 17 | 38 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 18 | 0 |
| app/(site)/verify-email/layout.tsx | 11 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/(site)/verify-email/page.tsx | 118 | 5 | 4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| app/billing/complete/page.tsx | 74 | 3 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| components/SEO/ToolFAQ.tsx | 77 | 4 | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 1 | 0 |
| components/admin/AboutPageContexts.tsx | 368 | 46 | 14 | 0 | 0 | 1 | 8 | 8 | 0 | 0 | 6 | 0 |
| components/admin/ContactCenter.tsx | 1219 | 45 | 87 | 0 | 0 | 0 | 14 | 9 | 0 | 0 | 36 | 0 |
| components/admin/LandingPageContexts.tsx | 57 | 5 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 0 | 0 |
| components/admin/PricingSubscriptionMatrices.tsx | 57 | 5 | 0 | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 0 | 0 |
| components/admin/WorkspaceConfigurations.tsx | 502 | 53 | 19 | 0 | 0 | 3 | 5 | 15 | 0 | 0 | 9 | 0 |
| components/auth/AuthModal.tsx | 313 | 17 | 13 | 0 | 0 | 0 | 4 | 1 | 0 | 1 | 5 | 0 |
| components/auth/GoogleLoginButton.tsx | 79 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/auth/PolicyConsentDialog.tsx | 116 | 10 | 7 | 0 | 0 | 0 | 3 | 1 | 0 | 0 | 3 | 0 |
| components/contact/ContactForm.tsx | 346 | 27 | 32 | 0 | 0 | 0 | 2 | 6 | 0 | 0 | 6 | 0 |
| components/dashboard/DashboardAuthGuard.tsx | 41 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/dashboard/StudioSessions.tsx | 98 | 0 | 0 | 0 | 0 | 0 | 5 | 3 | 0 | 0 | 0 | 0 |
| components/legal/ContactCard.tsx | 23 | 1 | 3 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 1 | 0 |
| components/paddle/PaddleTransactionBridge.tsx | 57 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| components/subscription/PlanButtons.tsx | 76 | 1 | 6 | 0 | 0 | 0 | 2 | 0 | 2 | 0 | 0 | 0 |
| **Total** | | **644** | **629** | **16** | **19** | **12** | **77** | **68** | **76** | **11** | **218** | **0** |

## 6.3 E2E baseline (before any change)

The clean tree (HEAD, no stage 6 edits) against the local stack in free billing mode: 117 tests in 14 spec files, 114 passed, 3 failed.

| Spec | Passed | Failed |
|---|---|---|
| `tests/a11y-001-landmark-hierarchy.spec.ts` | 19 | 0 |
| `tests/a11y-002-contact-labels.spec.ts` | 1 | 0 |
| `tests/authManual.spec.ts` | 0 | 1 |
| `tests/brand-and-share-metadata.spec.ts` | 7 | 0 |
| `tests/e2e/auth-browser-state.local.spec.ts` | 0 | 1 |
| `tests/e2e/free-mode-ui.local.spec.ts` | 11 | 0 |
| `tests/e2e/seo-indexability.spec.ts` | 1 | 0 |
| `tests/full-site-audit.spec.ts` | 6 | 1 |
| `tests/landmarks-and-palette.spec.ts` | 23 | 0 |
| `tests/mobile-nav-a11y.spec.ts` | 21 | 0 |
| `tests/offline-platform.spec.ts` | 8 | 0 |
| `tests/smoke.spec.ts` | 5 | 0 |
| `tests/tools-category.spec.ts` | 10 | 0 |
| `tests/workspace-hero.spec.ts` | 2 | 0 |

Baseline failures (out of scope unless stated):

- `full-site-audit.spec.ts:127` "ENV A: Online Full-Site Inventory": fails at line 151, `expect(page.locator("h1")).toBeVisible()` on `/pricing`. In free billing mode the page shows only a status line and then redirects to `/tools`, so there is no h1. The h1 added in stage 6 is meant to fix this one.
- `authManual.spec.ts:3` (waits for the text "Pro Workspace" after signing in) and `e2e/auth-browser-state.local.spec.ts:10` (waits for the "Choose images" button): both sign in with the credentials in `.env.test.local` and time out waiting for signed-in UI, so that account does not work against the local database. Not related to styling; expected to fail the same way after.
- The free-mode spec already mocks the billing policy to `normal`, so it covers the normal-mode plan comparison without a payment provider.

Per-test results are in the run output `e2e6-baseline.json` (scratch only). A first baseline run overlapped with the first stage 6 edits, so this table is from a second run on a stashed (clean) tree.
