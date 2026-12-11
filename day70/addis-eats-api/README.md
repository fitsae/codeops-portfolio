# Addis Eats API

NestJS backend for the Addis Eats restaurant-ordering platform. Built
incrementally across Days 55–59 of the CodeOps curriculum.

## Run

    npm install
    npm run start           # http://localhost:3000/api/v1

Every request needs `x-api-key: secret-api-key`.

## Routes (v1)

    GET    /api/v1/restaurants
    GET    /api/v1/restaurants/:id
    GET    /api/v1/restaurants/:id/orders
    GET    /api/v1/dishes                       ?restaurantId=&fields=
    GET    /api/v1/dishes/:id
    POST   /api/v1/dishes
    GET    /api/v1/orders                       ?status=&area=&limit=&offset=&sort=
    GET    /api/v1/orders/pending
    GET    /api/v1/orders/:id
    POST   /api/v1/orders
    PATCH  /api/v1/orders/:id/status
    DELETE /api/v1/orders/:id
    GET    /api/v1/slow                         ?ms=
