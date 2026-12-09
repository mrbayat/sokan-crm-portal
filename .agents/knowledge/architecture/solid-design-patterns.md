# SOLID Principles & Production Design Patterns

## 1. SOLID Principles in Practice

* **S — Single Responsibility Principle (SRP):** A module/class has one reason to change (serves one actor/stakeholder). Split mixed business logic, persistence, and notifications into cohesive collaborators.
* **O — Open/Closed Principle (OCP):** Open for extension, closed for modification. Replace growing type-based `switch`/`if-else` chains with polymorphism or a Strategy registry.
* **L — Liskov Substitution Principle (LSP):** Subtypes must honor base contracts without throwing `NotImplementedError`, weakening postconditions, or strengthening preconditions.
* **I — Interface Segregation Principle (ISP):** Prefer small, role-specific interfaces (`ReadRepository`, `WriteRepository`) over fat interfaces with unused stub methods.
* **D — Dependency Inversion Principle (DIP):** High-level policy and low-level implementations both depend on abstractions owned by the high-level consumer.

---

## 2. Production Design Patterns Reference

| Pattern | Category | When to Use | Production Example |
| :--- | :--- | :--- | :--- |
| **Strategy** | Behavioral | Interchangeable algorithms selected at runtime | Payment providers, pricing/tax calculators, auth providers |
| **Adapter** | Structural | Wrap third-party or legacy APIs behind an internal Port | PDF generator adapter, legacy SOAP/REST client wrapper |
| **Facade** | Structural | Provide a clean single entry point over a complex subsystem | Checkout orchestrator hiding inventory, billing, and shipping |
| **Factory** | Creational | Encapsulate complex or conditional object assembly | Constructing validated domain entities or protocol handlers |
| **Repository** | Architectural | Decouple domain logic from SQL/NoSQL/HTTP storage | `OrderRepository` backed by PostgreSQL, Drift, or in-memory Fake |
| **Decorator** | Structural | Layer cross-cutting behavior without subclass explosion | Caching, structured logging, metrics, or retry wrappers |
| **Observer / PubSub** | Behavioral | Decouple event producers from multiple reactive consumers | Domain events, audit logging, cache invalidation, reactive UI |
| **State / Discriminated Union** | Behavioral | Model explicit finite states with legal transitions only | `sealed class` / TS union for `Draft -> Submitted -> Approved` |

---

## 3. Anti-Patterns to Reject

* **God Object / Service:** One 1,000-line service orchestrating unrelated domains.
* **Anemic Domain + Scattered Rules:** Validation and invariants duplicated across controllers and UI forms instead of enforced in Value Objects/Entities.
* **Speculative Abstraction (YAGNI):** Creating 3 layers of interfaces and factories for a single trivial helper with no real variation axis.
* **Service Locator / Hidden Globals:** Pulling dependencies from static singletons instead of explicit constructor/DI injection (breaks test isolation).
