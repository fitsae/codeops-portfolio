cat > docs/swagger-checklist.md <<'EOF'

# Swagger checklist — Day 74

Verified with `node scripts/day74-check.mjs` against the generated `openapi.json`
(28 paths, 25 schemas, 59,979 bytes) and by opening http://localhost:3000/docs
in a browser.

| #   | What I found in /docs        | Because                                                         | Fix                                                                                                                                                                                                                                                                  | After                                                     |
| --- | ---------------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| 1   | Routes grouped as "default"  | No `@ApiTags` on the controller                                 | One `@ApiTags` per controller: auth, restaurants, dishes, orders, images, support, maintenance, dev, probe                                                                                                                                                           | All operations tagged                                     |
| 2   | Request body reading `{}`    | No `@ApiProperty` on the DTO fields                             | `@ApiProperty({ example })` on every DTO in `src/common/dto/api-models.dto.ts` and every request DTO                                                                                                                                                                 | Try-it-out form is usable without reading source          |
| 3   | Every response listed as 200 | No failure decorators                                           | `@ApiBadRequestResponse`, `@ApiUnauthorizedResponse`, `@ApiForbiddenResponse`, `@ApiNotFoundResponse`, `@ApiConflictResponse`, `@ApiTooManyRequestsResponse`, `@ApiPayloadTooLargeResponse`, `@ApiUnprocessableEntityResponse` on the routes from the endpoint table | Every write route documents at least one failure          |
| 4   | Response schemas missing     | No `@ApiOkResponse({ type })` / `@ApiCreatedResponse({ type })` | Response DTOs in `api-models.dto.ts`; each route points at the DTO it returns (or `{ isArray: true }`)                                                                                                                                                               | Schemas rendered in "Example Value" / "Schema" tab        |
| 5   | No lock icon                 | No `addBearerAuth` in the builder                               | `.addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'bearer')` in `swagger.setup.ts`; `@ApiBearerAuth('bearer')` on every protected route                                                                                                       | Authorize button present; protected routes show the lock  |
| 6   | Route absent entirely        | Controller not reached by Swagger                               | `deepScanRoutes: true` in `createDocument`; confirmed every controller is in `AppModule` (or in a module that `AppModule` imports)                                                                                                                                   | 28 paths present; nothing missing from the endpoint table |

## The stranger test

Opened `/docs`, clicked Authorize, pasted a token from `POST /auth/login`,
sent `POST /orders` with the example body, then called `GET /orders/999`
and read the 404 schema. Did not open any source file to do it.

## Exported artifact

`openapi.json` committed at the repository root. Regenerate with:

```bash
npm run build
node dist/main.js --export-only
```
