#!/usr/bin/env bash
# Restart the server first. Throttle counters live in memory.
BASE="${BASE:-http://localhost:3000/api}"
PASS="${PASS:?set PASS to SEED_PASSWORD}"
JSON='Content-Type: application/json'
FAKE='eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4In0.bad'

ok()   { echo "ok    $1"; }
fail() { echo "FAIL  $1"; }
check() { # label want got
  if [ "$2" = "$3" ]; then ok "$1 (got $3)"; else fail "$1 (want $2, got $3)"; fi
}
code()  { curl -s -o /dev/null -w "%{http_code}" "$@"; }

echo "== 1. Brute force login: six wrong passwords"
for i in 1 2 3 4 5 6; do
  LAST=$(code -D headers.txt -X POST "$BASE/auth/login" -H "$JSON" -d '{"email":"abebe@addiseats.test","password":"wrong-pass-1"}')
done
check "sixth wrong login is 429" 429 "$LAST"
if grep -qi "^retry-after:" headers.txt; then ok "Retry-After header present"; else fail "Retry-After header missing"; fi

echo "== 2. Mass assignment: roles in registration body"
check "roles field is 400" 400 "$(code -X POST "$BASE/auth/register" -H "$JSON" -d '{"email":"m1@example.com","password":"correct-horse-9","roles":["staff"]}')"

echo "== 3. NoSQL-style object in email field"
check "object instead of email is 400" 400 "$(code -X POST "$BASE/auth/register" -H "$JSON" -d '{"email":{"$ne":null},"password":"correct-horse-9"}')"

echo "== 4. Oversized body"
printf '{"name":"%s"}' "$(head -c 20000 /dev/zero | tr '\0' a)" > big.json
check "20 KB body is 413" 413 "$(code -X POST "$BASE/probe/echo" -H "$JSON" -d @big.json)"

echo "== 5. Malformed JSON (and no stack trace)"
BODY=$(curl -s -X POST "$BASE/probe/echo" -H "$JSON" -d '{"name":')
check "malformed JSON is 400" 400 "$(code -X POST "$BASE/probe/echo" -H "$JSON" -d '{"name":')"
if echo "$BODY" | grep -q "at .*\.ts\|at .*\.js\|stack"; then fail "stack trace in response"; else ok "no stack trace in 400 body"; fi

echo "== 6. Forged access token"
check "forged token is 401" 401 "$(code "$BASE/probe/area?area=bole" -H "Authorization: Bearer $FAKE")"

echo "== 7. Cross-origin request"
EVIL=$(curl -s -D - -o /dev/null "$BASE/probe/health" -H "Origin: https://evil.example" | tr -d '\r' | grep -i "^access-control-allow-origin" || true)
if [ -z "$EVIL" ]; then ok "evil origin gets no Access-Control-Allow-Origin"; else fail "evil origin was allowed: $EVIL"; fi
GOOD=$(curl -s -D - -o /dev/null "$BASE/probe/health" -H "Origin: http://localhost:5500" | tr -d '\r' | grep -i "^access-control-allow-origin" || true)
if [ -n "$GOOD" ]; then ok "allowed origin gets its header"; else fail "allowed origin missing header"; fi

echo "== 8. Fingerprint headers"
HEAD=$(curl -s -D - -o /dev/null "$BASE/probe/health" | tr -d '\r')
if echo "$HEAD" | grep -qi "^x-powered-by"; then fail "X-Powered-By still present"; else ok "X-Powered-By removed"; fi
if echo "$HEAD" | grep -qi "^strict-transport-security"; then ok "HSTS present"; else fail "HSTS missing"; fi

echo "== 9. Unknown route: generic 404, no stack"
NF=$(curl -s "$BASE/does-not-exist")
check "unknown route is 404" 404 "$(code "$BASE/does-not-exist")"
if echo "$NF" | grep -q "stack"; then fail "stack trace on 404"; else ok "no stack trace on 404"; fi

echo "== 10. Read flood: 301 reads with a valid token"
# Waits out the login window (criterion 2 uses it up).
echo "    waiting 61s so the login limit resets..."
sleep 61
TOKEN=$(curl -s -X POST "$BASE/auth/login" -H "$JSON" -d "{\"email\":\"abebe@addiseats.test\",\"password\":\"$PASS\"}" \
  | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).accessToken))")
HIT429=""
for i in $(seq 1 301); do
  C=$(code "$BASE/probe/slow?ms=0" -H "Authorization: Bearer $TOKEN")
  if [ "$C" = "429" ] && [ -z "$HIT429" ]; then HIT429="$i"; fi
done
if [ -n "$HIT429" ]; then ok "flood hit 429 at request $HIT429 of 301"; else fail "no 429 during the flood"; fi