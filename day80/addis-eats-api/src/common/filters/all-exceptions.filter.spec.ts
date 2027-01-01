import { AllExceptionsFilter } from './all-exceptions.filter';

const request = { originalUrl: '/api/orders', headers: { 'x-request-id': 'rid-1' } };

function run(err: unknown): { status: number; body: any } {
  const out: { status: number; body: any } = { status: 0, body: undefined };
  const res: any = {};
  res.status = (s: number) => { out.status = s; return res; };
  res.json = (b: unknown) => { out.body = b; return res; };
  const host: any = { switchToHttp: () => ({ getResponse: () => res, getRequest: () => request }) };
  new AllExceptionsFilter().catch(err, host);
  return out;
}

describe('AllExceptionsFilter: database errors', () => {
  it('P2002 unique violation is 409 in the envelope, with the request id', () => {
    const r = run({ code: 'P2002', meta: { target: ['email'] } });
    expect(r.status).toBe(409);
    expect(r.body.requestId).toBe('rid-1');
  });
  it('P2003 foreign key violation is 400', () => expect(run({ code: 'P2003' }).status).toBe(400));
  it('P2025 record not found is 404', () => expect(run({ code: 'P2025' }).status).toBe(404));
  it('SQLSTATE 23514 check violation is 422', () => expect(run({ code: '23514' }).status).toBe(422));
  it('a check violation reported through Prisma meta is 422', () =>
    expect(run({ code: 'P2010', meta: { code: '23514' } }).status).toBe(422));
  it('an unknown error is a generic 500 that reveals nothing', () => {
    const r = run(new Error('secret internals'));
    expect(r.status).toBe(500);
    expect(JSON.stringify(r.body)).not.toContain('secret internals');
  });
});