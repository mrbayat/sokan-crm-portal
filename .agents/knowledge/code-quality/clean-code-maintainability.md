# Clean Code, Maintainability & Senior Coding Standards

## 1. Intent-Revealing Naming

* **Variables & Fields:** Clear domain nouns (`invoiceSubtotal`, `activeSession`). Avoid Hungarian/container noise (`users` instead of `userList`, `ordersById` instead of `orderDict`).
* **Functions & Methods:** Active verbs describing outcome (`calculateVat()`, `revokeSession()`, `findActiveMembers()`).
* **Booleans:** Positive predicates prefixed with `is`, `has`, `can`, `should` (`isVerified`, `canApprove`). Avoid double negatives (`!isNotDisabled`).
* **Magic Numbers & Strings:** Extract into named domain constants or enums (`MAX_RETRY_ATTEMPTS = 3`).

---

## 2. Function Design & Complexity Control

1. **Single Conceptual Task:** Keep functions scannable on one screen (typically 10–30 lines) with Cyclomatic Complexity <= 10 and nesting depth <= 3.
2. **Guard Clauses & Early Returns:** Reject invalid states first so the happy path stays flat.
   ```typescript
   function submitOrder(order: Order | null): Receipt {
     if (!order) throw new DomainError("ORDER_REQUIRED");
     if (!order.isPaid) throw new DomainError("PAYMENT_REQUIRED");
     if (order.items.length === 0) throw new DomainError("EMPTY_ORDER");

     return dispatch(order);
   }
   ```
3. **Command-Query Separation (CQS):** Commands mutate state (and return void or status/ID); Queries return data with zero observable side effects.
4. **Minimal Parameter Lists:** Group >3 cohesive parameters into a typed Options/Request object. Avoid boolean flag parameters (`render(true, false)`); use explicit enum modes or distinct methods.

---

## 3. Explicit Error Handling & Immutability

* **Zero Swallowed Errors:** Never write empty `catch {}` blocks or return silent fallbacks that hide real failures. Either handle meaningfully, translate to a typed domain error with context, or rethrow.
* **Typed Errors / Result Pattern:** Use explicit domain error codes or discriminated `Result<T, E>` types for expected business failures; reserve untyped exceptions for unexpected faults.
* **Immutability by Default:** Prefer `const` / `final` / `readonly`. Never mutate caller-supplied arguments in place; return new values or copies.
* **Confine Side Effects:** Keep core calculations pure; push I/O, clock reads, randomness, and storage writes to edges.
* **Dead Code Hygiene:** Delete unused imports, commented-out code blocks, and unreachable branches—Git preserves history.

---

## 4. Type Safety & Atomic Diff Discipline

* **Make Invalid States Unrepresentable:** Replace loose bags of nullable flags (`id?`, `error?`, `data?`) with explicit discriminated unions or `sealed` state hierarchies so invalid state combinations fail at compile time.
* **Optimize for the Diff, Not the Demo:** Keep structural refactoring isolated from behavioral changes; deliver small, cohesive, reviewable, and safely reversible diffs.
