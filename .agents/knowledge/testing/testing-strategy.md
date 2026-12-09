# Enterprise Testing Strategy & Verification Pyramid

## 1. The Testing Pyramid (Risk-Balanced)

```text
                  /                  /E2E\           ~10%  Critical end-to-end user journeys
                /-----               /Integr.\         ~20%  Real DB/migrations, HTTP, adapters
              /---------             / Component \       ~20%  UI widgets/components & interactions
            /-------------           /  Unit Tests   \     ~50%  Domain rules, use cases, pure logic
          /-----------------```

---

## 2. Test Layers & Scope

* **Unit Tests:** Target Domain Entities, Value Objects, Use Cases, mappers, and parsers. Sub-millisecond, deterministic, zero network/disk I/O.
* **Integration Tests:** Target Repositories, SQL migrations, HTTP endpoints, queues, and external adapters against real local/containerized dependencies (SQLite/PostgreSQL/Redis). Verify constraints, transactions, and query plans.
* **Component / Widget Tests:** Target UI components (Flutter widgets, Angular standalone components, React components). Verify rendering, user events, state transitions, error/empty/loading states, RTL/locale formatting, and accessibility semantics.
* **Contract Tests:** Verify request/response schemas and composite fields between frontend clients and backend services so contract drift is caught immediately.
* **Characterization (Golden-Master) Tests:** Lock down exact input -> output behavior of undocumented legacy modules or Reverse-Engineered systems before refactoring or rebuilding.
* **E2E Tests:** Reserve for critical business journeys (e.g., Auth -> Core Workflow -> Persistence) via Playwright or Flutter `integration_test`.

---

## 3. Test Doubles Discipline (Prefer Fakes over Brittle Mocks)

| Double | Purpose | Guidance |
| :--- | :--- | :--- |
| **Fake** | Working lightweight implementation (e.g., in-memory Repository, FakeClock) | **Preferred** for stateful ports; survives refactoring cleanly |
| **Stub** | Returns canned answers for specific inputs | Good for simulating error/timeout paths |
| **Spy** | Records calls while delegating real behavior | Use sparingly to assert side-effect boundaries (e.g., audit log sent) |
| **Mock** | Strict interaction expectations on internal calls | Avoid over-mocking internal methods; makes tests brittle to refactors |

---

## 4. Eliminating Flaky Tests

1. **Deterministic Clocks & IDs:** Never call `Date.now()` / `DateTime.now()` or `Math.random()` directly inside testable logic; inject a Clock/IdGenerator or use fake timers.
2. **Isolated Clean State:** Every test creates and cleans its own state/DB transaction. Tests must pass in any order and in parallel.
3. **Zero Arbitrary Sleeps:** Never use `sleep(1000)` or fixed delays. Always await explicit conditions, network responses, or `pumpAndSettle` / Playwright web-first assertions.
4. **Error Path Coverage:** Never equate "all happy-path tests passed" with full verification. Explicitly test validation failures, permission denials (`401`/`403`), not-found (`404`), conflicts (`409`), and upstream timeouts.
