# GAPS

Known gaps at the end of Day 74. Section 7 in `DESIGN.md` has zero open rows; the not-built and deliberately deferred items from that table are recorded here.

1. **Order status transition rules are not enforced** (DESIGN Section 7 row 1). The policy checks the next status by role only. It does not enforce the T1–T6 sequence, does not prevent `DELIVERED` or `CANCELLED` being changed, and returns no `409` for an illegal transition. Not built.
2. **Restaurant cannot cancel a `PREPARING` order (T5)** (row 2). Restaurants can set `PREPARING` only; cancellation is customer-only. Not built.
3. **Order lines do not capture a price at order time** (row 3). Orders store only `totalSantim`; duplicate dish IDs are accepted; price history is lost. Not built.
4. **Logout does not clear a refresh-token hash** (row 11). `POST /auth/logout` returns `204` for a valid token and `401` without one, but there is no server-side refresh-hash store to revoke. Clients discard tokens. Deliberately refused for Module 4.
5. **Staff cannot cancel orders** (row 12). Staff pass the order policy and can set status, but the cancel route is customer-only. Deliberately refused: cancellation is a customer action; staff status override is separate.
6. **Persistence is in-memory for Module 4**. Repositories and support messages reset on restart; Redis/Memurai holds queues and send marks only. Module 5 replaces these stores.
