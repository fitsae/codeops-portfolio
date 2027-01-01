#!/usr/bin/env bash
# Day 73 attacks 11 to 13. Usage: PASS=your-seed-password bash scripts/attack-11-13.sh
API="${API:-http://localhost:3000/api}"
PASS_WORD="${PASS:?set PASS to your SEED_PASSWORD}"
FAIL=0

check() {
  local label="$1" want="$2" got="$3"
  if [ "$got" = "$want" ]; then echo "ok    $label ($got)"
  else echo "FAIL  $label (want $want, got $got)"; FAIL=$((FAIL+1)); fi
}

TOK=$(curl -s -X POST "$API/auth/login" -H "Content-Type: application/json" \
  -d "{\"email\":\"hanna@addiseats.test\",\"password\":\"$PASS_WORD\"}" \
  | node -p "try{JSON.parse(require('fs').readFileSync(0,'utf8')).accessToken||''}catch{''}")

# 11: a restaurant editing another restaurant's dish. Dish 7 belongs to restaurant 4.
check "11 edit another restaurant's dish" 403 \
  "$(curl -s -o /dev/null -w '%{http_code}' -X PATCH "$API/dishes/7" \
     -H "Authorization: Bearer $TOK" -H "Content-Type: application/json" -d '{"priceSantim":1}')"

# 12: mass assignment on PATCH. restaurantId is not in UpdateDishDto, so it must be refused.
check "12 mass assignment on PATCH is refused" 400 \
  "$(curl -s -o /dev/null -w '%{http_code}' -X PATCH "$API/dishes/1" \
     -H "Authorization: Bearer $TOK" -H "Content-Type: application/json" -d '{"priceSantim":500,"restaurantId":9}')"

# 13: enumerate the public menu route. A 500 is a failure; 404 is the correct answer for unknown ids.
bad=0
for id in $(seq 1 200); do
  c=$(curl -s -o /dev/null -w '%{http_code}' "$API/restaurants/$id/dishes")
  [ "$c" = "500" ] && bad=$((bad+1))
done
check "13 menu enumeration produces no 500s" 0 "$bad"

echo "failures: $FAIL"
[ "$FAIL" -eq 0 ]