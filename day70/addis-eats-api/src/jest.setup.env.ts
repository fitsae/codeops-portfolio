// Test-only values. The config module validates at import, so these must exist before any test file loads.
process.env.JWT_ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET ?? 'test-access-secret-not-for-production';
process.env.JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET ?? 'test-refresh-secret-not-for-production';
process.env.SEED_PASSWORD = process.env.SEED_PASSWORD ?? 'test-seed-password';
