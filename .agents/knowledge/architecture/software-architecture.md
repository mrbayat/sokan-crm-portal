# Enterprise Software Architecture & Design Principles

## 1. Clean & Hexagonal Architecture (Ports and Adapters)

Dependencies point strictly **inward** toward domain policy. High-level policy must never depend on low-level infrastructure, UI, or transport details.

```text
+-------------------------------------------------------+
|          Frameworks & Drivers (UI, HTTP, DB)          |
|   +-----------------------------------------------+   |
|   |   Interface Adapters (Controllers, Repos)     |   |
|   |   +---------------------------------------+   |   |
|   |   |   Application / Use Cases (Ports)     |   |   |
|   |   |   +-------------------------------+   |   |   |
|   |   |   |   Domain Entities & Rules     |   |   |   |
|   |   |   +-------------------------------+   |   |   |
|   |   +---------------------------------------+   |   |
|   +-----------------------------------------------+   |
+-------------------------------------------------------+
```

### Layer Responsibilities
1. **Domain Layer (Core):** Pure Entities, Value Objects, Domain Events, and Domain Exceptions. **Zero external imports** (no ORM annotations, HTTP clients, UI frameworks, or `BuildContext`). Enforces business invariants unconditionally.
2. **Application / Use Case Layer:** Orchestrates workflows, transaction boundaries, and authorization checks. Declares **Input Boundaries** (Use Cases) and **Output Ports** (Repository/Gateway interfaces).
3. **Interface Adapters:** Implements Output Ports and maps data cleanly between external schemas (HTTP/DB/UI) and domain models (Repositories, Controllers, Presenters, Mappers).
4. **Frameworks & Drivers:** Replaceable wiring, DI containers, routing tables, database drivers, and UI components.

---

## 2. Boundary Crossing & Anti-Patterns

Always translate data across layer boundaries via explicit **DTOs** or domain models.

* **Never leak ORM/DB rows to UI or API responses:** Decouple persistence schema from wire contracts so DB migrations do not break clients.
* **Never leak transport/UI objects into Domain:** Keep `Request`, `Response`, `ActivatedRoute`, or `BuildContext` out of domain services.
* **Eliminate circular dependencies:** Enforce acyclic module graphs; break cycles via interface extraction or domain events.
* **Anti-Corruption Layer (ACL):** When integrating legacy systems or third-party APIs, place a translator adapter at the boundary so external quirks and naming never pollute internal domain models.

---

## 3. Modular Monolith, Shared Libraries & Host Decoupling

* **Modular Monolith First:** Partition by **business capability (feature-first)** rather than technical layer alone. Expose each top-level module through a narrow public API facade and forbid deep cross-module imports (for tree-shaken UI/React bundles, prefer direct subpath imports over sprawling internal barrel files).
* **Host-Agnostic Shared Libraries:** A shared library consumed by multiple host apps must never hardcode host routes, host permissions, or host-specific services. Inject host capabilities through **DI Tokens / Port Interfaces** provided by each host at bootstrap.
* **Transactional Outbox (Event-Driven Consistency):** When a write must both update the database and publish an event/job, persist the event in an outbox table inside the same ACID transaction rather than dual-writing to DB + broker.

---

## 4. Domain-Driven Design (DDD) Tactical Patterns

* **Entity:** Identified by a stable ID across time (`Order(id)`).
* **Value Object:** Immutable, equality by attributes, self-validating on construction (`Money`, `EmailAddress`, `DateRange`).
* **Aggregate Root:** Consistency boundary guarding invariants across child entities. External code holds references only to the root ID and mutates children only through the root.
* **Repository:** Collection-like port persisting and reconstituting whole Aggregate Roots.

---

## 5. Architectural Decision Records (ADRs)

Record every non-trivial structural choice in `docs/adr/ADR-XXX-<slug>.md`:
1. **Status:** `PROPOSED | SETTLED | SUPERSEDED`
2. **Context:** Business/technical constraints and drivers.
3. **Decision:** Chosen design and explicit boundaries.
4. **Alternatives Considered:** Rejected options and why.
5. **Consequences:** Trade-offs, migration cost, and operational risks.
