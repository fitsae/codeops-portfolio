#!/usr/bin/env bash
# Usage: bash check-logs.sh server.log
LOG="${1:?usage: check-logs.sh <logfile>}"
PATTERN='dev-secret-key-123|\$argon2|eyJ[A-Za-z0-9_-]{10,}|secret-token-xyz|0911234567|\+?2519[0-9]{8}|09[0-9]{8}|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}'

if grep -E -n "$PATTERN" "$LOG"; then
  echo "FAIL: unredacted secret, hash, token, phone number or email found above"
  exit 1
fi
echo "PASS: no secret, hash, token, phone number or email in $LOG"