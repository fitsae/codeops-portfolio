import { io } from 'socket.io-client';

const BASE = 'http://localhost:3000';
const NS = `${BASE}/orders`; // <-- the gateway's namespace
const PASSWORD = process.env.PASS ?? '123';

async function login(email) {
  const r = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD }),
  });
  const j = await r.json();
  if (!j.accessToken)
    throw new Error(`login ${email} failed: ${JSON.stringify(j)}`);
  return j.accessToken;
}

async function patchStatus(token, orderId, status) {
  const r = await fetch(`${BASE}/api/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status }),
  });
  return r.status;
}

const [tokAbebe, tokSara, tokStaff] = await Promise.all([
  login('abebe@addiseats.test'), // owns order 1 (seed customerId u-1)
  login('sara@addiseats.test'), // owns order 3 (seed customerId u-2)
  login('selam@addiseats.test'), // staff — bypasses policy
]);

const events = { A: [], B: [] };

function connect(name, token) {
  return new Promise((resolve, reject) => {
    const s = io(NS, { auth: { token }, transports: ['websocket'] });
    let settled = false;
    s.on('connect', () => {
      console.log(`[${name}] connected id=${s.id}`);
      if (!settled) {
        settled = true;
        resolve(s);
      }
    });
    s.on('connect_error', (e) => {
      console.log(`[${name}] connect_error: ${e.message}`);
      if (!settled) {
        settled = true;
        reject(e);
      }
    });
    s.on('auth_error', (p) => {
      console.log(`[${name}] auth_error:`, JSON.stringify(p));
      if (!settled) {
        settled = true;
        reject(new Error('auth_error'));
      }
    });
    s.on('exception', (e) =>
      console.log(`[${name}] exception:`, JSON.stringify(e)),
    );
    s.on('disconnect', (reason) =>
      console.log(`[${name}] disconnected: ${reason}`),
    );
    s.onAny((ev, ...args) => {
      if (ev === 'exception') return;
      events[name].push({ ev, args });
      console.log(`[${name}] EVENT ${ev}`, JSON.stringify(args).slice(0, 300));
    });
  });
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const A = await connect('A', tokAbebe);
const B = await connect('B', tokSara);
await wait(800); // let handleConnection joins settle

let fails = 0;
function check(label, cond) {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}`);
  if (!cond) fails++;
}
function clearEvents() {
  events.A.length = 0;
  events.B.length = 0;
}
function gotOrderEvent(name, orderId) {
  return events[name].some(
    (e) => e.ev === 'order.status_changed' && e.args[0]?.orderId === orderId,
  );
}

// 1) Order 1 (Abebe's) — only A receives it
clearEvents();
console.log('--- trigger order 1 (Abebe owns) ---');
console.log('status ->', await patchStatus(tokStaff, 1, 'PREPARING'));
await wait(1500);
check('order 1: A received the event', gotOrderEvent('A', 1));
check('order 1: B did NOT receive it', !gotOrderEvent('B', 1));

// 2) Order 3 (Sara's) — only B receives it (also proves B's socket is alive)
clearEvents();
console.log('--- trigger order 3 (Sara owns) ---');
console.log('status ->', await patchStatus(tokStaff, 3, 'DELIVERED'));
await wait(1500);
check('order 3: B received the event', gotOrderEvent('B', 3));
check('order 3: A did NOT receive it', !gotOrderEvent('A', 3));

// 3) Negative: Sara tries to watch Abebe's order — gateway must refuse
async function tryWatchOrder(socket, orderId) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (r) => {
      if (!done) {
        done = true;
        resolve(r);
      }
    };
    const t = setTimeout(() => finish({ timedOut: true }), 3000);
    const onExc = (e) => {
      clearTimeout(t);
      socket.off('exception', onExc);
      finish({ exception: e });
    };
    socket.on('exception', onExc);
    socket.emit('watchOrder', { orderId }, (ack) => {
      clearTimeout(t);
      socket.off('exception', onExc);
      finish({ ack });
    });
  });
}

const refused = await tryWatchOrder(B, 1);
console.log('watchOrder(1) as Sara ->', JSON.stringify(refused));
check(
  'Sara cannot watchOrder(order 1)',
  Boolean(refused.exception) || refused.ack?.status === 'error',
);

const allowed = await tryWatchOrder(B, 3);
console.log('watchOrder(3) as Sara ->', JSON.stringify(allowed));
check('Sara can watchOrder(her own order 3)', allowed.ack?.ok === true);

A.close();
B.close();
console.log(
  fails === 0
    ? '\nPASS — room targeting verified'
    : `\nFAIL — ${fails} check(s) failed`,
);
process.exit(fails === 0 ? 0 : 1);
