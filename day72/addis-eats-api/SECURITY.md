# Security findings: Addis Eats API

Run date: ____
Server restarted before the run: yes / no
Command: PASS=... bash attack.sh

| #   | Attack                  | Expected                          | First run result | What happened | Change made | Rerun result |
| --- | ----------------------- | --------------------------------- | ---------------- | ------------- | ----------- | ------------ |
| 1   | Six wrong logins        | 429 with Retry-After on the sixth |                  |               |             |              |
| 2   | Roles in register body  | 400                               |                  |               |             |              |
| 3   | Object instead of email | 400                               |                  |               |             |              |
| 4   | 20 KB body              | 413                               |                  |               |             |              |
| 5   | Malformed JSON          | 400, no stack                     |                  |               |             |              |
| 6   | Forged token            | 401                               |                  |               |             |              |
| 7   | Cross-origin request    | No allow-origin for evil origin   |                  |               |             |              |
| 8   | Fingerprint headers     | No X-Powered-By, HSTS present     |                  |               |             |              |
| 9   | Unknown route           | 404, no stack                     |                  |               |             |              |
| 10  | 301 reads in a minute   | 429 during flood                  |                  |               |             |              |

## Deliberate trade-offs

- CSP is off so Swagger UI at /docs can load. The API serves JSON only, so the risk is low, but it is still a relaxed setting.
- The global limit is 300 a minute per IP. Criterion 3 says 400 reads must be fine. Current result: ____

## Known gaps

- Throttle counters are in memory, so they reset on restart and do not work across several server instances.
- Logging still records request bodies (Day 60). Remove that before real orders go live.
