# Task 3.0: Implement proactive outbound `TvmazeRateLimiter` with bounded FIFO queue and global 429 cooldown

## Overview

Build an isolated, deterministic proactive outbound rate limiter that enforces TVmaze's request budget (default 18 requests / 10 seconds), queues burst callers in FIFO order with bounded depth and timeout, and supports shared `429` cooldown windows.

<skills>
### Skill compliance

No frontend changes; `react` skill is not applicable.
</skills>

<rules>
### Compliance with AGENTS.md and the rules

`AGENTS.md` and all rules in `.agents/rules/` were reviewed. Keep event loop non-blocking, unref or clean up pending timers on rejection/clear, respect `<= 100` lines/file and `<= 30` lines/function, and write deterministic fake-timer unit tests following FIRST.
</rules>

<requirements>
- FR9: Proactive sliding-window / token-bucket rate limiter (default 18 req / 10s).
- FR10: Bounded FIFO queue (default max 50) and per-caller wait timeout (default 8000ms) rejecting with `AppError('UPSTREAM_RATE_LIMITED', 'upstream.rateLimited')`.
- FR11: Global `applyCooldown(delayMs)` pausing all queued and subsequent outbound requests upon upstream `429`.
</requirements>

## Subtasks

- [x] 3.1 Create `backend/src/data/tvmazeRateLimiter.ts` implementing `acquire()`, `applyCooldown(delayMs)`, `getPendingCount()`, and `dispose()` with sliding timestamp tracking and FIFO queue scheduling.
- [x] 3.2 Add structured logging via `logger` when callers wait in the queue or when a global `429` cooldown is applied.
- [x] 3.3 Write unit tests in `backend/src/data/tvmazeRateLimiter.test.ts` covering burst throttling, FIFO ordering, queue overflow rejection, queue timeout rejection, and global cooldown pause/resume.

## Implementation details

Follow `TvmazeRateLimiter` in `tasks/prd-tvmaze-postgres-cache-resilience/techspec.md`.

## Related acceptance criteria

- AC-04

## Task tests

### Unit tests (if applicable)

- [x] UT-04 - `TvmazeRateLimiter` enforces window cap with FIFO queueing, overflow, and cooldown

### Integration tests (if applicable)

- N/A for this task.

### E2E tests (if applicable)

- N/A for this task.

## Relevant files

- `backend/src/data/tvmazeRateLimiter.ts`
- `backend/src/data/tvmazeRateLimiter.test.ts`
