# Security & Validation Guide

This document explains what was implemented to harden the URL shortener backend against unsafe URLs, SSRF attacks, redirect loops, route-colliding aliases, and missing HTTP security headers.

---

## Request Flow Overview

When a client sends `POST /api/shorten/url`, the request passes through these layers before anything touches MongoDB:

```text
Incoming Request
  │
  ▼
1. helmet()                 ──► Adds security HTTP response headers
  │
  ▼
2. cors()                   ──► Controls which browser origins can call the API + allow cookies
  │
  ▼
3. express.json()           ──► Parses JSON body & cookies
   cookieParser()
  │
  ▼
4. slidingLimiter           ──► Rate limits requests
  │
  ▼
5. validateUrl(url)         ──► Checks protocol, localhost, private IPs, own domain
  │
  ▼
6. validateAlias(alias)     ──► Checks alphanumeric format (3–30 chars) & reserved words
  │
  ▼
7. MongoDB (Url.exists / Url.create)
```

---

## 1. URL Validator & SSRF Guard (`backend/src/utils/urlValidator.js`)

### Why this is needed
Without strict URL checks, an attacker could submit:
- **`javascript:alert(1)`** or **`data:...`** — if a client or browser later renders or opens that link, it can execute script (XSS).
- **`http://127.0.0.1:3000/...`** or **`http://169.254.169.254/latest/meta-data/`** — **SSRF (Server-Side Request Forgery)** or internal probing if your server or users fetch/follow links into localhost, private LANs, or cloud metadata endpoints.
- **Your own shortener domain (`BASE_URL`)** — creates an infinite redirect loop (short URL points to another short URL on the same host).

### How `validateUrl(url)` works
`validateUrl(url)` returns `{ valid: true }` when safe, or `{ valid: false, message: "..." }` when rejected (with `isValidUrl(url)` kept as a boolean helper):

1. **Type & empty check:** Rejects non-strings or blank strings (`"url is required"`).
2. **URL parsing:** Uses Node's built-in `new URL(url.trim())`. Malformed strings fail immediately.
3. **Protocol allowlist:** Only `"http:"` and `"https:"` are allowed. Protocols like `javascript:`, `file:`, `data:`, and `ftp:` are rejected.
4. **Hostname normalization:** Extracts `parsed.hostname.toLowerCase()` and strips square brackets from IPv6 literals (e.g. `[::1]` → `::1`).
5. **Local & internal domain blocklist (`isBlockedHostname`):**
   - Blocks `localhost`, `localhost.localdomain`, and subdomains ending in `.localhost`, `.local`, or `.internal`.
   - Reads `process.env.BASE_URL` via `getShortenerHost()` and blocks any URL whose hostname matches your own shortener domain.
6. **Private & reserved IP blocklist (`isPrivateOrReservedIp` using `node:net`):**
   - **IPv4 ranges:**
     - `0.0.0.0/8` (unspecified / current network)
     - `10.0.0.0/8` (private network)
     - `100.64.0.0/10` (CGNAT / shared address space)
     - `127.0.0.0/8` (loopback, e.g. `127.0.0.1`)
     - `169.254.0.0/16` (link-local & cloud metadata IP `169.254.169.254`)
     - `172.16.0.0/12` (private network)
     - `192.168.0.0/16` (home/office private LAN)
     - `198.18.0.0/15` (benchmarking) and `224.0.0.0`+ (multicast/reserved)
   - **IPv6 ranges:**
     - `::` and `::1` (unspecified and loopback)
     - `fc00::/7` (Unique Local Addresses)
     - `fe80::/10` (Link-local)
     - `ff00::/8` (Multicast)
     - `::ffff:...` (IPv4-mapped IPv6, such as `::ffff:127.0.0.1`, which `new URL()` normalizes to `::ffff:7f00:1`)

> **Why `new URL()` helps against bypass tricks:** Browsers and `new URL()` normalize alternative IP formats (like integer `http://2130706433` or hex `http://0x7f000001`) into `127.0.0.1` before `parsed.hostname` is checked.

---

## 2. Reserved Words & Alias Validator (`backend/src/utils/aliasValidator.js`)

### Why this is needed
Custom aliases share the URL space with your routes and system endpoints. Allowing arbitrary characters or route names can cause:
- Broken routing or path confusion (spaces, `/`, `?`, `#`).
- Alias squatting on system names (`api`, `admin`, `health`, `login`, `stats`).

### How `validateAlias(alias)` works
`validateAlias(alias)` returns `{ valid: true }` or `{ valid: false, message: "..." }`:

1. **Strict format (`ALIAS_REGEX`):** `/^[a-zA-Z0-9]{3,30}$/` — requires 3–30 alphanumeric characters with no spaces or special symbols.
2. **Case-insensitive blacklist (`RESERVED_WORDS`):** Converts the alias via `alias.toLowerCase()` and checks against a `Set` containing:
   - App routes: `api`, `auth`, `shorten`, `mylist`, `url`, `urls`, `stats`, `health`, `signup`, `login`, `logout`, `current_user`
   - System/common pages: `admin`, `administrator`, `root`, `system`, `dashboard`, `settings`, `profile`, `account`, `user`, `users`, `about`, `help`, `support`, `terms`, `privacy`, `docs`, `swagger`, `status`, `metrics`, `static`, `assets`, `public`, `robots`, `sitemap`, `favicon`

Because the check lowercases before looking up `RESERVED_WORDS`, both `"api"` and `"ADMIN"` are rejected.

---

## 3. HTTP Security Headers & CORS (`backend/src/app.js`)

Both `helmet` and `cors` are mounted at the top of `src/app.js` before `express.json()`, `cookieParser()`, and `/api` routes:

- **`helmet()`**: Automatically sets protective HTTP response headers (for example `X-Content-Type-Options: nosniff`, `X-Frame-Options`, `Cross-Origin-Opener-Policy`, etc.) to mitigate common browser-based attacks.
- **`cors({ origin: corsOrigin, credentials: true })`**:
  - Allows browser apps from approved origins to call your API and send/receive your `httpOnly` `jwt` cookie (`credentials: true`).
  - Reads allowed origins from `process.env.CORS_ORIGIN` (comma-separated) and falls back to `["http://localhost:5173", "http://localhost:3000"]` for local development.

> **Why `origin: "*"` is not used here:** Browsers block `Access-Control-Allow-Origin: *` whenever `credentials: true` (cookies/auth headers) is enabled. Using an explicit origin allowlist keeps cookie authentication working safely.

---

## 4. Route Wiring (`backend/src/routes/shortenRoute.js`)

Inside `POST /api/shorten/url`:
1. `validateUrl(url)` runs first on `req.body?.url`. If invalid, the route immediately returns `400` without touching MongoDB.
2. If `alias` is provided, it ensures `typeof alias === "string"`, trims it, and runs `validateAlias(cleanAlias)`. If invalid or reserved, it returns `400` before `Url.exists(...)` or `Url.create(...)` runs.
3. Only after both validators pass does the route query MongoDB for alias/code uniqueness and create the document.

---

## 5. Automated Tests

- **Unit tests (`backend/src/tests/validators.test.js`):**
  - Verifies `validateUrl` accepts `https://example.com` and `http://example.com/path?a=1`.
  - Verifies `validateUrl` rejects `javascript:alert(1)`, `data:`, `file:`, `http://127.0.0.1:3000`, `http://localhost:3000`, `http://[::1]:3000`, private IPv4 ranges (`10.x`, `172.16.x`, `192.168.x`, `169.254.169.254`), and `BASE_URL`.
  - Verifies `validateAlias` accepts valid alphanumeric aliases (`ReneTv`, `myLink123`) and rejects `"api"`, `"ADMIN"`, `"Health"`, short strings, spaces, and symbols.
- **Integration tests (`backend/src/tests/shorten.test.js`):**
  - Verifies `POST /api/shorten/url` rejects SSRF (`http://127.0.0.1:3000/api/health`), `javascript:alert(1)`, and reserved alias `"ADMIN"` with HTTP `400`.
  - Verifies `GET /api/health` includes `helmet` (`x-content-type-options: nosniff`) and `cors` (`access-control-allow-origin`) headers.
