# Addis Eats API Standard — v1

The contract this API follows. Any endpoint that does not match the
rules below is either a bug or a deviation documented in the same
section.

---

## 1. Naming

**Collections are plural, lowercase, kebab-case.**

| Resource                   | Correct            | Wrong                                 |
| -------------------------- | ------------------ | ------------------------------------- |
| Orders                     | `/orders`          | `/order`, `/Orders`                   |
| Restaurants                | `/restaurants`     | `/restaurant`, `/restaurantList`      |
| Multi-word future resource | `/delivery-orders` | `/deliveryOrders`, `/delivery_orders` |

**IDs are path parameters, placed after the resource name.**

| Correct                   | Wrong                    |
| ------------------------- | ------------------------ |
| `/orders/o-1`             | `/orders?id=o-1`         |
| `/restaurants/r-1/orders` | `/restaurant-orders/r-1` |

**Nested resources for parent-child relationships.** A collection owned
by a parent is expressed as `/parents/{id}/children`, not
`/children?parentId=...`.

| Correct                   | Wrong                      |
| ------------------------- | -------------------------- |
| `/restaurants/r-1/orders` | `/orders?restaurantId=r-1` |

Both forms are valid REST. This API chooses nesting because the parent
is required for the route to make sense — a restaurantless order list
is a different resource.

**No verbs in URLs.** The HTTP method carries the verb.

| Correct                    | Wrong                          |
| -------------------------- | ------------------------------ |
| `POST /orders`             | `POST /createOrder`            |
| `PATCH /orders/o-1/status` | `POST /orders/o-1/markAsReady` |
| `DELETE /orders/o-1`       | `POST /orders/o-1/delete`      |

**One exception, kept from Day 56:** `GET /orders/pending` is a
convenience alias for `GET /orders?status=PENDING`. It exists because
"pending orders" is the single most common filter and a short path is
easier to discover than a query parameter. The canonical filter form is
`?status=PENDING`; `/pending` is an optimization, not a different
resource. If a filter ever needs to combine two statuses, use the query
form — `/pending` cannot express `status=PENDING,CONFIRMED`.

---

## 2. Versioning

**Every route is versioned in the URL, under `/api/vN/`.**

| Route                     | Serves                                   |
| ------------------------- | ---------------------------------------- |
| `GET /api/v1/orders`      | v1                                       |
| `GET /api/v1/orders/:id`  | v1                                       |
| `GET /api/v1/restaurants` | v1                                       |
| `GET /api/orders`         | **404** — unversioned paths do not exist |

**Break-before-bump.** A change that removes a field, renames a field,
or changes a field's type requires a new version. Additive changes
(adding an optional field, adding a new endpoint) can ship in the
current version without a bump.

**Deprecation window.** When a new version ships, the old version
remains available for at least one release cycle. During that window,
every response on the old version includes a `Deprecation` header.

---

## 3. Methods

Each HTTP method has one job. No method borrows another's.

| Method   | Job                                             | Idempotent?                     | Response         |
| -------- | ----------------------------------------------- | ------------------------------- | ---------------- |
| `GET`    | Read. Never mutates.                            | ✅                              | 200              |
| `POST`   | Create a new resource.                          | ❌ (creating twice creates two) | 201 + `Location` |
| `PATCH`  | Update part of an existing resource.            | ✅                              | 200              |
| `PUT`    | Replace the whole resource. _(Not used in v1.)_ | ✅                              | 200              |
| `DELETE` | Remove a resource.                              | ✅ (deleting twice is success)  | 204              |

**PATCH on a sub-resource.** Status changes go through
`PATCH /orders/:id/status` rather than `PATCH /orders/:id` with a body
containing only `status`. Both are valid. This API uses the
sub-resource form because:

- It makes the intent explicit in the URL — the caller is changing the
  state machine, not editing an arbitrary field.
- It can be validated against a narrower DTO — `UpdateStatusDto` only
  knows about `status`, so it can't accidentally accept a
  `customerPhone` change.

**DELETE on the second call.** A second `DELETE /orders/o-1` returns
204, not 404. The resource being gone is the desired end state. A 404
would force the client to distinguish "already gone (fine)" from
"never existed (maybe a bug)" — two cases the server cannot tell apart
in a distributed system.

---

## 4. Response shapes

**Errors** use exactly five fields:

```json
{
  "statusCode": 400,
  "message": ["field-level error"],
  "path": "/api/v1/orders?limit=999",
  "timestamp": "2026-11-17T10:15:32.442Z",
  "requestId": "b8c9e0f1-2a3b-4c5d-6e7f-8a9b0c1d2e3f"
}
```
