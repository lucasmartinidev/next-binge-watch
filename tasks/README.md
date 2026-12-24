# NEXT BINGE WATCH — PRDs, Specs & Skill-Driven Development Workflow (`tasks/`)

Every feature and architectural milestone in **NEXT BINGE WATCH** is specified, decomposed, implemented, validated in QA, and reviewed inside a dedicated `tasks/prd-<slug>/` directory. All **22 PRDs** below follow the same end-to-end pipeline driven by project skills (`.agents/skills/`) and coding/testing rules (`.agents/rules/` + [`AGENTS.md`](../AGENTS.md)).

## Skill-Driven Development Workflow

Each feature progresses sequentially through six specialized skills, with explicit quality gates and feedback loops before moving forward:

```mermaid
flowchart LR
    PRD["1. /create-prd\n(prd.md)"] --> TS["2. /create-techspec\n(techspec.md)"]
    TS --> TK["3. /create-tasks\n(tasks.md + task_N.md)"]
    TK --> EX["4. /execute-task\n(Code + Tests + Commits)"]
    EX --> QA["5. /execute-qa\n(Isolated E2E + qa.md + evidences/)"]
    QA -->|Bugs found| EX
    QA -->|APPROVED| CR["6. /execute-review\n(Rules + TechSpec + codereview.md)"]
    CR -->|Refactors needed| CR
    CR -->|APPROVED| PR["Pull Request to main"]
```

### How Each Stage Works

1. **Product Specification (`create-prd`)** — Captures problem statement, user stories, functional requirements (`FR-*`), measurable acceptance criteria (`AC-*`), UX/accessibility constraints, and out-of-scope boundaries in `prd.md`.
2. **Technical Specification (`create-techspec`)** — Translates `prd.md` into concrete architecture, reversible PostgreSQL migrations, data models, API contracts, caching/privacy boundaries, and mapped test cases (`UT-*`, `IT-*`, `E2E-*`) in `techspec.md`.
3. **Task Decomposition (`create-tasks`)** — Breaks `techspec.md` into ordered, incremental deliverables in `tasks.md` and `task_1.md`..`task_N.md`, each with explicit subtasks, related acceptance criteria, and required automated tests.
4. **Incremental Implementation (`execute-task`)** — Executes tasks in order following `.agents/rules/` (`<= 100` lines/file, `<= 30` lines/function, `<= 3` params, zero `any`, zero comments, reversible migrations) and loading the **`react`** skill (`.agents/skills/react/SKILL.md`) for all frontend changes. Each completed task is validated and committed individually.
5. **Quality Assurance (`execute-qa`)** — Spins up isolated backend/frontend servers against `next_binge_watch_test`, validates every `AC-*` via Playwright/browser flows, checks accessibility (`Tab`/`Esc`, ARIA, contrast) and responsiveness (`375px` & `1280px+`), saves screenshots in `evidences/`, fixes any bugs with regression tests, and issues an **APPROVED** `qa.md` report.
6. **Code Review (`execute-review`)** — Audits all changed files against `.agents/rules/`, `react` skill standards, and `techspec.md`, refactors any compliance findings, re-runs full backend/frontend (`>= 80%` coverage) and E2E suites, and issues an **APPROVED** `codereview.md` report.

## PRD Folder Anatomy & Governance

```mermaid
flowchart TD
    RULES[".agents/rules/ + AGENTS.md + DESIGN.md"] --> PIPE["tasks/prd-slug/"]
    REACT[".agents/skills/react/SKILL.md"] --> PIPE
    PIPE --> A1["prd.md — Scope, FRs & Acceptance Criteria"]
    PIPE --> A2["techspec.md — Architecture, API & Test Plan"]
    PIPE --> A3["tasks.md & task_N.md — Incremental Checklist"]
    PIPE --> A4["qa.md & evidences/ — Live Validation & Screenshots"]
    PIPE --> A5["codereview.md — Rule Compliance & Final Verdict"]
```

---

## Complete PRD Catalog (22 Delivered Features)

All 22 PRDs below have complete artifacts (`prd.md`, `techspec.md`, `tasks.md`, `qa.md`, and `codereview.md`).

### Foundation, Discovery & Persistence
| PRD | Link | Summary |
| --- | --- | --- |
| Core Application | [`prd-next-binge-watch/prd.md`](prd-next-binge-watch/prd.md) | Core bilingual (`en`/`pt-BR`) TV series & people discovery, TVmaze BFF proxy, watchlist, episode tracking, "Next Binge Watch" recommendations, and 3-Tier Cyber-Neon UI. |
| PostgreSQL 18.7 Migration | [`prd-postgresql-migration/prd.md`](prd-postgresql-migration/prd.md) | Migrated persistence to PostgreSQL 18.7 via Docker Compose (`next_binge_watch` & `next_binge_watch_test`), `pg` connection pooling, and versioned reversible `node-pg-migrate` migrations. |
| Person Credits Sorting | [`prd-person-credits-sort/prd.md`](prd-person-credits-sort/prd.md) | Deterministic reverse-chronological premiere sorting for cast and crew credits on Person Profiles. |
| User Authentication | [`prd-user-authentication/prd.md`](prd-user-authentication/prd.md) | Challenge-response `bcryptjs` authentication, HTTP-only session cookies, `USER`/`ADMIN` RBAC, admin user management, multi-user data isolation, and self-service password change. |
| Navigation & Profile UX | [`prd-navigation-profile-ux/prd.md`](prd-navigation-profile-ux/prd.md) | Streamlined single-row desktop header with consolidated Account Dropdown (including `ADMIN` submenu), My Profile owner quick-actions hub, and `375px` mobile slide-over drawer. |

### Custom Lists & People Collaborations
| PRD | Link | Summary |
| --- | --- | --- |
| Custom Watchlists & Lists | [`prd-custom-watchlists/prd.md`](prd-custom-watchlists/prd.md) | Unified **My Lists** combining 3 protected primary lists (`Want to Watch`, `Watching`, `Watched`) with custom Series-only and People-only lists, icons/colors/tags, and ubiquitous membership badges. |
| People Collaborations Explorer | [`prd-people-collaborations/prd.md`](prd-people-collaborations/prd.md) | Dedicated `/collaborations` explorer to find shared TV series across multiple cast/crew members with list cross-referencing and quick-add controls. |
| Multi-Person Selection for Collaborations | [`prd-collaborations-person-selection/prd.md`](prd-collaborations-person-selection/prd.md) | Direct card-by-card selection mode on Series Profile Cast & Crew and Custom People Lists, expanding the collaboration limit from 5 to **8 people** with handoff and reload hydration. |

### Streaming Platform Ecosystem (4-PRD Roadmap)
| PRD | Link | Summary |
| --- | --- | --- |
| Streaming Services Catalog | [`prd-streaming-services-catalog/prd.md`](prd-streaming-services-catalog/prd.md) | Admin-managed streaming service catalog (`/admin/streaming-services`) with seeded Brazilian platforms, logos, countries, and active/inactive lifecycle. |
| User Streaming Subscriptions | [`prd-user-streaming-subscriptions/prd.md`](prd-user-streaming-subscriptions/prd.md) | Personal `/subscriptions` tracker with monthly/yearly contracts, spend summaries, duplicate-active prevention, and historical contract preservation. |
| User Series Watch Streamings | [`prd-user-series-watch-streamings/prd.md`](prd-user-series-watch-streamings/prd.md) | Personal "Where I Watch / Watched" records per tracked series prioritizing active subscriptions, status-validated dates, badges, and Watchlist filtering. |
| Series Streaming Availability | [`prd-series-streaming-availability/prd.md`](prd-series-streaming-availability/prd.md) | Community/admin "Where to Stream" catalog entries per series with country, `current`/`upcoming`/`past` date-window evaluation, creator edit rights, and admin moderation. |

### Profiles, Friendships & Sharing (5-PRD Roadmap)
| PRD | Link | Summary |
| --- | --- | --- |
| User Profile & Privacy | [`prd-user-profile-privacy/prd.md`](prd-user-profile-privacy/prd.md) | Authenticated `/u/:username` profile pages with granular per-field visibility (`private`/`friends`/`public`) enforced strictly server-side. |
| User Friendships | [`prd-user-friendships/prd.md`](prd-user-friendships/prd.md) | Non-social-network exact-username friend requests, accept/decline/cancel flows, unfriend, and blocking with automatic mutual access revocation. |
| Friend Circles | [`prd-friend-circles/prd.md`](prd-friend-circles/prd.md) | Private, owner-only color-coded friend circles (e.g., *Family*, *Work*) for filtering friends and bulk-selecting recipients during sharing. |
| Shared Lists | [`prd-shared-lists/prd.md`](prd-shared-lists/prd.md) | Per-list visibility (`private`, `friends`, `selected` via `list_shares`, `public`), read-only shared list browsing on friend profiles, and `/shared` Shared With Me hub. |
| Series Sharing Inbox | [`prd-series-sharing-inbox/prd.md`](prd-series-sharing-inbox/prd.md) | Direct series recommendations to friends/circles with optional notes, server-side snapshots, upsert deduplication, unread counter, and `/shared` Recommended Series inbox. |

### Two-Layer PostgreSQL JSONB Caching & Resilience (2-PRD Roadmap)
| PRD | Link | Summary |
| --- | --- | --- |
| TVmaze Postgres Cache & Resilience | [`prd-tvmaze-postgres-cache-resilience/prd.md`](prd-tvmaze-postgres-cache-resilience/prd.md) | Layer 1 shared PostgreSQL JSONB cache for TVmaze endpoints with accent/case-normalized SHA-256 search keys, pre-sorted credits, single-flight deduplication, FIFO sliding-window rate limiter, stale fallback, and periodic cleanup. |
| User Response Cache & Invalidation | [`prd-user-response-cache-invalidation/prd.md`](prd-user-response-cache-invalidation/prd.md) | Layer 2 per-user JSONB response cache for Search, Series Profile, and Person Profile with GIN-indexed reference arrays, `X-Cache` observability headers, and surgical delete-on-write invalidation across all 8 mutation domains. |

### Series Profile Context & Smart Recommendations (3-PRD Roadmap)
| PRD | Link | Summary |
| --- | --- | --- |
| Cast & Crew Person List Badges | [`prd-series-cast-person-list-badges/prd.md`](prd-series-cast-person-list-badges/prd.md) | Shortest-name person list summary pill (`[Name]` or `[Name +N]`, 16-char cap) on Series Profile Cast & Crew cards plus GIN-indexed `referenced_person_ids` Layer 2 series cache invalidation. |
| Audio/Subtitle Preferences & Availability Languages | [`prd-audio-subtitle-preferences-and-availability/prd.md`](prd-audio-subtitle-preferences-and-availability/prd.md) | 5-level audio/subtitle viewing preference + optional language, `audioPreference` & `watchingProgress` privacy controls (defaulting to `friends`), and dubbed/subtitle/`subtitledOnly` metadata on Series Streaming Availability. |
| Anti-Spoiler Recommendations & Smart Modal | [`prd-series-recommendations-tracking-and-context/prd.md`](prd-series-recommendations-tracking-and-context/prd.md) | Live anti-spoiler Friend Recommendations section on Series Profile (`status`, `%`, episodes, `S#E#`/`T#E#` milestone, dismissal continuity, received notice) and smart Share Series modal with streaming/audio compatibility alerts (e.g., *Rakuten Viki* subtitled-only warning), SQL-filtered visible custom lists, and non-blocking quick filters. |
