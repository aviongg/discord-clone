# Development & Collaboration Guide

## Project Ownership & Academic Context

- **Sole Student Developer:** Sneha Ali
- **GitHub Repository Owner:** aviongg (`https://github.com/aviongg/discord-clone`)
- **Evaluation Environment:** Google Antigravity
- **Deadline:** December 10, 2026

This project is authored and submitted solely by **Sneha Ali** for academic software development evaluation.

---

## Development Workflow

Development follows an iterative, AI-assisted engineering cycle:

```
┌─────────────────┐       ┌──────────────────────┐       ┌─────────────────────┐
│  ChatGPT Prompts│ ────> │  Google Antigravity  │ ────> │   Active Branch     │
│  (Architecture) │       │   Implementation     │       │    (Dev/sneha)      │
└─────────────────┘       └──────────────────────┘       └─────────────────────┘
                                     │                              │
                                     ▼                              ▼
                          ┌──────────────────────┐       ┌─────────────────────┐
                          │ Automated Test Suite │ ────> │ Proposed PR to Main │
                          │ & E2E Verification   │       │   (Reviewed & Safe) │
                          └──────────────────────┘       └─────────────────────┘
```

1. **Prompt Authoring**: ChatGPT drafts structured architectural specifications, review prompts, and testing requirements.
2. **Environment Operation**: Sneha executes prompts within Google Antigravity.
3. **Implementation**: Antigravity executes code modifications, backend services, and frontend components on the active development branch `Dev/sneha`.
4. **Automated Verification**: Antigravity executes TypeScript typechecking (`npm run typecheck`), production builds (`npm run build`), the 33-test Vitest API suite (`npm run test:api`), and multi-user Playwright E2E socket tests (`node tests/e2e-multiuser.mjs`).
5. **Review & Audit**: Implementation outputs and test logs are reviewed, and follow-up prompts are generated as needed.
6. **Mainline Integration**: Fully verified, non-breaking milestones on `Dev/sneha` are proposed via Pull Request for integration into `main`.

---

## Branch Standards

- **`main`**: Protected, stable baseline. Direct unreviewed pushes are prohibited.
- **`Dev/sneha`**: Primary active development branch for both frontend and backend tasks.
- **`backup/*`**: Immutable safety references created before major audit and reconciliation phases.

---

## Code Quality Standards

Before committing to `Dev/sneha`:
- Must pass `npm run typecheck` across all workspaces with zero TypeScript errors.
- Must pass `npm run build` without bundler warnings or compile failures.
- Must pass `npm run test:api` with 100% test pass rate.
- Must never commit `.env` secrets, database passwords, or unvetted credentials.
