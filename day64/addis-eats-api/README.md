# Addis Eats API

NestJS API for restaurants, dishes, orders and images in Addis Ababa. Data is held in memory and resets when the server restarts.

## Run

```bash
npm install
cp .env.example .env        # then fill in the values
npm run start:dev
```

Swagger UI is at `http://localhost:3000/docs` (development only).

## Configuration

| Key                                         | Purpose                                                                  |
| ------------------------------------------- | ------------------------------------------------------------------------ |
| `PORT`                                      | Port to listen on (default 3000)                                         |
| `NODE_ENV`                                  | `development` shows `/docs` and pretty logs. `production` hides `/docs`. |
| `LOG_LEVEL`                                 | Log level, for example `info`                                            |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`   | Token signing keys. Never commit these.                                  |
| `ACCESS_TTL_SECONDS`, `REFRESH_TTL_SECONDS` | Token lifetimes                                                          |
| `SEED_PASSWORD`                             | Password for the seeded users                                            |
| `CORS_ORIGINS`                              | Comma-separated list of allowed browser origins                          |
| `APP_URL`, `MAILER`                         | Used for order confirmation mail                                         |

## Seeded users

| Email                | Role                      |
| -------------------- | ------------------------- |
| abebe@addiseats.test | customer                  |
| sara@addiseats.test  | customer                  |
| dawit@addiseats.test | courier                   |
| hanna@addiseats.test | restaurant (restaurant 1) |
| selam@addiseats.test | staff                     |

## Main routes (all under `/api`)

| Method | Path                                             | Access                       |
| ------ | ------------------------------------------------ | ---------------------------- |
| POST   | `/auth/register`, `/auth/login`, `/auth/refresh` | Public                       |
| GET    | `/auth/me`                                       | Any signed-in user           |
| GET    | `/restaurants`, `/restaurants/:id`               | Public                       |
| GET    | `/dishes`, `/dishes/:id`                         | Public                       |
| POST   | `/dishes`                                        | Restaurant owner, staff      |
| GET    | `/orders`, `/orders/:id`                         | Signed in, filtered by role  |
| POST   | `/orders/:id/cancel`                             | Customer, while PENDING      |
| PATCH  | `/orders/:id/status`                             | Courier or restaurant, staff |
| POST   | `/restaurants/:id/image`, `/dishes/:id/image`    | Restaurant owner, staff      |

## Tests

```bash
npm run build      # strict TypeScript
npm test           # policy specs
```

Curl checks for each day are in `curl-tests-day64.bat` (Windows) and `curl-tests.sh` (Git Bash). Security checks are in `attack.sh`, and the upload checks are in `upload-matrix.sh`.

## Known gaps

- Restaurant and dish data is in memory. Dishes added with `POST /dishes` are not visible to the order and image code, which still reads `CatalogRepository`. Merging the two sources is the next step.
- `POST /orders` and the paged order list from Day 56 are not in this project yet.
- Logs record request bodies on purpose for the Day 60 demo. Remove that before real use.
