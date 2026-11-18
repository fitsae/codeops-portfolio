#!/usr/bin/env bash
set -uo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000}"
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

pass=0
fail=0

check() {
  local file="$1"
  local expected_status="$2"
  local response http_code body

  response=$(curl -s -w "\n%{http_code}" \
    -X POST "$BASE_URL/api/orders" \
    -H "Content-Type: application/json" \
    --data-binary "@$DIR/$file")

  http_code=$(printf '%s' "$response" | tail -n1)
  body=$(printf '%s' "$response" | sed '$d')

  if [ "$http_code" != "$expected_status" ]; then
    echo "FAIL  $file  (expected $expected_status, got $http_code)"
    echo "      body: $body"
    fail=$((fail+1))
    return
  fi

  for key in statusCode message path timestamp requestId; do
    if ! printf '%s' "$body" | grep -q "\"$key\""; then
      echo "FAIL  $file  (missing field $key)"
      echo "      body: $body"
      fail=$((fail+1))
      return
    fi
  done

  echo "PASS  $file  ($http_code)"
  pass=$((pass+1))
}

echo "=== 12 bad requests ==="
check "bad-requests/01-missing-phone.json"            400
check "bad-requests/02-invalid-phone.json"            400
check "bad-requests/03-empty-lines.json"              400
check "bad-requests/04-missing-dish-id.json"          400
check "bad-requests/05-zero-quantity.json"            400
check "bad-requests/06-fractional-quantity.json"      400
check "bad-requests/07-invalid-payment.json"          400
check "bad-requests/08-delivery-no-address.json"      400
check "bad-requests/09-unknown-field.json"            400
check "bad-requests/10-negative-tip.json"             400
check "bad-requests/11-nonexistent-restaurant.json"   404
check "bad-requests/12-unavailable-dish.json"         409

echo
echo "=== Forced TypeError ==="
response=$(curl -s -w "\n%{http_code}" \
  -X POST "$BASE_URL/api/orders?__forceError=type" \
  -H "Content-Type: application/json" \
  -d '{"restaurantId":"r-1","customerPhone":"0911234567","paymentMethod":"TELEBIRR","deliveryType":"PICKUP","lines":[{"dishId":"d-1","quantity":1}]}')

http_code=$(printf '%s' "$response" | tail -n1)
body=$(printf '%s' "$response" | sed '$d')

leaked=0
printf '%s' "$body" | grep -qi "TypeError"      && leaked=1
printf '%s' "$body" | grep -qi "ReferenceError" && leaked=1
printf '%s' "$body" | grep -qi 'at .*\.ts:'     && leaked=1
printf '%s' "$body" | grep -qi '"stack"'        && leaked=1

if [ "$http_code" = "500" ] \
   && printf '%s' "$body" | grep -q "Something went wrong on our side" \
   && [ "$leaked" -eq 0 ]; then
  echo "PASS  forced TypeError → 500 (no stack, no class name)"
  pass=$((pass+1))
else
  echo "FAIL  forced TypeError"
  echo "      code: $http_code"
  echo "      body: $body"
  fail=$((fail+1))
fi

echo
echo "=== Summary: $pass passed, $fail failed ==="
[ "$fail" -eq 0 ] && exit 0 || exit 1