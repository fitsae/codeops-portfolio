// postman/build-collection.js
// Builds postman/addis-eats.collection.json and checks every request against openapi.json.
// Run with: npm run postman:build
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, 'addis-eats.collection.json');
const OPENAPI = path.join(__dirname, '..', 'openapi.json');

const ERROR_SHAPE = [
  "pm.test('error body has statusCode, error, message, path, timestamp and requestId', () => {",
  '  const b = pm.response.json();',
  "  ['statusCode', 'error', 'message', 'path', 'timestamp', 'requestId'].forEach((k) => pm.expect(b).to.have.property(k));",
  '  pm.expect(pm.response.text()).to.not.match(/\\.ts:\\d+/);',
  '});',
];

const FRESH =
  "pm.environment.set('freshEmail', 'user' + Date.now() + '@example.com');";

const TAMPER = [
  "const t = pm.environment.get('customerToken').split('.');",
  "const toStd = (s) => s.replace(/-/g, '+').replace(/_/g, '/');",
  "const payload = JSON.parse(Buffer.from(toStd(t[1]), 'base64').toString());",
  "payload.roles = ['staff'];",
  "const enc = Buffer.from(JSON.stringify(payload)).toString('base64').replace(/=+$/, '').replace(/\\+/g, '-').replace(/\\//g, '_');",
  "pm.environment.set('tamperedToken', [t[0], enc, t[2]].join('.'));",
];

const TRIAGE_POLL = [
  'const b = pm.response.json();',
  "const tries = Number(pm.environment.get('triagePolls') || 0) + 1;",
  "const done = b.status !== 'PENDING_TRIAGE';",
  'if (!done && tries < 20) {',
  "  pm.environment.set('triagePolls', tries);",
  "  pm.execution.setNextRequest('Poll triage until classified');",
  '} else {',
  "  pm.environment.unset('triagePolls');",
  "  pm.test('triage finished within 20 polls', () => pm.expect(done, 'still PENDING_TRIAGE').to.be.true);",
  "  pm.test('category is one of the five', () => pm.expect(['billing', 'delivery', 'food_quality', 'account', 'other']).to.include(b.category));",
  '}',
];

const MAIL_POLL = [
  'const list = pm.response.json();',
  "const key = 'order-placed:' + pm.environment.get('orderId');",
  'const found = list.filter((m) => m.idempotencyKey === key).length;',
  "const tries = Number(pm.environment.get('mailPolls') || 0) + 1;",
  'if (found === 0 && tries < 20) {',
  "  pm.environment.set('mailPolls', tries);",
  "  pm.execution.setNextRequest('Poll outbox until the order email arrives');",
  '} else {',
  "  pm.environment.unset('mailPolls');",
  "  pm.test('exactly one order email recorded for this order', () => pm.expect(found).to.eql(1));",
  '}',
];

const SAME_LIST_EXCLUDES = (msg) => [
  `pm.test('${msg}', () => pm.expect(pm.response.json().map((o) => o.id)).to.not.include(Number(pm.environment.get('orderId'))));`,
];

const LOGIN_EXTRA = (varName) => [
  `pm.environment.set('${varName}', pm.response.json().accessToken);`,
  "pm.test('access and refresh tokens returned', () => { const b = pm.response.json(); pm.expect(b.accessToken).to.be.a('string'); pm.expect(b.refreshToken).to.be.a('string'); });",
];

const bearer = (value) => ({
  type: 'bearer',
  bearer: [{ key: 'token', value, type: 'string' }],
});
const AUTH = {
  none: { type: 'noauth' },
  customer: bearer('{{customerToken}}'),
  staff: bearer('{{staffToken}}'),
  restaurant: bearer('{{restaurantToken}}'),
  courier: bearer('{{courierToken}}'),
  stranger: bearer('{{strangerToken}}'),
  tampered: bearer('{{tamperedToken}}'),
  forged: bearer('not.a.signed.token'),
};

// expect: one status code, or an array of codes that are all acceptable.
function req(name, method, url, o = {}) {
  const codes = [].concat(o.expect);
  return {
    name,
    method,
    url,
    auth: AUTH[o.auth ?? 'customer'],
    body: o.body,
    headers: o.headers ?? [],
    pre: o.pre ?? [],
    expect: o.expect,
    extra: o.extra ?? [],
    spec: o.spec ?? true,
    refusal: o.refusal ?? Math.max(...codes) >= 400,
  };
}

function testLines(x) {
  const e = x.expect;
  const codes = [].concat(e);
  const label = Array.isArray(e)
    ? `status is ${e.join(' or ')}`
    : `status is ${e}`;
  const check = Array.isArray(e)
    ? `pm.expect(${JSON.stringify(e)}).to.include(pm.response.code);`
    : `pm.response.to.have.status(${e});`;
  return [
    `pm.test(${JSON.stringify(label)}, () => { ${check} });`,
    ...(Math.max(...codes) >= 400 ? ERROR_SHAPE : []),
    ...x.extra,
  ];
}

function toItem(x) {
  const headers = [...x.headers];
  const request = {
    method: x.method,
    header: headers,
    url: `{{baseUrl}}${x.url}`,
    auth: x.auth,
  };
  if (x.body !== undefined) {
    request.body = {
      mode: 'raw',
      raw: typeof x.body === 'string' ? x.body : JSON.stringify(x.body),
      options: { raw: { language: 'json' } },
    };
    headers.push({ key: 'Content-Type', value: 'application/json' });
  }
  const event = [
    { listen: 'test', script: { type: 'text/javascript', exec: testLines(x) } },
  ];
  if (x.pre.length) {
    event.unshift({
      listen: 'prerequest',
      script: { type: 'text/javascript', exec: x.pre },
    });
  }
  return { name: x.name, request, event };
}

// ---------------------------------------------------------------- 00 Setup
const setup = [
  req(
    'Customer Abebe logs in and saves the customer token',
    'POST',
    '/auth/login',
    {
      auth: 'none',
      body: { email: 'abebe@addiseats.test', password: '{{password}}' },
      expect: 200,
      extra: [
        ...LOGIN_EXTRA('customerToken'),
        "pm.environment.set('refreshToken', pm.response.json().refreshToken);",
      ],
    },
  ),
  req(
    'Stranger Sara logs in and saves the stranger token',
    'POST',
    '/auth/login',
    {
      auth: 'none',
      body: { email: 'sara@addiseats.test', password: '{{password}}' },
      expect: 200,
      extra: LOGIN_EXTRA('strangerToken'),
    },
  ),
  req('Staff Selam logs in and saves the staff token', 'POST', '/auth/login', {
    auth: 'none',
    body: { email: 'selam@addiseats.test', password: '{{password}}' },
    expect: 200,
    extra: LOGIN_EXTRA('staffToken'),
  }),
  req(
    'Restaurant owner Hanna logs in and saves the restaurant token',
    'POST',
    '/auth/login',
    {
      auth: 'none',
      body: { email: 'hanna@addiseats.test', password: '{{password}}' },
      expect: 200,
      extra: LOGIN_EXTRA('restaurantToken'),
    },
  ),
  req(
    'Courier Dawit logs in and saves the courier token',
    'POST',
    '/auth/login',
    {
      auth: 'none',
      body: { email: 'dawit@addiseats.test', password: '{{password}}' },
      expect: 200,
      extra: LOGIN_EXTRA('courierToken'),
    },
  ),
  req(
    'Restaurants are listed and the first two are saved',
    'GET',
    '/restaurants',
    {
      auth: 'none',
      expect: 200,
      extra: [
        'const list = pm.response.json();',
        "pm.test('at least two restaurants exist', () => pm.expect(list.length).to.be.at.least(2));",
        "pm.environment.set('restaurantId', (list[0] || {}).id);",
        "pm.environment.set('otherRestaurantId', (list[1] || {}).id);",
      ],
    },
  ),
  req(
    'Dishes of the first restaurant are listed and one is saved',
    'GET',
    '/dishes?restaurantId={{restaurantId}}',
    {
      auth: 'none',
      expect: 200,
      extra: [
        'const list = pm.response.json();',
        "pm.test('every dish belongs to the restaurant', () => list.forEach((d) => pm.expect(d.restaurantId).to.eql(Number(pm.environment.get('restaurantId')))));",
        "pm.environment.set('dishId', (list[0] || {}).id);",
      ],
    },
  ),
  req(
    'Dishes of the second restaurant are listed and one is saved',
    'GET',
    '/dishes?restaurantId={{otherRestaurantId}}',
    {
      auth: 'none',
      expect: 200,
      extra: [
        'const list = pm.response.json();',
        "pm.environment.set('otherDishId', (list[0] || {}).id);",
      ],
    },
  ),
  req('Customer places the order used by the whole suite', 'POST', '/orders', {
    auth: 'customer',
    body: '{"restaurantId": {{restaurantId}}, "dishIds": [{{dishId}}]}',
    expect: 201,
    extra: [
      'const o = pm.response.json();',
      "pm.environment.set('orderId', o.id);",
      "pm.environment.set('mailPolls', 0);",
      "pm.test('new order is PENDING with a customer id', () => { pm.expect(o.status).to.eql('PENDING'); pm.expect(o.customerId).to.be.a('string'); });",
    ],
  }),
];

// ---------------------------------------------------------------- 01 Authentication
const auth = [
  req(
    'Customer reads their own profile, with roles and no hash',
    'GET',
    '/auth/me',
    {
      auth: 'customer',
      expect: 200,
      extra: [
        "pm.test('roles is customer and no hash or password is shown', () => { const b = pm.response.json(); pm.expect(b.roles).to.eql(['customer']); pm.expect(JSON.stringify(b)).to.not.match(/hash|password/i); });",
      ],
    },
  ),
  req('Profile without a token is refused with 401', 'GET', '/auth/me', {
    auth: 'none',
    expect: 401,
  }),
  req(
    'Registering an email that already exists is refused with 409',
    'POST',
    '/auth/register',
    {
      auth: 'none',
      body: {
        name: 'Duplicate',
        email: 'abebe@addiseats.test',
        password: '{{testPassword}}',
      },
      expect: 409,
    },
  ),
  req(
    'Registering with a short password is refused with 400',
    'POST',
    '/auth/register',
    {
      auth: 'none',
      pre: [FRESH],
      body: { name: 'Short', email: '{{freshEmail}}', password: 'short' },
      expect: 400,
    },
  ),
  req(
    'A new customer registers and no hash comes back',
    'POST',
    '/auth/register',
    {
      auth: 'none',
      pre: [FRESH],
      body: {
        name: 'Test Customer',
        email: '{{freshEmail}}',
        password: '{{testPassword}}',
      },
      expect: 201,
      extra: [
        "pm.test('name, lowercase email, customer role and no hash', () => { const b = pm.response.json(); pm.expect(b.name).to.eql('Test Customer'); pm.expect(b.email).to.eql(pm.environment.get('freshEmail')); pm.expect(b.roles).to.eql(['customer']); pm.expect(JSON.stringify(b)).to.not.match(/hash|password/i); });",
      ],
    },
  ),
  req('Customer refreshes and both tokens rotate', 'POST', '/auth/refresh', {
    auth: 'none',
    body: { refreshToken: '{{refreshToken}}' },
    expect: 200,
    extra: [
      "pm.environment.set('oldRefreshToken', pm.environment.get('refreshToken'));",
      "pm.environment.set('refreshToken', pm.response.json().refreshToken);",
      "pm.environment.set('customerToken', pm.response.json().accessToken);",
    ],
  }),
  req(
    'The rotated-out refresh token is refused with 401',
    'POST',
    '/auth/refresh',
    {
      auth: 'none',
      body: { refreshToken: '{{oldRefreshToken}}' },
      expect: 401,
    },
  ),
];

// ---------------------------------------------------------------- 02 Visibility
const visibility = [
  req('Customer reads their own order', 'GET', '/orders/{{orderId}}', {
    auth: 'customer',
    expect: 200,
    extra: [
      "pm.test('it is the order placed in setup', () => pm.expect(pm.response.json().id).to.eql(Number(pm.environment.get('orderId'))));",
    ],
  }),
  req(
    'Restaurant owner reads the order for their restaurant',
    'GET',
    '/orders/{{orderId}}',
    { auth: 'restaurant', expect: 200 },
  ),
  req('Staff reads any order', 'GET', '/orders/{{orderId}}', {
    auth: 'staff',
    expect: 200,
  }),
  req('Customer list includes the new order', 'GET', '/orders', {
    auth: 'customer',
    expect: 200,
    extra: [
      "pm.test('own list includes the order', () => pm.expect(pm.response.json().map((o) => o.id)).to.include(Number(pm.environment.get('orderId'))));",
    ],
  }),
  req(
    'Courier who is not assigned gets 404 for the order',
    'GET',
    '/orders/{{orderId}}',
    { auth: 'courier', expect: 404 },
  ),
  req('Courier list does not include the order', 'GET', '/orders', {
    auth: 'courier',
    expect: 200,
    refusal: true,
    extra: SAME_LIST_EXCLUDES('courier list excludes the order'),
  }),
  req(
    'Another customer gets 404 for the order, not 403',
    'GET',
    '/orders/{{orderId}}',
    { auth: 'stranger', expect: 404 },
  ),
  req('Another customer list does not include the order', 'GET', '/orders', {
    auth: 'stranger',
    expect: 200,
    refusal: true,
    extra: SAME_LIST_EXCLUDES('another customer list excludes the order'),
  }),
  req(
    'Reading an order without a token is refused with 401',
    'GET',
    '/orders/{{orderId}}',
    { auth: 'none', expect: 401 },
  ),
];

// ---------------------------------------------------------------- 03 Refusals on actions
const refusals = [
  req(
    'Customer cannot set an order status (403, role rule)',
    'PATCH',
    '/orders/{{orderId}}/status',
    {
      auth: 'customer',
      body: { status: 'PREPARING' },
      expect: 403,
    },
  ),
  req(
    'Courier who is not assigned gets 404 when setting status',
    'PATCH',
    '/orders/{{orderId}}/status',
    {
      auth: 'courier',
      body: { status: 'DELIVERED' },
      expect: 404,
    },
  ),
  req(
    'Restaurant cannot jump a PENDING order to DELIVERED (403)',
    'PATCH',
    '/orders/{{orderId}}/status',
    {
      auth: 'restaurant',
      body: { status: 'DELIVERED' },
      expect: 403,
    },
  ),
  req(
    'Restaurant cannot cancel an order (403, customer only)',
    'POST',
    '/orders/{{orderId}}/cancel',
    { auth: 'restaurant', expect: 403 },
  ),
  req(
    'Courier cannot cancel an order (403)',
    'POST',
    '/orders/{{orderId}}/cancel',
    { auth: 'courier', expect: 403 },
  ),
  req(
    'Another customer cannot cancel the order (404)',
    'POST',
    '/orders/{{orderId}}/cancel',
    { auth: 'stranger', expect: 404 },
  ),
  req('Courier cannot place an order (403)', 'POST', '/orders', {
    auth: 'courier',
    body: '{"restaurantId": {{restaurantId}}, "dishIds": [{{dishId}}]}',
    expect: 403,
  }),
  req('Restaurant cannot place an order (403)', 'POST', '/orders', {
    auth: 'restaurant',
    body: '{"restaurantId": {{restaurantId}}, "dishIds": [{{dishId}}]}',
    expect: 403,
  }),
  req('Customer cannot add a dish (403, role rule)', 'POST', '/dishes', {
    auth: 'customer',
    body: '{"name": "Refused", "priceSantim": 1000, "restaurantId": {{restaurantId}}}',
    expect: 403,
  }),
  req(
    'Restaurant cannot add a dish to another restaurant (403)',
    'POST',
    '/dishes',
    {
      auth: 'restaurant',
      body: '{"name": "Refused", "priceSantim": 1000, "restaurantId": {{otherRestaurantId}}}',
      expect: 403,
    },
  ),
  req(
    'Order with a dish from another restaurant is refused (400)',
    'POST',
    '/orders',
    {
      auth: 'customer',
      body: '{"restaurantId": {{restaurantId}}, "dishIds": [{{otherDishId}}]}',
      expect: 400,
    },
  ),
  req(
    'Order for a restaurant that does not exist is refused (400)',
    'POST',
    '/orders',
    {
      auth: 'customer',
      pre: [
        "pm.environment.set('missingRestaurantId', Number(pm.environment.get('restaurantId')) + 100000);",
      ],
      body: '{"restaurantId": {{missingRestaurantId}}, "dishIds": [{{dishId}}]}',
      expect: 400,
    },
  ),
  req(
    'Placing an order without a token is refused with 401',
    'POST',
    '/orders',
    {
      auth: 'none',
      body: '{"restaurantId": {{restaurantId}}, "dishIds": [{{dishId}}]}',
      expect: 401,
    },
  ),
  req(
    'Staff sets an unknown status (400, validation)',
    'PATCH',
    '/orders/{{orderId}}/status',
    {
      auth: 'staff',
      body: { status: 'FLYING' },
      expect: 400,
    },
  ),
];

// ---------------------------------------------------------------- 04 Attacks (Day 63)
const wrongLogin = (n) =>
  n < 6
    ? req(
        `Attack 1: wrong password ${n} of 6 is refused`,
        'POST',
        '/auth/login',
        {
          auth: 'none',
          body: { email: 'abebe@addiseats.test', password: 'wrong-pass-1' },
          expect: [401, 429],
        },
      )
    : req(
        'Attack 1: wrong password 6 of 6 is refused with 429 and Retry-After',
        'POST',
        '/auth/login',
        {
          auth: 'none',
          body: { email: 'abebe@addiseats.test', password: 'wrong-pass-1' },
          expect: 429,
          extra: [
            "pm.test('429 carries Retry-After', () => pm.expect(pm.response.headers.has('Retry-After')).to.be.true);",
          ],
        },
      );

const attacks = [
  wrongLogin(1),
  wrongLogin(2),
  wrongLogin(3),
  wrongLogin(4),
  wrongLogin(5),
  wrongLogin(6),
  req(
    'Attack 2: roles in the registration body is refused (400)',
    'POST',
    '/auth/register',
    {
      auth: 'none',
      pre: [FRESH],
      body: {
        name: 'Mass',
        email: '{{freshEmail}}',
        password: '{{testPassword}}',
        roles: ['staff'],
      },
      expect: 400,
    },
  ),
  req(
    'Attack 3: an object in place of a value is refused (400)',
    'POST',
    '/orders',
    {
      auth: 'customer',
      body: '{"restaurantId": {"$ne": null}, "dishIds": [{{dishId}}]}',
      expect: 400,
    },
  ),
  req(
    'Attack 3b: mass assignment of order status is refused (400)',
    'POST',
    '/orders',
    {
      auth: 'customer',
      body: '{"restaurantId": {{restaurantId}}, "dishIds": [{{dishId}}], "status": "DELIVERED"}',
      expect: 400,
    },
  ),
  req('Attack 4: a 20 KB body is refused (413)', 'POST', '/orders', {
    auth: 'customer',
    body: '{}',
    pre: [
      "pm.request.body.update({ mode: 'raw', raw: JSON.stringify({ note: 'x'.repeat(20000) }) });",
    ],
    expect: 413,
  }),
  req(
    'Attack 5: malformed JSON is refused (400, no stack trace)',
    'POST',
    '/orders',
    {
      auth: 'customer',
      body: '{"restaurantId": ',
      expect: 400,
    },
  ),
  req(
    'Attack 6: a forged token signature is refused (401)',
    'GET',
    '/auth/me',
    { auth: 'forged', expect: 401 },
  ),
  req(
    'Attack 7: a token with a changed role is refused (401)',
    'GET',
    '/probe/staff',
    {
      auth: 'tampered',
      pre: TAMPER,
      expect: 401,
    },
  ),
  req(
    'Attack 8: an unlisted origin gets no Access-Control-Allow-Origin',
    'GET',
    '/probe/health',
    {
      auth: 'none',
      headers: [{ key: 'Origin', value: 'https://evil.example' }],
      expect: 200,
      extra: [
        "pm.test('evil origin gets no CORS header', () => pm.expect(pm.response.headers.has('Access-Control-Allow-Origin')).to.be.false);",
      ],
    },
  ),
  req('Attack 8b: the allowed origin is echoed back', 'GET', '/probe/health', {
    auth: 'none',
    headers: [{ key: 'Origin', value: 'http://localhost:5500' }],
    expect: 200,
    extra: [
      "pm.test('allowed origin is echoed', () => pm.expect(pm.response.headers.get('Access-Control-Allow-Origin')).to.eql('http://localhost:5500'));",
    ],
  }),
  req(
    'Attack 9: no X-Powered-By, and HSTS is present',
    'GET',
    '/probe/health',
    {
      auth: 'none',
      expect: 200,
      extra: [
        "pm.test('X-Powered-By is removed', () => pm.expect(pm.response.headers.has('X-Powered-By')).to.be.false);",
        "pm.test('Strict-Transport-Security is present', () => pm.expect(pm.response.headers.has('Strict-Transport-Security')).to.be.true);",
      ],
    },
  ),
  req(
    'Attack 10: an unknown route is a plain 404 with no stack trace',
    'GET',
    '/does-not-exist',
    {
      auth: 'none',
      expect: 404,
      spec: false,
    },
  ),
];

// ---------------------------------------------------------------- 05 Allowed actions
const allowed = [
  req(
    'Restaurant owner moves the order to PREPARING',
    'PATCH',
    '/orders/{{orderId}}/status',
    {
      auth: 'restaurant',
      body: { status: 'PREPARING' },
      expect: 200,
      extra: [
        "pm.test('status is PREPARING', () => pm.expect(pm.response.json().status).to.eql('PREPARING'));",
      ],
    },
  ),
  req(
    'Customer cannot cancel a PREPARING order (403)',
    'POST',
    '/orders/{{orderId}}/cancel',
    { auth: 'customer', expect: 403 },
  ),
  req(
    'Staff moves the order to DELIVERED',
    'PATCH',
    '/orders/{{orderId}}/status',
    {
      auth: 'staff',
      body: { status: 'DELIVERED' },
      expect: 200,
      extra: [
        "pm.test('status is DELIVERED', () => pm.expect(pm.response.json().status).to.eql('DELIVERED'));",
      ],
    },
  ),
  req('Customer sees the order as DELIVERED', 'GET', '/orders/{{orderId}}', {
    auth: 'customer',
    expect: 200,
    extra: [
      "pm.test('status is DELIVERED', () => pm.expect(pm.response.json().status).to.eql('DELIVERED'));",
    ],
  }),
  req(
    'Customer cannot cancel a DELIVERED order (403)',
    'POST',
    '/orders/{{orderId}}/cancel',
    { auth: 'customer', expect: 403 },
  ),
  req(
    'Restaurant owner adds a dish to their own restaurant',
    'POST',
    '/dishes',
    {
      auth: 'restaurant',
      body: '{"name": "Suite Dish", "priceSantim": 1000, "restaurantId": {{restaurantId}}}',
      expect: 201,
      extra: [
        "pm.test('dish has a numeric id', () => pm.expect(pm.response.json().id).to.be.a('number'));",
      ],
    },
  ),
];

// ---------------------------------------------------------------- 06 Async (Day 67 triage, Day 68 queue)
const asyncChecks = [
  req(
    'Anyone can submit a support message and gets 201 at once',
    'POST',
    '/support-messages',
    {
      auth: 'none',
      body: {
        name: 'Abebe Kebede',
        phone: '0911234567',
        message: 'I was charged twice',
      },
      expect: 201,
      extra: [
        'const b = pm.response.json();',
        "pm.environment.set('supportId', b.id);",
        "pm.environment.set('triagePolls', 0);",
        "pm.test('returned before classification, with PENDING_TRIAGE', () => pm.expect(b.status).to.eql('PENDING_TRIAGE'));",
      ],
    },
  ),
  req(
    'Poll triage until classified',
    'GET',
    '/support-messages/{{supportId}}',
    {
      auth: 'staff',
      expect: 200,
      extra: TRIAGE_POLL,
    },
  ),
  req(
    'Customer cannot read a support message (403, staff only)',
    'GET',
    '/support-messages/{{supportId}}',
    {
      auth: 'customer',
      expect: 403,
    },
  ),
  req('Poll outbox until the order email arrives', 'GET', '/dev/mails', {
    auth: 'none',
    expect: 200,
    extra: MAIL_POLL,
  }),
];

// ---------------------------------------------------------------- build
const folders = [
  [
    '00 Setup',
    'Logs in five seeded users, reads restaurants and dishes, and places one order. Later folders use the values saved here.',
    setup,
  ],
  [
    '01 Authentication',
    'Profile, registration, and refresh-token rotation.',
    auth,
  ],
  [
    '02 Order visibility',
    'Who can read which orders. A stranger gets 404, not 403.',
    visibility,
  ],
  [
    '03 Refusals on actions',
    'Role and ownership refusals for every order and dish action.',
    refusals,
  ],
  [
    '04 Attacks (Day 63)',
    'Ten attacks. Attack 1 runs six wrong logins, so it must run before the login window resets.',
    attacks,
  ],
  [
    '05 Allowed actions',
    'Actions each role may take, and the refusals that follow once an order changes state.',
    allowed,
  ],
  [
    '06 Async checks (Day 67 and 68)',
    'Triage and the confirmation email are checked by polling, not by waiting a fixed time.',
    asyncChecks,
  ],
];

const collection = {
  info: {
    name: 'Addis Eats Day 70 suite',
    schema:
      'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    description:
      'Generated by postman/build-collection.js. Run newman with postman/local.json. See the README section "Test".',
  },
  auth: AUTH.customer,
  item: folders.map(([name, description, items]) => ({
    name,
    description,
    item: items.map(toItem),
  })),
};

function checkAgainstOpenApi(all) {
  if (!fs.existsSync(OPENAPI)) {
    console.error(
      'openapi.json not found. Start the server once in development mode (it writes openapi.json), then run this again.',
    );
    process.exit(1);
  }
  const doc = JSON.parse(fs.readFileSync(OPENAPI, 'utf8'));
  const norm = (p) =>
    p
      .split('?')[0]
      .replace(/\{\{[^}]+\}\}/g, '{id}')
      .replace(/^\/api/, '');
  const specPaths = new Map(
    Object.entries(doc.paths).map(([k, v]) => [k.replace(/^\/api/, ''), v]),
  );
  let missing = 0;
  for (const x of all.filter((x) => x.spec)) {
    const op = specPaths.get(norm(x.url));
    if (!op || !op[x.method.toLowerCase()]) {
      missing++;
      console.error(`not in openapi.json: ${x.method} ${x.url} (${x.name})`);
    }
  }
  if (missing) process.exit(1);
}

const all = folders.flatMap(([, , items]) => items);
checkAgainstOpenApi(all);
fs.writeFileSync(OUT, JSON.stringify(collection, null, 2));

const refusalCount = all.filter((x) => x.refusal).length;
console.log(`wrote ${path.relative(process.cwd(), OUT)}`);
console.log(`requests: ${all.length}`);
console.log(
  `expecting a refusal: ${refusalCount} (${Math.round((refusalCount / all.length) * 100)}%)`,
);
