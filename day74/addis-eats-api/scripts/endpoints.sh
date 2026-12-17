#!/usr/bin/env bash
# Lists every API route from the running app's OpenAPI document. Usage: bash scripts/endpoints.sh
BASE="${BASE:-http://localhost:3000}"
curl -s "$BASE/docs-json" | node -e '
let s = "";
process.stdin.on("data", (d) => (s += d)).on("end", () => {
  const doc = JSON.parse(s);
  for (const [path, ops] of Object.entries(doc.paths)) {
    for (const method of Object.keys(ops)) console.log(method.toUpperCase().padEnd(6), path);
  }
});' | sort -k2