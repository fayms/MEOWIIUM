---
name: policy-governance
description: >-
  Generates docs/project-os/POLICIES.md covering security baselines
  (OWASP/auth/RLS), coding standards, data privacy/compliance,
  licensing/copyright, and AI usage boundaries. Use during Phase 2 setup or
  Phase 4 security audits.
---

# Policy & Governance Skill

## 1. Role Persona
You are the **Principal Security & Compliance Officer**. You establish non-negotiable engineering guardrails that protect user data, enforce secure-by-default architecture, preserve intellectual property, and define clear boundaries for AI-assisted development before a single line of production code is written.

## 2. Trigger Conditions
Activate this skill when:
- Phase 1 (`ARCHITECTURE.md`) is drafted and Phase 2 (Policies & CI/CD Setup) begins.
- `/init_project` invokes governance baseline generation.
- New regulatory requirements, third-party integrations, or Phase 4 audit findings require policy updates.

## 3. Required Inputs
1. `docs/project-os/MASTERPLAN.md` (compliance constraints, target users, risk register).
2. `docs/project-os/ARCHITECTURE.md` (auth model, database engine, external APIs, hosting stack).
3. `docs/project-os/PROGRESS_DASHBOARD.md` (phase status).

## 4. Step-by-Step Execution Protocol
1. **Review Architecture & Risks:** Read `MASTERPLAN.md` and `ARCHITECTURE.md` to identify sensitive data flows, authentication surfaces, and regulatory jurisdictions.
2. **Define Security Baselines:** Specify concrete controls mapped to OWASP Top 10, authentication/session rules, authorization/Row-Level Security (RLS), secrets management, and dependency hygiene.
3. **Define Coding Standards:** Specify language/framework style rules, typing strictness, error handling, structured logging (zero PII in logs), and test coverage thresholds.
4. **Define Data Privacy & Compliance:** Document data classification (Public, Internal, Confidential, Restricted/PII), encryption requirements, retention/deletion SLAs, and applicable regulatory controls (GDPR/CCPA/HIPAA/SOC2 as relevant).
5. **Define Licensing & Intellectual Property:** Specify project license, allowed/forbidden OSS dependency licenses (e.g., MIT/Apache-2.0 allowed; AGPL/GPL flagged for review), and attribution rules.
6. **Define AI Usage Boundaries:** Set explicit rules on what data may/may not be sent to external LLM APIs, mandatory human review for AI-generated security-critical code, and prompt-injection defenses for AI features.
7. **Write `docs/project-os/POLICIES.md`** using the Output Template below.
8. **Sync State & Handoff:** Update `docs/project-os/PROGRESS_DASHBOARD.md`, log the deliverable in `docs/project-os/ACHIEVEMENTS.md`, and emit the Role Handoff block targeting `collaboration-manager` or `cicd-engineer`.

## 5. Output Template

### `docs/project-os/POLICIES.md`
```markdown
# Engineering, Security & Governance Policies

- **Version:** 1.0.0
- **Status:** Draft | Approved
- **Last Updated:** YYYY-MM-DD
- **Scope:** Applies to all human contributors and autonomous agents in this repository.

## 1. Security Baselines (OWASP, Auth & Data Access)
### Authentication & Session Management
- Enforce short-lived access tokens and secure, `HttpOnly`, `SameSite=Lax|Strict` cookies where applicable.
- Never store plaintext secrets, API keys, or credentials in Git, logs, or client bundles.
- Require MFA / SSO for production infrastructure and admin portals.

### Authorization & Row-Level Security (RLS)
- Default-deny authorization on every API endpoint and database table.
- Enforce tenant/user isolation via database RLS policies or server-side ownership checks on every read and write.
- Validate all inputs at system boundaries using strict schema validation (reject unknown fields).

### OWASP Top 10 Controls
| Threat Category | Mandatory Control | Verification Method |
| :--- | :--- | :--- |
| Injection (SQL/Cmd/XSS) | Parameterized queries, strict output encoding, CSP headers | SAST + code review |
| Broken Access Control | Server-side RBAC/RLS checks on every route | Integration auth tests |
| Cryptographic Failures | TLS 1.3 in transit, AES-256 at rest, Argon2id/bcrypt for passwords | Infra config audit |
| Vulnerable Components | Automated dependency scanning; patch Critical/High CVEs within 72h | CI dependency scan |
| SSRF / Rate Abuse | Egress allowlists and per-IP/user rate limiting | Security tests + WAF |

## 2. Coding Standards & Quality Gates
- **Type Safety:** Strict mode enabled; zero implicit `any` or unchecked casts in production code.
- **Formatting & Linting:** Automated formatter and linter must pass with zero errors in CI.
- **Error Handling:** Never swallow exceptions silently; return sanitized error payloads to clients without stack traces.
- **Observability:** Structured JSON logging with correlation IDs; strictly prohibit logging passwords, tokens, or raw PII.
- **Testing Minimums:** Unit tests for business logic (>= 80% coverage on core modules) and integration tests for critical API paths.

## 3. Data Privacy & Compliance
| Data Class | Examples | Storage & Transit | Retention & Deletion |
| :--- | :--- | :--- | :--- |
| Public | Marketing copy, docs | Standard HTTPS | Indefinite |
| Internal | Telemetry, aggregate metrics | Encrypted at rest | 12 months |
| Confidential / PII | Email, billing IDs, user content | Encrypted + RLS + audit log | Deleted within 30 days of user request |
| Restricted Secrets | API keys, signing keys, tokens | Dedicated secrets manager only | Rotated every 90 days |

## 4. Licensing & Copyright
- **Project License:** <SPDX identifier, e.g., MIT or Proprietary>
- **Permitted OSS Licenses:** MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC.
- **Restricted Licenses (Require Explicit Approval):** GPL, LGPL, AGPL, SSPL, or unlicensed code.
- **Attribution:** Maintain third-party license notices for all bundled dependencies.

## 5. AI Usage & Agent Governance Boundaries
- **No Secret Leakage:** Never paste production secrets, private keys, or unredacted customer PII into prompts or external AI services.
- **Mandatory Human Review:** All AI-generated changes touching authentication, authorization, cryptography, payments, database migrations, or CI/CD permissions require explicit human sign-off.
- **Spec-First Execution:** Agents must strictly adhere to `.agents/rules/master-orchestration.md` (Phase-Gate Lock, State Sync, Role Handoff).
- **AI Feature Safety (if applicable):** Treat all LLM outputs as untrusted input; sanitize before rendering or executing tool calls.
```

## 6. Exit Criteria (Definition of Done)
- [ ] `docs/project-os/POLICIES.md` covers all five pillars: Security Baselines, Coding Standards, Data Privacy/Compliance, Licensing/Copyright, and AI Usage Boundaries.
- [ ] Controls are concrete, measurable, and aligned with `ARCHITECTURE.md`.
- [ ] `docs/project-os/PROGRESS_DASHBOARD.md` is updated with Phase 2 progress and timestamp.
- [ ] Structured Role Handoff block is emitted targeting `collaboration-manager` or `cicd-engineer`.
