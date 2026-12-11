# Addis Eats API

NestJS API for restaurants, dishes, orders, images, support triage, and live order updates for Addis Ababa. Data is held in memory and resets on restart. Redis holds background jobs.

## What it is

- Auth with access and refresh tokens, four roles, and an order policy.
- Public restaurant and dish lists, owner-managed dishes, and role-filtered orders.
- Image uploads with content checks and WebP variants.
- Confirmation email and support triage run as background jobs.
- Live order status over WebSocket, for the right people only.

## Requirements

- Windows, Node.js 22, and npm.
- Memurai, a Redis-compatible server for Windows, running on localhost:6379.
  Check with `memurai-cli ping`, which returns PONG.
- Git Bash, for the scripts in `scripts/` and `postman/`.

## Setup

1. Install dependencies: