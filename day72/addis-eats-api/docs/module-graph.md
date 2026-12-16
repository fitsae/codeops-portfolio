# Module graph

Layers, top to bottom:

1. **Infrastructure:** ConfigModule, LoggerModule, EventEmitterModule, ScheduleModule, ThrottlerModule, QueueModule (Redis), MonitoringModule.
2. **Domain:** AuthModule, CatalogModule, RestaurantsModule, DishesModule, NotificationsModule, OrdersModule, ImagesModule.
3. **Asynchronous work and delivery:** SupportModule, MaintenanceModule, GatewayModule, ProbeModule.

Arrows point from a module to the modules it imports. The main ones:

- OrdersModule uses NotificationsModule (confirmation email) and emits events that GatewayModule listens to.
- NotificationsModule and SupportModule use QueueModule (Redis).
- SupportModule uses TriageModule, which uses AiModule.
- MaintenanceModule uses SupportModule, to re-queue unclassified messages.
- GatewayModule uses AuthModule (token checks) and OrdersModule (policy and orders).
