# Addis Eats — eight-step demonstration

Target: under ten minutes. Read the command and the sentence; do not improvise.

Prerequisites:

- Memurai running (`memurai-cli ping` → `PONG`) or `docker compose up -d redis`
- Terminal 1 open at the repo root
- A browser tab on http://localhost:3000/docs

## The eight steps

### 1. Seed and start

```bash
npm run seed
node dist/main.js > server.log 2>&1 &
sleep 2
```
