# Swagger checklist — six things to look for in /docs

Open http://localhost:3000/docs as a stranger. Fill each row.

| # | What to look for | Before | Fix |
|---|------------------|--------|-----|
| 1 | Routes grouped as "default" (no `@ApiTags`) | ☐ | |
| 2 | Request body reading `{}` (no `@ApiProperty`) | ☐ | |
| 3 | Only 200 responses listed (no failure `@ApiResponse`) | ☐ | |
| 4 | Response schemas missing (no `{ type: DTO }`) | ☐ | |
| 5 | No lock icon (no `addBearerAuth` in builder) | ☐ | |
| 6 | A route absent entirely (controller not seen by Swagger) | ☐ | |

The test: could a frontend developer authenticate, place an order,
and read the failure cases from this page alone — no source code,
no asking you? If they would have to guess at a field name, it is not done.