import { readFileSync, writeFileSync } from 'node:fs';

const file = 'DESIGN.md';
let text = readFileSync(file, 'utf8');

const start = text.indexOf('## 7 Known divergences');
const checks = text.indexOf('## Checks', start);
if (start === -1 || checks === -1) {
  console.error('Could not find Section 7 or ## Checks in DESIGN.md');
  process.exit(1);
}

const newSection = `## 7 Known divergences

**Open rows: 0.**

All twelve Day 71 divergences are resolved. No open row remains in this document.

- Resolved by code (struck through): row 8 — \`PATCH /dishes/:id\` and \`GET /restaurants/:id/dishes\` now exist (Day 73); row 9 — refused HTTP requests are logged with their status code and path by \`AllExceptionsFilter\`; row 10 — request bodies are not logged.
- Resolved by document correction (the design was aspirational; the code is now the recorded behaviour): row 4 — cancel returns \`201\`; row 5 — collections return bare arrays, not \`Page<T>\`; row 6 — a missing upload file returns \`422\`; row 7 — no create route sets a \`Location\` header (Day 70 standard accepts this).
- Moved to \`GAPS.md\` (not built or deliberately refused): rows 1, 2, 3, 11, 12, plus the Module 4 in-memory persistence limitation.

`;

text = text.slice(0, start) + newSection + text.slice(checks);

text = text.replace(
  /- Divergences: section 7 has 12 dated rows\./,
  '- Divergences: section 7 has 0 open rows (history in GAPS.md).',
);

// Correct the aspirational claims if they appear outside Section 7.
text = text.replace(/Cancel returns 200/g, 'Cancel returns 201');
text = text.replace(
  /Every collection returns `Page<T>`/g,
  'Collections return bare arrays',
);
text = text.replace(
  /A missing upload file returns 400/g,
  'A missing upload file returns 422',
);
text = text.replace(
  /A create returns a `Location` header \(Day 57 rule\)/g,
  'A create returns no `Location` header (Day 70 standard accepts this)',
);
text = text.replace(
  /Refused HTTP requests are logged with their reason/g,
  'Refused HTTP requests are logged with their status code and path',
);

writeFileSync(file, text);
console.log('DESIGN.md Section 7 rewritten: Open rows: 0');
