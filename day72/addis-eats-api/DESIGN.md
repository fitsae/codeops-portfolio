# Addis Eats — Design

Written on Day 71 from the Day 70 code. Section 3 is checked by `bash scripts/endpoints.sh`.

## 1 Purpose and scope

Addis Eats is a backend for food ordering in Addis Ababa. Customers order from restaurants, restaurant staff accept and prepare orders, couriers deliver them, and staff handle support messages. The API serves a web client and a live order view over WebSocket. It is built with NestJS on Node 22. Data is held in memory, and Redis runs background jobs.

**Out of scope:** payments and refunds (totals are recorded, not charged), a database (arrives in Module 5), real email delivery, production hosting, more than one server instance, and real AI classification (the keyword provider is the default).

## 2 Data model

The restaurant is still a stand-in in `CatalogRepository`, not a table. The diagram shows the shape the API needs.

```mermaid
erDiagram
    USER ||--o{ ORDER : "places"
    USER |o--o{ ORDER : "delivers (optional)"
    RESTAURANT ||--o{ ORDER : "receives"
    RESTAURANT ||--o{ DISH : "offers"
    RESTAURANT |o--o| USER : "managed by (optional)"

    USER {
        string id PK
        string email
        string passwordHash
        string refreshHash
        string roles
        int restaurantId FK "optional"
    }
    RESTAURANT {
        int id PK
        string name
    }
    DISH {
        int id PK
        int restaurantId FK
        string name
        int priceSantim
    }
    ORDER {
        int id PK
        string customerId FK
        int restaurantId FK
        string courierId FK "optional"
        string status
        int totalSantim
    }
    SUPPORT_MESSAGE {
        int id PK
        string name
        string phone
        string message
        string status
        string category
    }
    %% ORDER_LINE is planned, not built. See Section 7, row 3.
```

### Invariants

| #   | Must always be true                                         | Enforced in                                                                                       | Status                           |
| --- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------- |
| I1  | An order has at least one dish                              | `src/orders/dto/create-order.dto.ts` (ArrayNotEmpty)                                              | Enforced                         |
| I2  | A dish appears at most once in an order                     | None. `[3,3]` is accepted and counted twice                                                       | Not enforced (Section 7, row 3)  |
| I3  | The total is computed by the server                         | `src/orders/orders.service.ts`, create. Client `totalSantim` is refused by `forbidNonWhitelisted` | Enforced                         |
| I4  | Every dish belongs to the order's restaurant                | `src/orders/orders.service.ts`, create (400)                                                      | Enforced                         |
| I5  | The restaurant exists before an order is placed             | `src/orders/orders.service.ts`, create (400)                                                      | Enforced                         |
| I6  | Status moves only along the six transitions                 | `src/orders/order.policy.ts` checks the next status by role, not the current status               | Not enforced (Section 7, row 1)  |
| I7  | DELIVERED and CANCELLED are terminal                        | None. Staff can set DELIVERED on a CANCELLED order                                                | Not enforced (Section 7, row 1)  |
| I8  | A customer can cancel only a PENDING order                  | `src/orders/order.policy.ts`, cancel                                                              | Enforced                         |
| I9  | A caller sees only the orders the policy allows             | `src/orders/order.policy.ts`, read, and `findVisibleTo`                                           | Enforced                         |
| I10 | An email address is unique, case-insensitively              | `src/auth/auth.service.ts`, register (409)                                                        | Enforced                         |
| I11 | Passwords and refresh tokens are never returned             | `toPublicUser` and argon2 hashing. Log redaction covers `body.password`                           | Enforced (see Section 7, row 10) |
| I12 | Prices are whole santim, at least 1                         | `src/dishes/dto/create-dish.dto.ts` (IsInt, Min 1)                                                | Enforced                         |
| I13 | An uploaded file is a real JPEG, PNG or WebP                | `src/images/image-detect.ts`, magic bytes                                                         | Enforced                         |
| I14 | Owners change only their own restaurant's images and dishes | `src/images/images.service.ts` (canManage) and `src/dishes/dishes.service.ts`                     | Enforced                         |
| I15 | An order records what was paid per dish                     | None. The order stores only `totalSantim`                                                         | Not enforced (Section 7, row 3)  |

### Status machine

The design defines six transitions. Staff may perform these six and no others. Any other move returns 409.

| #   | From             | To               | Who may make it    |
| --- | ---------------- | ---------------- | ------------------ |
| T1  | PENDING          | PREPARING        | Restaurant (owner) |
| T2  | PENDING          | CANCELLED        | Customer (owner)   |
| T3  | PENDING          | CANCELLED        | Restaurant (owner) |
| T4  | PREPARING        | OUT_FOR_DELIVERY | Courier (assigned) |
| T5  | PREPARING        | CANCELLED        | Restaurant (owner) |
| T6  | OUT_FOR_DELIVERY | DELIVERED        | Courier (assigned) |

DELIVERED and CANCELLED are terminal. A refund would be a new record, not a status.

### Field mapping

| Entity | Field                                                                    | Stored | Returned | Notes                                              |
| ------ | ------------------------------------------------------------------------ | ------ | -------- | -------------------------------------------------- |
| Order  | `id`, `customerId`, `restaurantId`, `courierId`, `status`, `totalSantim` | Yes    | Yes      | `courierId` is optional until assignment           |
| Order  | lines                                                                    | No     | No       | Planned as OrderLine (Section 7, row 3)            |
| User   | `id`, `email`, `name`, `roles`, `restaurantId`                           | Yes    | Yes      | `restaurantId` is set only for restaurant accounts |
| User   | `passwordHash`, `refreshHash`                                            | Yes    | Never    | Hashes stay inside the domain                      |

## 3 API contract

All routes are under `/api`. `429` can occur on any route when the global limit is reached. Every protected route returns `401` without a valid token. JSON bodies are limited to 10 KB.

| Route                    | Method | Auth                             | Success             | Refuses with            |
| ------------------------ | ------ | -------------------------------- | ------------------- | ----------------------- |
| `/auth/register`         | POST   | Public                           | 201 PublicUser      | 400, 409, 429           |
| `/auth/login`            | POST   | Public                           | 200 TokenPair       | 400, 401, 429           |
| `/auth/refresh`          | POST   | Public                           | 200 TokenPair       | 400, 401, 429           |
| `/auth/me`               | GET    | Any user                         | 200 AuthUser        | 401                     |
| `/restaurants`           | GET    | Public                           | 200 array           | None                    |
| `/restaurants/:id`       | GET    | Public                           | 200 Restaurant      | 404                     |
| `/dishes`                | GET    | Public (optional `restaurantId`) | 200 array           | 400                     |
| `/dishes/:id`            | GET    | Public                           | 200 Dish            | 404                     |
| `/dishes`                | POST   | Restaurant (own) or staff        | 201 Dish            | 400, 401, 403           |
| `/orders`                | POST   | Customer                         | 201 Order           | 400, 401, 403           |
| `/orders`                | GET    | Any user (filtered)              | 200 array           | 401                     |
| `/orders/:id`            | GET    | Policy: read                     | 200 Order           | 401, 404                |
| `/orders/:id/cancel`     | POST   | Policy: cancel (customer)        | 201 Order           | 401, 403, 404           |
| `/orders/:id/status`     | PATCH  | Policy: updateStatus             | 200 Order           | 400, 401, 403, 404      |
| `/restaurants/:id/image` | POST   | Restaurant (own) or staff        | 201 image keys      | 401, 403, 404, 413, 422 |
| `/dishes/:id/image`      | POST   | Restaurant (own) or staff        | 201 image keys      | 401, 403, 404, 413, 422 |
| `/support-messages`      | POST   | Public                           | 201 {id, status}    | 400                     |
| `/support-messages/:id`  | GET    | Staff                            | 200 SupportMessage  | 401, 403, 404           |
| `/maintenance/sweep`     | POST   | Staff                            | 202 {queued, jobId} | 401, 403                |
| `/dev/mails`             | GET    | Public (development only)        | 200 array           | 404 outside development |
| `/probe/health`          | GET    | Public                           | 200                 | None                    |
| `/probe/open`            | GET    | Public                           | 200                 | None                    |
| `/probe/block`           | GET    | Public                           | 200                 | None                    |
| `/probe/offload`         | GET    | Public                           | 200                 | None                    |
| `/probe/area`            | GET    | Any user                         | 200 {area}          | 400, 401                |
| `/probe/slow`            | GET    | Any user                         | 200                 | 400, 401, 408           |
| `/probe/staff`           | GET    | Staff                            | 200                 | 401, 403                |
| `/probe/echo`            | POST   | Any user                         | 201 body            | 400, 401, 413           |

The WebSocket namespace `/orders` takes `watchOrder` (refused with "Order not found" when the caller cannot read the order) and pushes `order.status_changed`.

## 4 Architecture

```mermaid
flowchart TD
    H["HTTP and WebSocket<br/>controllers, gateway<br/>translate input and output only"]
    A["Application<br/>services<br/>the rules"]
    D["Domain<br/>OrderPolicy, Order, status values<br/>no framework, no I/O"]
    I["Infrastructure<br/>repositories, storage, mailer, AI, Redis"]
    H --> A
    A --> D
    A --> I
```

```mermaid
flowchart LR
    Orders --> Notifications
    Orders --> Catalog
    Orders -. order.status_changed .-> Gateway
    Gateway --> Auth
    Gateway --> Orders
    Notifications --> Queue
    Notifications --> Auth
    Support --> Triage --> AI
    Support --> Queue
    Maintenance --> Support
    Images --> Catalog
    Dishes --> Catalog
    Restaurants --> Catalog
```

Known layer violations: `OrderPolicy` imports the `AuthUser` type from the auth module, so the domain depends on auth. `OrdersService` imports `CreateOrderDto`, an HTTP-layer class with validation decorators. `CatalogRepository` is a concrete class, not behind a token.

## 5 Cross-cutting concerns

| Concern        | Mechanism                                                       | One sentence                                                                             |
| -------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Authentication | Global `JwtAuthGuard`, `@Public()` to opt out                   | Every route needs a token unless it says otherwise.                                      |
| Authorisation  | `@Roles()` on the route, `OrderPolicy` for ownership            | Roles are checked at the route, ownership against the resource.                          |
| Validation     | Global `ValidationPipe` with whitelist and forbidNonWhitelisted | Undeclared fields are rejected, not ignored.                                             |
| Errors         | One exception filter                                            | Every failure has the same body: statusCode, error, message, path, timestamp, requestId. |
| Logging        | pino, with redaction                                            | One structured line per request, with the request ID. Secrets are redacted.              |
| Configuration  | One validated module (`src/config/config.ts`)                   | A missing or invalid setting stops the process at startup.                               |
| Rate limiting  | Global throttle, stricter on auth routes                        | 300 requests a minute; 5 a minute on register, login and refresh.                        |
| Async work     | BullMQ queues for durable work; EventEmitter for live pushes    | Work that must not be lost goes to a queue.                                              |

Absent: caching, metrics, tracing, and a root `/health` route (only `/probe/health` exists).

## 6 Decisions

**D1. Money is stored as integer santim.**
Context: floating point cannot represent 0.1 exactly.
Decision: prices, totals and fees are integers of santim. Formatting happens once, at the edge.
Consequence: every money field is named `...Santim`, and a developer must divide by 100 for display.
Status: accepted.

**D2. A stranger's resource returns 404, not 403.**
Context: a 403 lets a caller discover which IDs exist.
Decision: resources the caller cannot read return 404. Actions the caller cannot take on a visible resource return 403.
Consequence: a developer debugging a permission bug sees "not found". The reason is logged only for socket watches, so HTTP refusals need the same logging (Section 7, row 9).
Status: accepted.

**D3. Persistence sits behind repository tokens.**
Context: Module 5 replaces the in-memory data with a database.
Decision: users, orders, dishes and storage are injected through tokens (`USER_REPOSITORY`, `ORDER_REPOSITORY`, `DISH_REPOSITORY`, `STORAGE`).
Consequence: each swap is one provider change. The catalog is not yet behind a token, so it needs the same treatment.
Status: accepted, partly applied.

**D4. A failed notification is retried, not lost.**
Context: the mail provider can fail, and an order must not depend on it.
Decision: confirmations are queued with five attempts and exponential backoff. The worker claims an idempotency mark before sending, so a repeated job sends nothing.
Consequence: if the worker crashes between claiming the mark and sending, that email is lost. Losing one email was judged safer than sending two.
Status: accepted.

**D5. No payments integration.**
Context: a real payment provider needs credentials, legal review, and receipts.
Decision: totals are recorded, not charged. Refunds are not modelled.
Consequence: the system can state what a customer owes but cannot collect it. Any order that needs a payment flow needs a new design.
Status: accepted (scope).

## 7 Known divergences

Each row is dated to the day it is planned to be fixed.

| #   | This document says                                                                               | The code does                                                                                                | Day                                            |
| --- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| 1   | Status moves only through T1 to T6; DELIVERED and CANCELLED are terminal; other moves return 409 | The policy checks the next status by role only. DELIVERED can be set on a CANCELLED order, and no 409 exists | Day 72                                         |
| 2   | Restaurant can cancel a PREPARING order (T5)                                                     | The restaurant can only set PREPARING. Decide: add T5 or remove it from this table                           | Day 72                                         |
| 3   | Orders hold lines with a price captured at order time (I2, I15)                                  | The order stores only `totalSantim`. Duplicate dish IDs are accepted. Price history is lost                  | Day 72                                         |
| 4   | Cancel returns 200                                                                               | `POST /orders/:id/cancel` returns 201 (Nest's default for POST)                                              | Day 72                                         |
| 5   | Every collection returns `Page<T>`                                                               | `/restaurants`, `/dishes` and `/orders` return bare arrays. No `limit`, `offset` or `sort` on orders         | Day 72                                         |
| 6   | A missing upload file returns 400                                                                | It returns 422, because of the `ParseFilePipe` error status                                                  | Day 72                                         |
| 7   | A create returns a `Location` header (Day 57 rule)                                               | No create route sets `Location`. The Day 70 standard drops this without a record                             | Day 72 (restore the rule or record a decision) |
| 8   | Dishes can be edited, and a restaurant's dishes have a route                                     | No `PATCH /dishes/:id` and no `GET /restaurants/:id/dishes`                                                  | Day 73                                         |
| 9   | Refused HTTP requests are logged with their reason                                               | Only socket watch refusals are logged with a reason                                                          | Day 73                                         |
| 10  | Request bodies are not logged                                                                    | The Day 60 demo logs bodies. Redaction covers the known fields                                               | Day 73 (remove before handover)                |
| 11  | Logout clears the refresh hash                                                                   | `POST /auth/logout` does not exist                                                                           | Day 73                                         |
| 12  | Staff can do anything an owner can                                                               | Staff pass the policy but the cancel and status routes refuse some of their actions by role                  | Day 74 (decision record)                       |

## Checks

- Route count: `bash scripts/endpoints.sh | wc -l` → 28.
- Status transitions: `grep -c "^| T[0-9]" DESIGN.md` → 6.
- Decision records: five headings beginning `**D`, each with a Consequence line.
- Divergences: section 7 has 12 dated rows.
- Length: `wc -w DESIGN.md` stays under about 2500 words, which is under five pages.
