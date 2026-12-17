# Inventory

Every module in `src/`, what it is for, and the injection tokens it provides. Generated from the Day 70 code. Update it when a module is added or removed.

| Module              | Folder               | Purpose                                                 | Provides or exports                                |
| ------------------- | -------------------- | ------------------------------------------------------- | -------------------------------------------------- |
| ConfigModule        | (library)            | Loads and validates `.env`                              | `ConfigService`, `config` object                   |
| LoggerModule        | (library)            | JSON logs with redaction                                | Logger                                             |
| EventEmitterModule  | (library)            | Application events                                      | `EventEmitter2`                                    |
| ScheduleModule      | (library)            | Cron jobs                                               | Scheduler                                          |
| ThrottlerModule     | (library)            | Rate limits                                             | Throttler                                          |
| QueueModule         | `src/queue/`         | Redis connection and queue setup                        | `REDIS` token                                      |
| MonitoringModule    | `src/monitoring/`    | Event-loop lag every 10 seconds                         | none                                               |
| AuthModule          | `src/auth/`          | Users, tokens, JWT strategy and guard                   | `USER_REPOSITORY`, `JwtModule`                     |
| CatalogModule       | `src/catalog/`       | Stand-in restaurant and dish data                       | `CatalogRepository`                                |
| RestaurantsModule   | `src/restaurants/`   | Public restaurant list and detail                       | none                                               |
| DishesModule        | `src/dishes/`        | Dish list, detail, and owner-managed creation           | `DishesService`, `DISH_REPOSITORY`                 |
| NotificationsModule | `src/notifications/` | Confirmation email through the queue, dev mail endpoint | `NotificationsService`, `MAILER`, `MARK_STORE`     |
| OrdersModule        | `src/orders/`        | Orders, order policy, policy guard, status changes      | `OrdersService`, `OrderPolicy`, `ORDER_REPOSITORY` |
| ImagesModule        | `src/images/`        | Image upload, content check, WebP variants              | `ImagesService`, `STORAGE`                         |
| SupportModule       | `src/support/`       | Support messages and background triage                  | `SupportService`                                   |
| TriageModule        | `src/triage/`        | Classification with a fallback on failure               | `TriageService`, `PROMPT_TEXT`                     |
| AiModule            | `src/ai/`            | Fake or real AI provider, chosen at startup             | `AI_SERVICE`                                       |
| MaintenanceModule   | `src/maintenance/`   | Weekly sweep (enqueues) and staff trigger               | none                                               |
| GatewayModule       | `src/gateway/`       | WebSocket order updates on `/orders`                    | `OrdersGateway`                                    |
| ProbeModule         | `src/probe/`         | Diagnostic routes used by the day checks                | none                                               |

## Dependencies between modules

- OrdersModule depends on NotificationsModule (confirmation email) and CatalogRepository (restaurants and dishes).
- NotificationsModule and SupportModule depend on QueueModule (Redis).
- SupportModule depends on TriageModule, which depends on AiModule.
- MaintenanceModule depends on SupportModule (to re-queue unclassified messages).
- GatewayModule depends on AuthModule (token checks) and OrdersModule (policy and orders).

The dependencies run in one direction. No module imports a module that depends on it, so the graph has no cycles, and `forwardRef` is not needed (audit row 2).

## Injection tokens

| Token              | Defined in                                 | Implemented by                                                      |
| ------------------ | ------------------------------------------ | ------------------------------------------------------------------- |
| `USER_REPOSITORY`  | `src/auth/user.repository.ts`              | `InMemoryUserRepository`                                            |
| `ORDER_REPOSITORY` | `src/orders/order.repository.ts`           | `InMemoryOrderRepository`                                           |
| `DISH_REPOSITORY`  | `src/dishes/dishes.repository.ts`          | `InMemoryDishRepository`                                            |
| `STORAGE`          | `src/storage/storage.interface.ts`         | `LocalStorageService`                                               |
| `MAILER`           | `src/mail/mailer.interface.ts`             | `ConsoleMailerService` or `BrokenMailerService`, chosen by `MAILER` |
| `MARK_STORE`       | `src/notifications/send-mark.store.ts`     | `RedisSendMarkStore`                                                |
| `AI_SERVICE`       | `src/ai/ai.interface.ts`                   | `FakeAiService` or `AnthropicAiService`, chosen by `AI_API_KEY`     |
| `PROMPT_TEXT`      | `src/triage/prompt.loader.ts`              | Text of `prompts/triage.system.md`                                  |
| `REDIS`            | `src/queue/redis.provider.ts`              | ioredis client                                                      |
| `APP_URL`          | `src/notifications/notification.tokens.ts` | Value from config                                                   |

Swapping an implementation means changing one provider line, not the services that use it.

## Queues

| Queue           | Producer                                       | Processor              | Jobs            |
| --------------- | ---------------------------------------------- | ---------------------- | --------------- |
| `notifications` | NotificationsService                           | NotificationsProcessor | `order-placed`  |
| `triage`        | SupportService                                 | TriageProcessor        | `classify`      |
| `maintenance`   | MaintenanceScheduler and MaintenanceController | MaintenanceProcessor   | `sweep-orphans` |

Retry policy for every queue: five attempts with exponential backoff, starting at 1 second (`RETRY_OPTIONS` in `src/queue/queue.names.ts`).

## Routes by module

| Module              | Routes                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------- |
| AuthModule          | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `GET /auth/me`                         |
| RestaurantsModule   | `GET /restaurants`, `GET /restaurants/:id`                                                              |
| DishesModule        | `GET /dishes`, `GET /dishes/:id`, `POST /dishes`                                                        |
| OrdersModule        | `POST /orders`, `GET /orders`, `GET /orders/:id`, `POST /orders/:id/cancel`, `PATCH /orders/:id/status` |
| ImagesModule        | `POST /restaurants/:id/image`, `POST /dishes/:id/image`                                                 |
| SupportModule       | `POST /support-messages`, `GET /support-messages/:id`                                                   |
| MaintenanceModule   | `POST /maintenance/sweep`                                                                               |
| NotificationsModule | `GET /dev/mails` (development only)                                                                     |
| GatewayModule       | WebSocket namespace `/orders`, events `watchOrder` and `order.status_changed`                           |
| ProbeModule         | `/probe/*` diagnostic routes                                                                            |

## Keeping this current

Run `bash scripts/audit.sh` after each change, and check rows 6 and 11 against this table. If `app.module.ts` lists a module that is not here, add it here.
