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


## 6.4 Inventory after migration

Same script, same file list. Totals: bridge, palette, hex/rgb, gradient, under 11px, raw button, native field, tw-named, `dark:`, tint /N, opacity text.

| | bridge | palette | hex/rgb | gradient | <11px | raw button | native field | tw-named | dark: | tint /N | opacity text |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Before (HEAD) | 644 | 629 | 16 | 19 | 12 | 77 | 68 | 76 | 11 | 218 | 0 |
| After | 0 | 0 | 0 | 0 | 0 | 68 | 65 | 0 | 0 | 0 | 0 |

The remaining 68 raw `<button>` and 65 native fields are native elements that now carry Press Room classes (`controlClass` on inputs, selects and textareas, `buttonClassName` on buttons that stay native, token classes on toggles). Native checkbox, radio and range keep native rendering with `accent-color`. Per-file after table: `inv6.py` output (not committed).

Additions required by the brief (each reported):

| Change | Where | Why |
|---|---|---|
| One `h1` "Pricing" | `app/(site)/subscribe/page.tsx` (also served at `/pricing`) in the free / unknown-policy state, plus the existing `h1` in the plan view | `full-site-audit` expects an h1 on `/pricing`; in free mode the page showed only a status line before redirecting. Copy is just the route name, no prices or plans |
| `<Badge variant="stamp">Free</Badge>` | same file, only when `billingPolicy.mode === "free"` | FREE stamp rule |
| Visible `<label>` on login, register, forgot and reset fields (placeholder text kept) | auth pages via `Field` | `Field` requires a label; the accessible names stay "Email address", "Password" |
| `aria-hidden` on decorative icons, `aria-busy` + disabled on loading buttons | auth, pricing, dashboard | `Button` primitive behaviour (PRESSING…) |
| Emoji "✅ " removed from the verified notice | login | the notice now has an icon |

No route, metadata, structured data or copy meaning changed. `ToolSchema` / JSON-LD files were not touched.

### Derived dark dialog backdrop

New token `--scrim` in `app/globals.css`; `DIALOG_BACKDROP` is now `fixed inset-0 bg-[var(--scrim)]`.

| Theme | `--scrim` | Basis |
|---|---|---|
| Paper | `rgba(28, 26, 22, 0.5)` | spec: ink at 50% (unchanged) |
| Darkroom | `rgba(21, 19, 15, 0.75)` | (D) the Darkroom page colour `#15130F` at 75%. Ink at 50% (`#EDE6D6`) is a cream veil that is lighter than the dark dialog surface `#1F1C17`, which is why it looked washed out |

The dialog edge is its 1px ink border: 13.7:1 against the veiled dark page, at least 3:1 against the veiled Paper page (tests compute the composite for background, surface and container behind the veil). Documented in `press-room-spec.md` (modals row). Adopted by: the shared `DIALOG_BACKDROP` users (Analyzer overlay, evidence explorer, Studio sessions dialog, Studio V2 dialog), mobile nav drawer, command palette (its surface is now `DIALOG_SURFACE`), `AuthModal` and `PolicyConsentDialog` (both were an opaque `--background` page cover; now veil + dialog surface). Not changed: three Studio dialogs (`RecoveryDialog`, `RestoreCloudPreviewDialog`, `ExportDialog`) still hard-code `bg-[var(--ink)]/50`; Studio is out of scope for this stage.

## 6.5 Decisions (derived values are marked)

- Auth: Card on `--background`, serif title, one muted sentence, rule under the head; notices are margin-notes with a status rule and an icon (error = primary rule + AlertCircle, success = success rule + CheckCircle2), text stays ink. Loading placeholders use the indeterminate `Roller` instead of a spinner. No eyebrow labels (they would be new copy).
- Pricing: plans stay as Cards (there is no table in the page; prices stay in the mono face with tabular numerals); the recommended plan has a 2px ink border and an accent Badge; the gradient headline became plain ink text; FAQ is a ledger list.
- Legal and info pages: a codemod mapped the old bridge classes to tokens (`codemod6.py`, scratch), then headings were moved to Fraunces 500 and the article gets a 72ch measure. Link buttons became `buttonClassName` classes so the server components do not pass handlers to client props.
- Account / admin: status text uses `Badge` (transactions: completed = success, failed or canceled = error, else neutral; ticket status resolved/closed = success, waiting_user = warning, in_progress = info, open = neutral; priority urgent = error, high = warning, low = neutral, else info; admin role = info; tier pro = accent, plus = info). Charts use `var(--ink)`, `var(--success)`, `var(--warning)`, `var(--error)`, `var(--muted)`, `var(--outline)` instead of hex.
- `not-found.tsx` is at `app/` (brings the site chrome with it by rendering `SiteLayout`); `error.tsx` is in `app/(site)/` so the masthead stays.
- `loading.tsx` is at `app/(site)/dashboard/` only. A first attempt at `app/(site)/loading.tsx` broke two checks that passed at baseline: unknown slugs returned status 200 instead of 404 (streaming commits the status before `notFound()` runs), and `/contact` briefly had two `<main>` elements. A route-segment `loading` file is therefore not safe above the public pages.

## 6.6 Verification on the local stack

Local stack in free billing mode (dev server, Go API, worker, Redis, Postgres). Normal billing mode is covered by session mocks (`**/auth/session` returns `billing_policy.mode = "normal"`, the same technique the existing free-mode spec uses): pricing as guest, free user and pro user, dashboard as free and pro user, up to (never through) any payment provider. Real flows used a local test user (`status='active'`, `email_verified=true` set in the DB after the real registration; promoted to admin for the admin pages) and all test users were deleted at the end.

| View | Session | Final path | Combos (2 themes x 3 widths) | Horizontal scroll | Console errors | Text pairs below 4.5 / 3 | Text under 11px |
|---|---|---|---|---|---|---|---|
| login | signed out / mocked session | /login | 6 | 0 | 0 | 0 | 0 |
| register | signed out / mocked session | /register | 6 | 0 | 0 | 0 | 0 |
| forgot-password | signed out / mocked session | /forgot-password | 6 | 0 | 0 | 0 | 0 |
| reset-password | signed out / mocked session | /reset-password | 6 | 0 | 0 | 0 | 0 |
| reset-password-no-token | signed out / mocked session | /reset-password | 6 | 0 | 0 | 0 | 0 |
| verify-email | signed out / mocked session | /verify-email | 6 | 0 | 0 | 0 | 0 |
| pricing-free | signed out / mocked session | /tools | 6 | 0 | 0 | 0 | 0 |
| pricing-normal-guest | signed out / mocked session | /pricing | 6 | 0 | 0 | 0 | 0 |
| pricing-normal-user | signed out / mocked session | /subscribe | 6 | 0 | 0 | 0 | 0 |
| pricing-normal-pro | signed out / mocked session | /subscribe | 6 | 0 | 0 | 0 | 0 |
| about | signed out / mocked session | /about | 6 | 0 | 0 | 0 | 0 |
| privacy | signed out / mocked session | /privacy | 6 | 0 | 0 | 0 | 0 |
| terms | signed out / mocked session | /terms | 6 | 0 | 0 | 0 | 0 |
| cookies | signed out / mocked session | /cookies | 6 | 0 | 0 | 0 | 0 |
| refund | signed out / mocked session | /refund | 6 | 0 | 0 | 0 | 0 |
| security | signed out / mocked session | /security | 6 | 0 | 0 | 0 | 0 |
| acceptable-use | signed out / mocked session | /acceptable-use | 6 | 0 | 0 | 0 | 0 |
| developing-tools | signed out / mocked session | /developing-tools | 6 | 0 | 0 | 0 | 0 |
| contact | signed out / mocked session | /contact | 6 | 0 | 0 | 0 | 0 |
| billing-complete | signed out / mocked session | /billing/complete | 6 | 0 | 0 | 0 | 0 |
| dashboard-free | signed out / mocked session | /dashboard | 6 | 0 | 0 | 0 | 0 |
| dashboard-normal | signed out / mocked session | /dashboard | 6 | 0 | 0 | 0 | 0 |
| dashboard-pro | signed out / mocked session | /dashboard | 6 | 0 | 0 | 0 | 0 |
| studio-sessions | signed out / mocked session | /dashboard/studio-sessions | 12 | 0 | 0 | 0 | 0 |
| tool-faq | signed out / mocked session | /merge-pdf | 6 | 0 | 0 | 0 | 0 |
| not-found | signed out / mocked session | /this-page-does-not-exist-xyz | 6 | 0 | 0 | 0 | 0 |
| dashboard | real local user | /dashboard | 6 | 0 | 0 | 0 | 0 |
| settings | real local user | /dashboard/settings | 6 | 0 | 0 | 0 | 0 |
| admin | real local user | /admin | 6 | 0 | 0 | 0 | 0 |
| admin-content | real local user | /admin/content | 6 | 0 | 0 | 0 | 0 |
| admin-contact | real local user | /admin/contact | 6 | 0 | 0 | 0 | 0 |

Scan: horizontal scroll = `scrollWidth - clientWidth > 1`; console errors exclude resource-load 401/404 lines and the dev-only React warning "script tag while rendering" on the 404 page (it also appears with Next's default 404 page, so it is not from this change); text pairs use the computed foreground against the composited background (4.5, or 3 for 24px+ and 18.66px bold); no text under 11px.

The mocked-session `/dashboard/settings` view redirects to `/login` (the page loads more session data than the mock provides), so settings is verified with the real local user only. The `error` and `loading` pages were checked by temporary routes that were removed afterwards (error h1 "Something went wrong" with a "Try again" button; loading shows the Roller; 0 low pairs in both themes at 1440).

### Real flows (both themes, 1440)

| Flow | Light | Dark |
|---|---|---|
| Register with a test email (consent dialog, "Account Created!" card) | pass | pass |
| Login before verification: "Please verify your email before signing in." with icon + text | pass | pass |
| Verify in the local DB, login | signed in, lands on `/` | same |
| Logout | `/login` | same |
| Forgot-password request | success notice shown | same |
| Dashboard, settings, studio sessions (signed in) | rendered, 0 issues | same |
| Admin, content editor, support center (promoted test user) | rendered, 0 issues | same |
| Pricing in free mode | redirects to `/tools`; first paint shows the h1 "Pricing" with the Free stamp | same |
| Pricing in normal mode (mocked policy) | plans, monthly/yearly buttons enabled, one h1 | same |

### Interactive states (computed styles, contrast ratio light / dark)

| State | Needs | Light | Dark |
|---|---|---|---|
| Input rest border vs surface | 3:1 | 5.56 | 5.60 |
| Input focus ring (2px ink) | 3:1 | 16.51 | 13.66 |
| Error note: left rule (primary) / text | 3:1 / 4.5 | 4.99 / 16.51 | 6.00 / 13.66 |
| Error note has icon + text | yes | yes | yes |
| Button primary text on primary | 4.5 | 4.99 | 6.56 |
| Button loading (PRESSING…, aria-busy, disabled) text on primary | 4.5 | 4.99 | 6.56 |
| Button secondary hover text on container | 4.5 | 13.71 | 12.41 |
| Button disabled (muted on container, exempt) | 4.5 | 4.62 | 5.08 |
| Text link (primary on surface) / hover (ink) | 4.5 | 4.99 / 16.51 | 6.00 / 13.66 |
| FAQ question focus ring | 3:1 | 16.51 | 13.66 |
| FAQ question hover (ink on container) | 4.5 | 13.71 | 12.41 |
| FAQ open answer (muted on background) | 4.5 | 5.10 | 6.11 |
| Interval button hover border vs container | 3:1 | 13.71 | 12.41 |

Dialogs and drawers rendered with the new veil in both themes: command palette (screenshots), mobile drawer, auth consent dialog during registration.

## 6.7 Tests

- New `tests/unit/pressRoomPagesContrast.test.ts`: every colour pair used by the stage 6 pages in both themes (fields, notices, buttons, links, pricing, Badge states, ledger tables, long-form reading, state pages, FAQ), the dialog backdrop against the veiled page, the derived `--scrim` values, and a grep guard over 41 page files (bridge names and Tailwind bridge aliases, palette colours, hex or rgb literals, gradients, `dark:`, `/N` tints, `text-white`, text under 11px, large radii, blur, weight 700+). A deliberate violation was injected once to confirm the guard fails.
- Loader-test mock additions only (no assertion changed): `backendAvailabilityUi.test.mts` (`Field`, `Button` for `ContactForm`) and `passwordChangeSignout.test.mts` (`Button`, `Card`, `Roller`, `Field`, `Input` and `AuthShell` for the login and settings pages).
- Results: `tsc --noEmit` clean; unit suite 188/188 files; lint on touched files 66 errors and 11 warnings at HEAD and 66 and 11 now (no new problems; the existing ones are in files that were already flagged).

## 6.8 E2E comparison

Same 117 tests, 14 spec files. Baseline 114 passed, 3 failed; after 115 passed, 2 failed.

- Now passing: `full-site-audit.spec.ts:127` (the `/pricing` h1 check).
- Still failing, same as baseline: `authManual.spec.ts:3` and `e2e/auth-browser-state.local.spec.ts:10` (both depend on the `.env.test.local` account).
- Regressions found and fixed during the stage: `seo-indexability` (unknown slug returned 200) and `a11y-001` `/contact` (two `<main>`), both caused by a first `loading.tsx` placement, fixed by moving it (6.5).

## 6.9 Not verified / side effects

- Studio dialogs with hard-coded veils (6.4) were left alone.
- `/billing/complete` is a thin page; it was rendered signed-out only.
- The dev-only "script tag" console warning on 404 exists with and without the new `not-found.tsx`.
- Real payment providers were never contacted; normal billing mode was verified through mocked session policy, not a real normal-mode backend.
- Side effects: 9 test users and their rows in `subscriptions`, `billing_reservations`, `usage_logs`, `transactions`, `user_settings` and `contact_tickets` were deleted; the two existing users matching `%test%` were not touched; scratch files under /tmp and the scratchpad only.
