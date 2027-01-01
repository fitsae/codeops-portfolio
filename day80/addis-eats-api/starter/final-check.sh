#!/usr/bin/env bash
# Day 74 — The last thirty minutes. Template.
set -u
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
PASS_WORD="${PASS:-123}"
LOG_FILE="${LOG_FILE:-/tmp/addis-eats-final-server.log}"
FAIL=0
green() { printf '  ok   %s\n' "$1"; }
red()   { printf '  FAIL %s\n' "$1"; FAIL=$((FAIL+1)); }

echo "== Node =="; node -v && green "node available" || red "node not found"
echo "== .env =="; [ -f .env ] && green ".env exists" || { red ".env missing — cp .env.example .env"; exit 1; }
echo "== Redis / Memurai =="
if command -v memurai-cli >/dev/null 2>&1 && memurai-cli ping >/dev/null 2>&1; then green "memurai-cli ping → PONG"
elif command -v redis-cli >/dev/null 2>&1 && redis-cli ping >/dev/null 2>&1; then green "redis-cli ping → PONG"
else red "Redis/Memurai not reachable"; fi
echo "== Build =="; npm run build >/dev/null 2>&1 && green "npm run build" || red "npm run build failed"
echo "== Export openapi.json =="; node dist/main.js --export-only; [ -f openapi.json ] && green "openapi.json exists" || red "openapi.json missing"
echo "== Seed =="; npm run seed >/dev/null 2>&1 && green "seed ran" || red "seed failed"
echo "== Start server =="
PIDS=$(netstat -ano 2>/dev/null | grep ':3000 ' | awk '{print $5}' | sort -u || true)
for pid in $PIDS; do taskkill //F //PID "$pid" >/dev/null 2>&1 || true; done
node dist/main.js > "$LOG_FILE" 2>&1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null || true' EXIT
UP=0; for i in $(seq 1 30); do curl -s -o /dev/null http://localhost:3000/api/probe/health && { UP=1; break; }; sleep 1; done
[ "$UP" = "1" ] && green "server up" || red "server did not start within 30s"
curl -s -o /dev/null -w "  docs: %{http_code}\n" http://localhost:3000/docs
echo "== Unit tests =="; npm test >/dev/null 2>&1 && green "unit tests" || red "unit tests failed"
echo "== Newman =="; npm run test:api >/dev/null 2>&1 && green "npm run test:api" || red "npm run test:api failed"
echo "== Authz matrix =="; PASS="$PASS_WORD" bash scripts/authz-matrix.sh >/dev/null 2>&1 && green "authz-matrix.sh (0 FAIL)" || red "authz-matrix.sh failed"
echo "== Attack suite =="; PASS="$PASS_WORD" bash scripts/attack.sh >/dev/null 2>&1 && green "attack.sh (0 FAIL)" || red "attack.sh failed"
echo "== Log hygiene =="
grep -nE 'eyJ|@|\+251' "$LOG_FILE" >/dev/null 2>&1 && red "sensitive pattern in log" || green "log redaction ok"
echo "== Git status =="
[ -z "$(git status --porcelain)" ] && green "git clean" || { echo "  uncommitted changes:"; git status --porcelain | sed 's/^/    /'; }
echo
[ "$FAIL" -eq 0 ] && echo "ALL GREEN — stop, close the laptop." || echo "$FAIL failure(s) — fix or record in GAPS.md before tomorrow."
exit "$FAIL"