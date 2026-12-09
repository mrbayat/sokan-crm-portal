# OWASP Security Engineering & Secure Coding Standards

Baseline aligned with **OWASP ASVS v4.0 / Top 10** and Defense-in-Depth.

---

## 1. Core Security Invariants

* **Zero Secrets in Code or Repo:** Never commit API keys, passwords, private keys, JWT secrets, or `.env` files. Inject via environment/secret manager and validate required variables at startup.
* **Principle of Least Privilege:** Grant database users, service accounts, API scopes, and tokens only the minimum permissions and shortest lifespan required.
* **Deny-by-Default:** Every route, RPC, and resource is closed unless explicitly authorized. Never rely on client-side UI hiding as an access control.

---

## 2. Authentication & Session Security

* **Password Hashing:** Use **Argon2id** (preferred) or **bcrypt** with strong cost parameters. Never use MD5, SHA-1, or unsalted SHA-256.
* **Brute-Force & Abuse Protection:** Enforce rate limiting and progressive backoff on login, OTP, password reset, and token refresh endpoints.
* **Sessions & Tokens:**
  * Cookies: `HttpOnly`, `Secure`, `SameSite=Strict` (or `Lax` where cross-site nav is required).
  * JWTs: Short access-token TTL (5–15 min), explicit algorithm allowlist (reject `alg: none`), and rotating refresh tokens with server-side revocation support.

---

## 3. Authorization & Input Boundaries

* **Prevent BOLA / IDOR (Broken Object Level Authorization):** On every read/write by ID, verify the authenticated principal owns or has explicit permission on that exact record/tenant (scope queries by `tenant_id` / `owner_id`).
* **Strict Boundary Validation (Whitelist):** Validate all request params, headers, bodies, and file uploads against typed schemas (Zod, class-validator, Pydantic, Dart models). Reject unknown fields to prevent **Mass Assignment**.
* **File Uploads & Paths:** Validate MIME/magic bytes, enforce size caps, store outside web root with generated filenames, and sanitize paths to prevent **Path Traversal** (`../`).

---

## 4. Injection, Web & Supply-Chain Defenses

* **SQL / NoSQL / Command Injection:** Always use parameterized queries/prepared statements and argument arrays (`subprocess.run([...])`, never `shell=True` with untrusted input).
* **XSS & CSRF:** Contextual output escaping, avoid raw HTML sinks (`innerHTML` / `dangerouslySetInnerHTML`) without strict sanitization, enforce **Content Security Policy (CSP)**, and protect state-changing cookie endpoints against CSRF.
* **SSRF Prevention:** Validate and allowlist outbound URLs/hosts; block private/link-local IP ranges (`127.0.0.0/8`, `169.254.169.254`, `10.0.0.0/8`).
* **Log & Error Hygiene:** Never log passwords, tokens, authorization headers, or raw sensitive PII. Return safe client error messages without stack traces or internal SQL details.
* **Dependency Integrity:** Commit lockfiles (`package-lock.json`, `pnpm-lock.yaml`, `pubspec.lock`, `uv.lock`) and audit vulnerabilities regularly.
