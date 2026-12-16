# Gaps

Each entry says what is missing, why it is open, what it affects, and the next step.

## 1. Data is in memory

- **What:** Users, orders, and support messages are held in process memory.
- **Why open:** No database was in scope for Days 55 to 70.
- **Affects:** Everything resets on restart. Jobs in Redis survive, but the orders they refer to may not.
- **Next step:** Add a repository backed by a database, behind the existing tokens.

## 2. Mail is development only

- **What:** Confirmation email is written to tmp/mail. The dev endpoint lists it.
- **Why open:** A real mail provider needs credentials, which are not committed.
- **Affects:** No real email is sent.
- **Next step:** Add a provider class behind the MAILER token, and select it in config.

## 3. Staff cannot cancel orders

- **What:** The policy lets staff do anything, but the cancel route accepts customers only, so a staff cancel is refused with 403.
- **Why open:** The decision is not yet written into api-standard.md.
- **Affects:** Staff cannot cancel on a customer's behalf.
- **Next step:** Decide. Either add staff to the cancel route, or keep the refusal and state it in the standard.

## 4. Triage is measured only on the fake

- **What:** Classification uses keyword rules unless AI_API_KEY is set. The 20-case score is 100% on the fake.
- **Why open:** No provider key is committed, by design.
- **Affects:** The score says nothing about a real model's accuracy.
- **Next step:** Set AI_API_KEY, run `npm test -- triage`, and record the real score here.

## 5. One process only

- **What:** Live sockets, the dev outbox, and the rate limiter all keep state in one process.
- **Why open:** Only Redis is shared, and only for queues and the send mark.
- **Affects:** Two server instances would break live updates and login limits.
- **Next step:** Use a Redis adapter for Socket.IO and Redis storage for the throttler.
