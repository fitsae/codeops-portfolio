import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = process.cwd();
const BASE = 'http://localhost:3000/api';
const PASS = process.env.PASS ?? '123';
const LOG = process.argv[2] ?? 'server.log';

let fails = 0;
const ok = (m) => console.log('  ok   ' + m);
const bad = (m) => {
  console.log('  FAIL ' + m);
  fails++;
};
const section = (t) => console.log('\n== ' + t + ' ==');

// ---------- Criterion 1: openapi.json ----------
section('Criterion 1 - openapi.json / /docs artifact');
const oasPath = resolve(ROOT, 'openapi.json');
if (!existsSync(oasPath)) {
  bad(
    'openapi.json missing - run: npm run build && node dist/main.js --export-only',
  );
} else {
  const raw = readFileSync(oasPath);
  const spec = JSON.parse(raw.toString('utf8'));
  const paths = Object.keys(spec.paths ?? {});
  const schemas = Object.keys(spec.components?.schemas ?? {});
  console.log(
    `  paths=${paths.length}  schemas=${schemas.length}  bytes=${raw.length}`,
  );
  let noTag = 0,
    noSum = 0,
    thin = 0;
  for (const [, ops] of Object.entries(spec.paths ?? {})) {
    for (const [m, op] of Object.entries(ops)) {
      if (!op.tags?.length) noTag++;
      if (!op.summary) noSum++;
      const rs = Object.keys(op.responses ?? {}).length;
      if (rs < 2 && m !== 'get') thin++;
    }
  }
  noTag
    ? bad(`${noTag} operation(s) without @ApiTags`)
    : ok('every operation has a tag');
  noSum
    ? bad(`${noSum} operation(s) without summary`)
    : ok('every operation has a summary');
  thin
    ? bad(`${thin} write operation(s) document only one response`)
    : ok('write routes document a failure response');
  paths.length < 15
    ? bad(`only ${paths.length} paths - Swagger may not see all controllers`)
    : ok(`${paths.length} paths`);
  schemas.length < 10
    ? bad(`only ${schemas.length} schemas - DTO response types missing`)
    : ok(`${schemas.length} schemas`);
}

// ---------- server reachable ----------
section('Server');
try {
  const r = await fetch(`${BASE}/probe/health`);
  r.ok ? ok(`server up (${r.status})`) : bad(`/probe/health -> ${r.status}`);
} catch {
  bad(
    'server not reachable - start with: npm run start:prod > server.log 2>&1 (in Git Bash, or a second terminal)',
  );
  console.log('\nRESULT: cannot continue to log checks');
  process.exit(1);
}

async function login(email) {
  const r = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASS }),
  });
  if (!r.ok) throw new Error(`login ${email} -> ${r.status}`);
  return (await r.json()).accessToken;
}

// ---------- Criterion 2: reqId trace ----------
section('Criterion 2 - one reqId in five log lines');
try {
  const token = await login('abebe@addiseats.test');
  const r = await fetch(`${BASE}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ restaurantId: 1, dishIds: [1] }),
  });
  const reqId = r.headers.get('x-request-id');
  if (!r.ok) bad(`POST /orders -> ${r.status}`);
  else ok(`order placed (${r.status}) reqId=${reqId ?? 'MISSING'}`);
  if (!reqId) {
    bad(
      'no x-request-id response header - request-id middleware / logging interceptor not applied',
    );
  } else {
    await new Promise((res) => setTimeout(res, 2500)); // let the worker finish
    const logPath = resolve(ROOT, LOG);
    if (!existsSync(logPath)) {
      bad(
        `log file ${LOG} not found - start server with: npm run start:prod > server.log 2>&1`,
      );
    } else {
      const lines = readFileSync(logPath, 'utf8')
        .split(/\r?\n/)
        .filter((l) => l.includes(reqId));
      console.log(`  lines containing reqId: ${lines.length}`);
      const has = (re) => lines.some((l) => re.test(l));
      has(/"msg"\s*:\s*"request"/)
        ? ok('"request" line')
        : bad('no "request" line for this reqId');
      has(/order created/)
        ? ok('"order created" line')
        : bad('no "order created" line - orders.service logging not applied');
      has(/"msg"\s*:\s*"response"/)
        ? ok('"response" line')
        : bad('no "response" line');
      has(/job queued/)
        ? ok('"job queued" line')
        : bad(
            'no "job queued" line - notifications.service reqId/log not applied',
          );
      has(/job completed/)
        ? ok('"job completed" line')
        : bad(
            'no "job completed" line - notifications.processor log not applied',
          );
      lines.length >= 5
        ? ok(`${lines.length} lines (need >= 5)`)
        : bad(`only ${lines.length} lines for this reqId (need >= 5)`);
    }
  }
} catch (e) {
  bad('order trace failed: ' + e.message);
}

// ---------- Criterion 3: redaction ----------
section('Criterion 3 - no token or address in log');
{
  const logPath = resolve(ROOT, LOG);
  if (!existsSync(logPath)) bad(`log file ${LOG} not found`);
  else {
    const content = readFileSync(logPath, 'utf8');
    const hits = content.split(/\r?\n/).filter((l) => /eyJ|@|\+251/.test(l));
    if (hits.length === 0) ok('no eyJ / @ / +251 in log');
    else {
      bad(`${hits.length} line(s) match eyJ|@|+251`);
      for (const h of hits.slice(0, 5)) console.log('    ' + h.slice(0, 220));
      console.log(
        '    fix: apply logger.config.ts redaction and remove maskEmail log in notifications.processor.ts',
      );
    }
  }
}

// ---------- Criterion 5: DESIGN.md Section 7 ----------
section('Criterion 5 - DESIGN.md Section 7 zero rows');
const designPath = resolve(ROOT, 'DESIGN.md');
if (!existsSync(designPath)) bad('DESIGN.md missing');
else {
  const lines = readFileSync(designPath, 'utf8').split(/\r?\n/);
  const start = lines.findIndex((l) => /^##\s*7[.\s]/.test(l));
  if (start === -1) bad('no "## 7" heading in DESIGN.md');
  else {
    let end = start + 1;
    while (end < lines.length && !/^##\s/.test(lines[end])) end++;
    const sect = lines.slice(start, end).join('\n');
    console.log('  --- section excerpt ---');
    console.log(
      sect
        .split(/\r?\n/)
        .slice(0, 12)
        .map((l) => '  ' + l)
        .join('\n'),
    );
    const zero = /open rows:\s*0/i.test(sect) || /0 open rows/i.test(sect);
    const dataRows = sect
      .split(/\r?\n/)
      .filter(
        (l) =>
          l.trim().startsWith('|') &&
          /\|/.test(l) &&
          !/^\|\s*[-: ]+\|/.test(l) &&
          !/This document says/i.test(l) &&
          !/^\|\s*#\s*\|/i.test(l),
      );
    if (zero) ok('Section 7 says "Open rows: 0"');
    else if (dataRows.length === 0) ok('Section 7 has no data rows');
    else
      bad(
        `Section 7 still has ${dataRows.length} data row(s) - strike through or move to GAPS.md`,
      );
  }
}

console.log('\n========================================');
console.log(
  fails === 0
    ? 'PASS - criteria 1, 2, 3, 5 verified'
    : `FAIL - ${fails} check(s)`,
);
console.log(
  'Criteria 4 (silent README test) and 6 (rehearsal under 10 min) must be done by a human and recorded.',
);
process.exit(fails === 0 ? 0 : 1);
