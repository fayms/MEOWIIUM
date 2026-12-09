# CI/CD Pipeline & Release Architecture

- **Version:** 1.0.0
- **Status:** Approved
- **Last Updated:** 2026-12-10
- **CI Provider:** GitHub Actions (`hazlamwoo/MEOWIIUM`)
- **Hosting Target:** Vercel (`acme-9ceb1/meowiium`, Singapore edge `sin1` / `iad1`)
- **Database Target:** Supabase (`sxiyqurwaxliusegwkqm`, `ap-southeast-1`)

## 1. Pipeline Topology
```mermaid
flowchart LR
    PR["Pull Request / Push to main"] --> Lint["ESLint & TypeScript Check"]
    Lint --> Test["Vitest Unit Suite (npm test)"]
    Lint --> Audit["Dependency CVE Audit (npm audit)"]
    Test --> Build["Next.js Production Build"]
    Audit --> Build
    Build --> Preview["Vercel Preview / Staging Check"]
    Preview --> Gate{"Production Release Tag v*.*.* + Human Approval"}
    Gate --> Prod["Vercel Prebuilt Production Deploy"]
    Prod --> Probe["Post-Deploy HTTP 200 & Security Headers Probe"]
    Probe -- "Health Probe Fails" --> Rollback["Manual / Instant Vercel Rollback"]
```

## 2. Quality & Security Gates
| Stage | Trigger | Blocking? | Pass Criteria |
| :--- | :--- | :---: | :--- |
| Lint (`npm run lint`) | Every PR & Push to `main` | Yes | 0 ESLint errors, 0 warnings |
| Typecheck (`npx tsc --noEmit`) | Every PR & Push to `main` | Yes | 0 TypeScript strict errors |
| Production Build (`npm run build`) | Every PR & Push to `main` | Yes | Clean Next.js build; `/` First Load JS <= 300 kB (`265 kB` verified) |
| Unit Tests (`npm test`) | Every PR & Push to `main` | Yes | 100% pass across 5 Vitest suites (`utils`, `geo`, `cat-sprites`, `map-quality`, `telegram-auth`, `repository`) |
| Dependency CVE Audit (`npm audit`) | PR + Weekly Schedule | Yes (High/Critical) | Zero unpatched Critical/High production CVEs |
| Secret Hygiene Check | Every PR | Yes | Zero `.env.local` or `service_role` keys in diff |
| Post-Deploy Header & Health Probe | Production Release | Yes | HTTP `200 OK` + CSP, `nosniff`, `DENY`, `Referrer-Policy` present |

## 3. Environment & Secrets Matrix
| Environment | Trigger | URL / Target | Secret Store | Approval Required |
| :--- | :--- | :--- | :--- | :---: |
| Local Dev | `npm run dev` | `http://localhost:3000` | Gitignored `.env.local` | No |
| CI Validation | Pull Request / Push to `main` | GitHub Actions Runner | Safe placeholder build-time public env vars (no prod secrets exposed to PRs) | No |
| Production | Release Tag `v*.*.*` or `workflow_dispatch` | `https://meowiium.vercel.app` | GitHub `production` Secrets (`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`) + Vercel Project Env Vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `TELEGRAM_BOT_TOKEN`, `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`) | Yes (Human Lead) |

## 4. Production Release Gates
Before promoting a tagged `v*.*.*` release to Production:
1. Phase 4 Security & Performance Audit (`POLICIES.md` + Supabase Security Advisors) is `[APPROVED]`.
2. Phase 5 UAT Sign-off in `docs/project-os/UAT_PLAN.md` is `[APPROVED]` with zero open P0/P1 defects.
3. `.github/workflows/ci.yml` is green on the exact release commit SHA.
4. Any Supabase SQL migration follows **expand-and-contract** (additive columns/constraints first; never drop columns still read by the previous deployment in the same release).

## 5. Rollback Strategy & Runbook
- **Application Rollback (Zero-Downtime, <30s):**
  1. List recent production deployments:
     ```bash
     vercel list meowiium --prod
     ```
  2. Immediately promote the last known-good immutable deployment URL:
     ```bash
     vercel promote <previous-deployment-url> --yes
     ```
     *(or click **Instant Rollback** in Vercel Dashboard → `meowiium` → Deployments).*
  3. Verify `https://meowiium.vercel.app` returns `HTTP 200`, loads live Supabase checkpoints, and shows 0 browser console/CSP errors.
- **Database Migration Rollback:**
  - Never run destructive `DROP TABLE` / `DROP COLUMN` in forward migrations. If an RLS policy or trigger causes regressions, apply a compensating forward migration restoring the prior verified policy from `supabase/schema.sql`.
- **Post-Incident:** Record root cause, resolution, and preventive guardrail in `docs/project-os/ACHIEVEMENTS.md`.

## 6. Starter Configuration Files
- [.github/workflows/ci.yml](../../.github/workflows/ci.yml) — PR and `main` validation (ESLint, TypeScript, Next.js production build, production dependency audit) with least-privilege `contents: read`.
- [.github/workflows/release.yml](../../.github/workflows/release.yml) — Tag-triggered (`v*.*.*`) and manual production release workflow using GitHub `production` environment approval gate, Vercel prebuilt deploy, and post-deploy HTTP + security header probe.
