# Expected Responses

Every error response has **exactly five fields**, in this order:

| Field        | Type               | Notes                                                                  |
| ------------ | ------------------ | ---------------------------------------------------------------------- |
| `statusCode` | number             | the HTTP status                                                        |
| `message`    | string \| string[] | single string for non-validation; array of field errors for validation |
| `path`       | string             | request URL path                                                       |
| `timestamp`  | string             | ISO 8601 UTC                                                           |
| `requestId`  | string             | UUID v4, unique per request                                            |

On any 500, `message` is always `"Something went wrong on our side"` — no stack, no exception name, no internal detail.

---

## The twelve

| #   | File                             | Status | `message`                                                                                 |
| --- | -------------------------------- | ------ | ----------------------------------------------------------------------------------------- |
| 1   | `01-missing-phone.json`          | 400    | `["customerPhone must be a TeleBirr mobile number in the format 09XXXXXXXX (10 digits)"]` |
| 2   | `02-invalid-phone.json`          | 400    | `["customerPhone must be a TeleBirr mobile number in the format 09XXXXXXXX (10 digits)"]` |
| 3   | `03-empty-lines.json`            | 400    | `["order must contain at least one line"]`                                                |
| 4   | `04-missing-dish-id.json`        | 400    | `["lines.0.dishId must be a string", "lines.0.dishId must not be empty"]`                 |
| 5   | `05-zero-quantity.json`          | 400    | `["lines.0.quantity must be at least 1"]`                                                 |
| 6   | `06-fractional-quantity.json`    | 400    | `["lines.0.quantity must be an integer number"]`                                          |
| 7   | `07-invalid-payment.json`        | 400    | `["paymentMethod must be one of the following values: TELEBIRR, CASH"]`                   |
| 8   | `08-delivery-no-address.json`    | 400    | `["deliveryAddress is required for DELIVERY orders"]`                                     |
| 9   | `09-unknown-field.json`          | 400    | `["property totalSantim should not exist"]`                                               |
| 10  | `10-negative-tip.json`           | 400    | `["tipSantim must be a whole number of santim between 0 and 500000"]`                     |
| 11  | `11-nonexistent-restaurant.json` | 404    | `"restaurant with id \"r-999\" does not exist"`                                           |
| 12  | `12-unavailable-dish.json`       | 409    | `"dish \"d-3\" is currently unavailable"`                                                 |

## Forced TypeError

| Trigger                               | Status | `message`                            |
| ------------------------------------- | ------ | ------------------------------------ |
| Any valid body + `?__forceError=type` | 500    | `"Something went wrong on our side"` |

No stack trace. No `TypeError`. No `.ts:` reference. No line number.
