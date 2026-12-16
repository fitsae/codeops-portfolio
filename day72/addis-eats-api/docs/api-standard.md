# API standard

## Naming

- Resources are plural nouns: /restaurants, /dishes, /orders, /support-messages.
- Lowercase, hyphens between words.
- Nested resources only where the parent matters: /restaurants/:id/image, /dishes/:id/image.

## Versioning

- All routes are under /api. Versioning (/api/v1) is not applied yet. See docs/GAPS.md.

## Methods

- GET reads, POST creates or triggers an action, PATCH changes part of a resource, DELETE removes.
- POST /orders/:id/cancel and POST /maintenance/sweep are actions. They return 200 or 202.

## Responses

- Success bodies are JSON objects, or arrays for lists.
- Errors use one shape: statusCode, error, message, path, timestamp, requestId.
- Stack traces are never returned.

## Refusals: 404 or 403

- If the caller cannot read a resource, the API answers 404, the same as for a resource that does not exist. A 403 would confirm that it exists.
- If the caller can read it but may not act on it, the API answers 403.
- Role gates (a route only some roles may call) answer 403 before the resource is looked up.

## Status codes

| Code | Meaning in this API                                                       |
| ---- | ------------------------------------------------------------------------- |
| 200  | Success                                                                   |
| 201  | Created                                                                   |
| 202  | Accepted for background work (sweep, support triage)                      |
| 400  | Validation failed, or the request refers to something that does not exist |
| 401  | No valid token, or the token was tampered with or has expired             |
| 403  | Signed in, but the role or ownership does not allow this action           |
| 404  | Does not exist, or the caller cannot see it                               |
| 408  | Handler took longer than 5 seconds                                        |
| 409  | Conflict, for example a duplicate email                                   |
| 413  | Body or upload larger than the limit                                      |
| 422  | File content is not a supported image, or triage output is invalid        |
| 429  | Rate limit exceeded. See Retry-After                                      |

## Query controls

- `limit` (1 to 100), `offset`, `sort` (a leading minus means descending), and `status` and `area` filters on /orders.

## Staff and cancellation

- Staff pass the order policy, but the cancel route accepts customers only. A staff cancel is refused with 403. This is recorded in docs/GAPS.md.
