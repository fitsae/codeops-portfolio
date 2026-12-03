# Addis Eats API

A NestJS REST API for an Addis Ababa food-delivery service.

## Modules

- **Restaurants**: list restaurants and their dishes
- **Dishes**: list, fetch, and create dishes
- **Orders**: query orders with pagination and status filters

## Features

- Telebirr phone number validation (`09XXXXXXXX` or `2519XXXXXXXX`)
- Pagination helper in `src/pages/page.ts`
- Request validation with `class-validator`

## Getting started

```bash
npm install
npm run start:dev
```

Use `requests-d59.http` with the VS Code REST Client extension to try the endpoints.
