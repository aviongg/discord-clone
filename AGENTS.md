# Antigravity Agent Guidelines & Project Standards

## Project Context
- **Project:** Discord Clone — Full-Stack Communication & Productivity Platform
- **Sole Student Developer:** Sneha Ali
- **GitHub Repository:** `https://github.com/aviongg/discord-clone`
- **Active Branch:** `Dev/sneha`
- **Academic Notice:** Sneha Ali is the sole student developer. The GitHub account `aviongg` is used strictly for repository hosting and development management.

---

## Agent Operational Rules

1. **Branch Management:**
   - Always commit active development to `Dev/sneha`.
   - Never commit directly to `main` without reviewed integration.
   - Never run destructive commands (`git reset --hard`, `git push --force`, `git clean -fd`).
2. **Attribution:**
   - All documentation, UI credits, user interfaces, and test fixtures must credit **Sneha Ali** as the sole student developer.
   - Do not invent second student developers.
3. **Database & Migrations:**
   - PostgreSQL 17 operates on port `5434`.
   - Never delete or drop the database.
   - Keep migrations idempotent and maintain the seed accounts (`sneha`, `jordan`, `alex`).
4. **Verification Gates:**
   - Every code modification must be verified via:
     1. `npm run typecheck`
     2. `npm run build`
     3. `npm run test:api` (maintain/expand the 33-test baseline)
     4. `node tests/e2e-multiuser.mjs`
