# Security findings

Append a dated section after every run. Earlier sections are evidence and are never edited.

## 2026-12-16 (Day 73)

Run by: <your name>
Command: `PASS=... bash attack.sh` and `PASS=... bash scripts/attack-11-13.sh`
Server: restarted before the run. Commit: <hash>

| #   | Attack                                  | Expected                        | Result | Note             |
| --- | --------------------------------------- | ------------------------------- | ------ | ---------------- |
| 1   | Brute force login (six wrong passwords) | 429 with Retry-After            |        |                  |
| 2   | roles in a registration body            | 400                             |        |                  |
| 3   | object in place of a value              | 400                             |        |                  |
| 4   | 20 KB body                              | 413                             |        |                  |
| 5   | malformed JSON                          | 400, no stack                   |        |                  |
| 6   | forged token                            | 401                             |        |                  |
| 7   | cross-origin request                    | no allow-origin for evil origin |        |                  |
| 8   | fingerprint headers                     | no X-Powered-By, HSTS present   |        |                  |
| 9   | unknown route                           | 404, no stack                   |        |                  |
| 10  | read flood                              | 429 during flood                |        |                  |
| 11  | edit another restaurant's dish          | 403                             |        | new Day 72 route |
| 12  | mass assignment on PATCH                | 400                             |        | new Day 72 route |
| 13  | menu enumeration                        | no 500s                         |        | new Day 72 route |

Failures, if any: <describe the failure, the fix, and the commit that fixed it>.
