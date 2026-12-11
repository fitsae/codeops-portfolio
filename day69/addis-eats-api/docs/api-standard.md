## Refusals: 404 or 403

- If the caller cannot read an order, the API answers 404, the same as for an order that does not exist. A 403 would confirm that the order exists.
- If the caller can read the order but may not act on it, the API answers 403.
