#!/usr/bin/env bash
# Start the server first. For the expiry step, set ACCESS_TTL_SECONDS=5 in .env,
# restart, run this script, then set it back to 900.
BASE="${BASE:-http://localhost:3000/api}"
WAIT="${WAIT:-6}"
EMAIL="flow$RANDOM$RANDOM@example.com"
PASS="correct-horse-9"
JSON='Content-Type: application/json'

field()  { node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).$1))"; }
status() { curl -s -o /dev/null -w "%{http_code}" "$@"; }
body()   { curl -s "$@"; }

echo "1. register             expect 201: $(status -X POST "$BASE/auth/register" -H "$JSON" -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")"
echo "2. register again       expect 409: $(status -X POST "$BASE/auth/register" -H "$JSON" -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")"
echo "3. wrong password       expect 401: $(status -X POST "$BASE/auth/login" -H "$JSON" -d "{\"email\":\"$EMAIL\",\"password\":\"wrong-pass-1\"}")"

LOGIN=$(body -X POST "$BASE/auth/login" -H "$JSON" -d "{\"email\":\"$EMAIL\",\"password\":\"$PASS\"}")
ACCESS=$(echo "$LOGIN" | field accessToken)
REFRESH=$(echo "$LOGIN" | field refreshToken)
echo "4. login                tokens received (lengths ${#ACCESS}, ${#REFRESH})"
echo "5. /auth/me             expect 200: $(status "$BASE/auth/me" -H "Authorization: Bearer $ACCESS")"

TAMPERED=$(node -e "const [h,p,s]='$ACCESS'.split('.');const o=JSON.parse(Buffer.from(p,'base64url'));o.roles=['staff'];console.log([h,Buffer.from(JSON.stringify(o)).toString('base64url'),s].join('.'))")
echo "6. tampered payload     expect 401: $(status "$BASE/auth/me" -H "Authorization: Bearer $TAMPERED")"

echo "7. waiting ${WAIT}s for the access token to expire..."
sleep "$WAIT"
echo "8. expired token        expect 401: $(status "$BASE/auth/me" -H "Authorization: Bearer $ACCESS")"

REFRESHED=$(body -X POST "$BASE/auth/refresh" -H "$JSON" -d "{\"refreshToken\":\"$REFRESH\"}")
NEW_ACCESS=$(echo "$REFRESHED" | field accessToken)
NEW_REFRESH=$(echo "$REFRESHED" | field refreshToken)
echo "9. refresh              new tokens issued (lengths ${#NEW_ACCESS}, ${#NEW_REFRESH})"
echo "10. new access token    expect 200: $(status "$BASE/auth/me" -H "Authorization: Bearer $NEW_ACCESS")"
echo "11. old refresh reuse   expect 401: $(status -X POST "$BASE/auth/refresh" -H "$JSON" -d "{\"refreshToken\":\"$REFRESH\"}")"
echo "12. new refresh works   expect 200: $(status -X POST "$BASE/auth/refresh" -H "$JSON" -d "{\"refreshToken\":\"$NEW_REFRESH\"}")"
echo "13. no token, open      expect 200: $(status "$BASE/probe/open")"
echo "14. no token, protected expect 401: $(status "$BASE/probe/area?area=bole")"