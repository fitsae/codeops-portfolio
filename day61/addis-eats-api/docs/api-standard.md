# Addis Eats API Standard

## Base URL

`http://localhost:3000`

## Success responses

Single items return the object directly. Lists return a paginated envelope:

```json
{
  "data": [],
  "meta": { "page": 1, "limit": 10, "total": 0, "totalPages": 0 }
}
```

## Error responses

All errors use the same shape, produced by `AllExceptionsFilter`:

```json
{
  "statusCode": 404,
  "path": "/dishes/99",
  "timestamp": "2026-12-03T10:00:00.000Z",
  "message": "Dish with id 99 not found"
}
```

## Status codes

- `200` OK
- `201` Created
- `400` Validation failed or invalid state transition
- `404` Resource not found
- `500` Unexpected server error

## Query parameters

- `page`: integer, minimum 1, default 1
- `limit`: integer, 1 to 100, default 10
- `status`: one of `PENDING`, `PREPARING`, `DELIVERED`, `CANCELLED` (orders only)

## Phone numbers

Telebirr numbers must match `09XXXXXXXX` or `2519XXXXXXXX`.
