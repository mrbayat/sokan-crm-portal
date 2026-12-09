# Production Engineering, Resilience & Observability Standards

## 1. Twelve-Factor Configuration & Runtime Discipline

* **Explicit Dependencies:** Pin versions in committed lockfiles; builds must be reproducible across dev, CI, and prod.
* **Environment Config Validation:** Read environment-specific settings from env vars and fail fast at startup with a clear schema error if any required variable is missing or malformed.
* **Stateless Processes:** Keep session/cache state in backing stores (Redis/DB) rather than local process memory so instances scale horizontally.
* **Graceful Shutdown:** Handle `SIGTERM`/`SIGINT` by stopping new traffic acceptance, draining in-flight requests/jobs within a bounded timeout, and closing DB/queue connections cleanly.

---

## 2. Resilience & Fault Tolerance

* **Mandatory Timeouts Everywhere:** Every outbound HTTP call, DB query, and RPC must declare explicit connect and read timeouts—never wait forever.
* **Bounded Retries with Exponential Backoff + Jitter:** Retry only transient faults (`502/503/504`, network reset) on **idempotent** operations; never blindly retry `400/401/403/404/422` or non-idempotent writes without an `Idempotency-Key`.
* **Circuit Breakers & Bulkheads:** Shed load fast when a downstream dependency is consistently failing so one sick dependency cannot exhaust threads/connection pools across the whole app.
* **Safe Rollouts:** Use feature flags or canary rollouts for risky changes so behavior can be disabled in seconds without a full redeploy.

---

## 3. Observability (Logs, Metrics & Traces)

* **Structured JSON Logging:** Emit single-line JSON containing `timestamp`, `level`, `service`, `env`, `traceId`, `spanId`, `event`, and sanitized context (zero secrets/PII).
* **OpenTelemetry Tracing:** Propagate W3C `traceparent` headers across HTTP, RPC, DB, and background job boundaries.
* **RED / Golden Signals Metrics:** Track Request Rate, Error Rate, Duration (p50/p95/p99), and Saturation (CPU/memory/DB pool).
* **Health Probes:**
  * `/health/liveness`: Lightweight process responsiveness check (no slow external dependencies).
  * `/health/readiness`: Verifies critical backing dependencies (DB, required broker) before receiving traffic.

---

## 4. CI/CD Quality Gates

Every merge to main must pass automated non-interactive gates:
1. Formatting & static analysis / linting (`0` errors).
2. Strict typecheck / build compilation.
3. Unit, component, and isolated integration test suites.
4. Security & dependency audit (secret scan + lockfile check).
