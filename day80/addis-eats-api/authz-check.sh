#!/usr/bin/env bash
# Run in Git Bash with the server up. Set PASS to SEED_PASSWORD from .env.
BASE="${BASE:-http://localhost:3000/api}"
PASS="${PASS:?set PASS to SEED_PASSWORD}"
JSON='Content-Type: application/json'

token() { curl -s -X POST "$BASE/auth/login" -H "$JSON" -d "{\"email\":\"$1\",\"password\":\"$PASS\"}" \
  | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).accessToken))"; }
expect() { local label="$1" want="$2"; shift 2; local got; got=$(curl -s -o /dev/null -w "%{http_code}" "$@");
  if [ "$got" = "$want" ]; then echo "ok    $label ($got)"; else echo "FAIL  $label want $want got $got"; fi; }
count() { curl -s "$BASE/orders" -H "Authorization: Bearer $1" \
  | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).length))"; }

ABEBE=$(token abebe@addiseats.test); SARA=$(token sara@addiseats.test)
DAWIT=$(token dawit@addiseats.test); HANNA=$(token hanna@addiseats.test)
SELAM=$(token selam@addiseats.test)

# Order matters: the calls below change statuses.
expect "R1 customer reads own order"           200 "$BASE/orders/1" -H "Authorization: Bearer $ABEBE"
expect "stranger order is 404, not 403"        404 "$BASE/orders/3" -H "Authorization: Bearer $ABEBE"
expect "R5 restaurant reads other restaurant"  404 "$BASE/orders/2" -H "Authorization: Bearer $HANNA"
expect "R6 restaurant sets PREPARING"          200 -X PATCH "$BASE/orders/4/status" -H "Authorization: Bearer $HANNA" -H "$JSON" -d '{"status":"PREPARING"}'
expect "R2 customer cancels after PREPARING"   403 -X POST "$BASE/orders/4/cancel" -H "Authorization: Bearer $SARA"
expect "R2 customer cancels own PENDING"       200 -X POST "$BASE/orders/1/cancel" -H "Authorization: Bearer $ABEBE"
expect "R4 courier sets DELIVERED"             200 -X PATCH "$BASE/orders/5/status" -H "Authorization: Bearer $DAWIT" -H "$JSON" -d '{"status":"DELIVERED"}'
expect "R4 courier refused PREPARING"          403 -X PATCH "$BASE/orders/2/status" -H "Authorization: Bearer $DAWIT" -H "$JSON" -d '{"status":"PREPARING"}'
expect "customer refused status change"        403 -X PATCH "$BASE/orders/1/status" -H "Authorization: Bearer $ABEBE" -H "$JSON" -d '{"status":"DELIVERED"}'
expect "staff reads any order"                 200 "$BASE/orders/3" -H "Authorization: Bearer $SELAM"
expect "no token is 401"                       401 "$BASE/orders/1"

echo "--- collection counts (should be 3, 3, 3, 2, 6) ---"
echo "Abebe:   $(count "$ABEBE")"
echo "Sara:    $(count "$SARA")"
echo "Hanna:   $(count "$HANNA")"
echo "Dawit:   $(count "$DAWIT")"
echo "Selam:   $(count "$SELAM")"