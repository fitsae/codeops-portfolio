#!/usr/bin/env bash
# Authorisation matrix: every route by every role, compared with the design table.
# Usage: PASS=your-seed-password bash scripts/authz-matrix.sh   (server must be running)
set -u
API="${API:-http://localhost:3000/api}"
PASS_WORD="${PASS:?set PASS to your SEED_PASSWORD}"
FAIL=0
RESULTS=()

login() {
  curl -s -X POST "$API/auth/login" -H "Content-Type: application/json" \
    -d "{\"email\":\"$1@addiseats.test\",\"password\":\"$PASS_WORD\"}" \
    | node -p "try{JSON.parse(require('fs').readFileSync(0,'utf8')).accessToken||''}catch{''}"
}

CUSTOMER=$(login abebe); COURIER=$(login dawit); REST=$(login hanna); STAFF=$(login selam)

token_for() {
  case "$1" in
    customer)   echo "$CUSTOMER" ;;
    courier)    echo "$COURIER" ;;
    restaurant) echo "$REST" ;;
    staff)      echo "$STAFF" ;;
    none)       echo "" ;;
  esac
}

# cell LABEL METHOD PATH ROLE EXPECTED [BODY]
cell() {
  local label="$1" method="$2" path="$3" role="$4" want="$5" body="${6:-}"
  local tok; tok="$(token_for "$role")"
  local args=(-s -o /dev/null -w "%{http_code}" -X "$method" "$API$path")
  [ -n "$tok" ] && args+=(-H "Authorization: Bearer $tok")
  [ -n "$body" ] && args+=(-H "Content-Type: application/json" -d "$body")
  local got; got="$(curl "${args[@]}")"
  if [ "$got" = "$want" ]; then
    RESULTS+=("ok    $label | $role | $got")
  else
    RESULTS+=("FAIL  $label | $role | want $want got $got"); FAIL=$((FAIL+1))
  fi
}

# --- Public reads -----------------------------------------------------------
cell "GET /restaurants"                 GET    /restaurants                 customer    200
cell "GET /restaurants"                 GET    /restaurants                 none        200
cell "GET /restaurants/:id/dishes"      GET    /restaurants/1/dishes        none        200
cell "GET /restaurants/:id/dishes"      GET    /restaurants/99999/dishes    none        404

# --- Images -----------------------------------------------------------------
cell "POST /restaurants/:id/image"      POST   /restaurants/1/image         customer    403
cell "POST /restaurants/:id/image"      POST   /restaurants/1/image         none        401
cell "POST /restaurants/:id/image"      POST   /restaurants/2/image         restaurant  403
cell "POST /restaurants/:id/image"      POST   /restaurants/99/image        staff       404

# --- Dishes -----------------------------------------------------------------
cell "PATCH /dishes/:id"                PATCH  /dishes/1                    customer    403 '{"priceSantim":1000}'
cell "PATCH /dishes/:id"                PATCH  /dishes/1                    courier     403 '{"priceSantim":1000}'
cell "PATCH /dishes/:id"                PATCH  /dishes/1                    restaurant  200 '{"priceSantim":45000}'
cell "PATCH /dishes/:id"                PATCH  /dishes/7                    restaurant  403 '{"priceSantim":1}'
cell "PATCH /dishes/:id"                PATCH  /dishes/1                    staff       200 '{"priceSantim":45000}'
cell "PATCH /dishes/:id"                PATCH  /dishes/1                    none        401 '{"priceSantim":1000}'
cell "PATCH /dishes/:id"                PATCH  /dishes/999                  staff       404 '{"priceSantim":1000}'
cell "POST /dishes"                     POST   /dishes                      customer    403 '{"name":"X","priceSantim":1000,"restaurantId":1}'
cell "POST /dishes"                     POST   /dishes                      restaurant  201 '{"name":"Matrix Dish","priceSantim":1000,"restaurantId":1}'
cell "POST /dishes"                     POST   /dishes                      none        401 '{"name":"X","priceSantim":1000,"restaurantId":1}'

# --- Orders: create ---------------------------------------------------------
cell "POST /orders"                     POST   /orders                      customer    201 '{"restaurantId":1,"dishIds":[1]}'
cell "POST /orders"                     POST   /orders                      courier     403 '{"restaurantId":1,"dishIds":[1]}'
cell "POST /orders"                     POST   /orders                      restaurant  403 '{"restaurantId":1,"dishIds":[1]}'
cell "POST /orders"                     POST   /orders                      none        401 '{"restaurantId":1,"dishIds":[1]}'

# --- Orders: read -----------------------------------------------------------
cell "GET /orders/:id"                  GET    /orders/1                    customer    200
cell "GET /orders/:id"                  GET    /orders/1                    courier     404
cell "GET /orders/:id"                  GET    /orders/1                    restaurant  200
cell "GET /orders/:id"                  GET    /orders/1                    staff       200
cell "GET /orders/:id"                  GET    /orders/1                    none        401
cell "GET /orders/:id"                  GET    /orders/5                    restaurant  404
# --- Orders: status ---------------------------------------------------------
cell "PATCH /orders/:id/status"         PATCH  /orders/1/status             customer    403 '{"status":"PREPARING"}'
cell "PATCH /orders/:id/status"         PATCH  /orders/1/status             courier     404 '{"status":"DELIVERED"}'
cell "PATCH /orders/:id/status"         PATCH  /orders/1/status             none        401 '{"status":"PREPARING"}'
cell "PATCH /orders/:id/status"         PATCH  /orders/1/status             staff       400 '{"status":"FLYING"}'

# --- Orders: cancel ---------------------------------------------------------
cell "POST /orders/:id/cancel"          POST   /orders/1/cancel             restaurant  403
cell "POST /orders/:id/cancel"          POST   /orders/1/cancel             courier     403
cell "POST /orders/:id/cancel"          POST   /orders/1/cancel             none        401

# --- Auth -------------------------------------------------------------------
cell "POST /auth/logout"                POST   /auth/logout                 none        401
cell "POST /auth/logout"                POST   /auth/logout                 customer    204

# --- Staff-only probe -------------------------------------------------------
cell "GET /probe/staff"                 GET    /probe/staff                 customer    403
cell "GET /probe/staff"                 GET    /probe/staff                 staff       200

printf '%s\n' "${RESULTS[@]}"
echo "----"
echo "cells: ${#RESULTS[@]}   failures: $FAIL"
[ "$FAIL" -eq 0 ]