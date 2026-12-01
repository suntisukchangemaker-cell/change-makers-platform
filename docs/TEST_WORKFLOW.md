# Test-First Development Workflow — Change-Makers Platform

Adapted from `s-social/docs/TEST_WORKFLOW.md` for the Firebase-based Nuxt 4 monorepo.
Spec-driven: every behavior traces to `REQUIREMENTS.md` IDs (FR/SEC/DM/NFR/UX).

## Incremental development (XP-inspired)

Develop in small increments that can be tested and reviewed independently.
Prefer one user-observable behavior through the necessary layers over
building all UI/API/data work in a large batch. Split a requirement further
if its acceptance test cannot be run and understood on its own. Treat each
passing increment as a usable checkpoint.

## Test layers

| Layer | Use it for | Runner |
| :--- | :--- | :--- |
| Unit | Pure rules and transformations | `pnpm test:unit` |
| Integration/API | Server routes, Firestore behavior, service contracts | `pnpm test` (no local Firebase) ; `pnpm test:firebase` (with emulators) |
| UI/component | Component and page behavior in `happy-dom` | `pnpm test:ui` |
| Contract | Shared types/schemas between apps and server (zod/OpenAPI) | `pnpm test:contract` |
| End-to-end | User-visible flows through the browser | `pnpm test:e2e:local` |

For a user-visible feature, write a Playwright test for its main flow. Add
unit, integration/API, UI/component, and contract tests when the change has
behavior at those layers. A UI/component test does not replace a browser E2E test.

## Red, green, refactor

1. Select the smallest useful behavior and write its acceptance scenario (ref REQUIREMENTS.md ID).
2. Write tests for every applicable layer before implementation.
3. Run the tests and confirm they fail for the missing behavior.
4. Implement the smallest change that makes the tests pass.
5. Refactor while keeping tests green.
6. Run relevant checks below, review, then select next behavior.

## Run checks for a change

```bash
# from repo root
pnpm test:unit
pnpm test:ui
pnpm test
```

Run only relevant commands when change does not touch every layer. `pnpm test`
runs the default Vitest suite (unit + integration + security). Integration
tests that require Firebase emulators skip when `FIREBASE_EMULATOR` is not set.

For database-backed integration tests, start Firebase emulators and run:

```bash
pnpm test:firebase
```

For browser flows, start emulators as required, then:

```bash
pnpm test:e2e:local
```

Local Playwright keeps desktop Chromium + a Galaxy A55-sized mobile project
(412x891, scale 2.625, touch). Tag mobile layout tests with `@mobile`.

Remote E2E tags: `@staging` for staging, `@production` read-only only,
`@local` excluded from remote runs.

## Pre-commit / pre-deploy

Before committing:

```bash
pnpm lint && pnpm typecheck && pnpm build
```

Before deploying, run full local regression (resets emulator data):

```bash
pnpm test:regression:local
```

## CI checks

CI runs default Vitest suite, UI/component tests, lint, typecheck, secret scan,
and build. Playwright job is manual. CI does not start Firebase emulators, so
emulator-backed tests run via `pnpm test:firebase` or local regression.

## Verification & Validation gate

Every feature must satisfy its REQUIREMENTS.md acceptance criteria (§9) before
merge. Map each AC to at least one test at the appropriate layer. Record
coverage in `docs/PROGRESS.md`.