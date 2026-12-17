import { api, ApiError, API_URL } from '@/lib/api';
import { useSession } from '@/store/session';

type Init = { method: string; headers: Record<string, string>; body?: string };

const fetchMock = jest.fn();
const realFetch = global.fetch;
const realSignOut = useSession.getState().signOut;

function respond(status: number, data?: unknown) {
  fetchMock.mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    json: data === undefined ? () => Promise.reject(new SyntaxError('no body')) : () => Promise.resolve(data),
  });
}
const call = (i = 0) => fetchMock.mock.calls[i] as [string, Init];

beforeAll(() => { global.fetch = fetchMock as unknown as typeof fetch; });
afterAll(() => { global.fetch = realFetch; });
beforeEach(() => {
  fetchMock.mockReset();
  useSession.setState({ token: null, signOut: realSignOut });
});

describe('lib/api', () => {
  it('API_URL has no trailing slash', () => {
    expect(API_URL).toMatch(/^https?:\/\//);
    expect(API_URL.endsWith('/')).toBe(false);
  });

  it('GET without a token sends no auth / content-type headers and no body', async () => {
    respond(200, { id: 'u1' });
    await expect(api.me.get()).resolves.toEqual({ id: 'u1' });
    const [url, init] = call();
    expect(url).toBe(`${API_URL}/v1/me`);
    expect(init.method).toBe('GET');
    expect(init.headers).toEqual({});
    expect(init.body).toBeUndefined();
  });

  it('adds Authorization: Bearer <token> when the session holds a token', async () => {
    useSession.getState().setToken('tok-123');
    respond(200, []);
    await api.tickets.list();
    expect(call()[1].headers).toEqual({ Authorization: 'Bearer tok-123' });
  });

  it('POST sends a JSON body with Content-Type', async () => {
    useSession.getState().setToken('t');
    respond(200, { id: 'L1' });
    const b = { doorId: 'd1', dateIdx: 2, body: 'Salom, men…' };
    await api.letters.send(b);
    const [url, init] = call();
    expect(url).toBe(`${API_URL}/v1/letters`);
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ 'Content-Type': 'application/json', Authorization: 'Bearer t' });
    expect(JSON.parse(init.body!)).toEqual(b);
  });

  it('POST without an explicit body sends {}', async () => {
    respond(200, {});
    await api.letters.open('L 1');
    const [url, init] = call();
    expect(url).toBe(`${API_URL}/v1/letters/L 1/open`);
    expect(init.body).toBe('{}');
  });

  it('uses PATCH and DELETE for update / remove', async () => {
    respond(200, {});
    respond(200, { ok: true });
    await api.me.update({ name: 'Ali' } as never);
    await api.cards.remove('c9');
    expect(call(0)[1]).toMatchObject({ method: 'PATCH', body: JSON.stringify({ name: 'Ali' }) });
    expect(call(1)[0]).toBe(`${API_URL}/v1/cards/c9`);
    expect(call(1)[1]).toMatchObject({ method: 'DELETE', body: undefined, headers: {} });
  });

  it('builds the doors query string, skipping empty values and encoding', async () => {
    respond(200, []);
    respond(200, []);
    await api.doors.list({ type: 'job', tag: undefined, q: 'oshxona & tun', sort: 'pay' });
    await api.doors.list();
    expect(call(0)[0]).toBe(`${API_URL}/v1/doors?type=job&q=oshxona%20%26%20tun&sort=pay`);
    expect(call(1)[0]).toBe(`${API_URL}/v1/doors`);
  });

  it('throws ApiError with the server error message and status on non-2xx', async () => {
    respond(422, { error: 'Kod notoʻgʻri' });
    const err = await api.auth.verify({ phone: '+998901234567', code: '0000' }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toBeInstanceOf(Error);
    expect(err.status).toBe(422);
    expect(err.message).toBe('Kod notoʻgʻri');
  });

  it('falls back to a generic message when the error body has no `error` or is not JSON', async () => {
    respond(500, { message: 'boom' });
    respond(502);
    await expect(api.me.get()).rejects.toMatchObject({ status: 500, message: 'Xatolik yuz berdi' });
    await expect(api.me.get()).rejects.toMatchObject({ status: 502, message: 'Xatolik yuz berdi' });
  });

  it('maps a network failure to ApiError(0, offline message)', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
    const err = await api.doors.get('d1').catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 0, message: 'Internet aloqasi yoʻq' });
  });

  it('signs out on 401 while holding a token', async () => {
    useSession.getState().setToken('expired');
    const signOut = jest.spyOn(useSession.getState(), 'signOut');
    respond(401, { error: 'Sessiya tugadi' });
    await expect(api.me.get()).rejects.toMatchObject({ status: 401, message: 'Sessiya tugadi' });
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(useSession.getState().token).toBeNull();
    signOut.mockRestore();
  });

  it('does not sign out on 401 without a token, or on other statuses', async () => {
    const signOut = jest.fn();
    useSession.setState({ signOut });
    respond(401, { error: 'Kirish kerak' });
    await expect(api.me.get()).rejects.toBeInstanceOf(ApiError);

    useSession.setState({ token: 'tok' });
    respond(403, { error: 'Taqiqlangan' });
    await expect(api.me.get()).rejects.toMatchObject({ status: 403 });
    expect(signOut).not.toHaveBeenCalled();
    expect(useSession.getState().token).toBe('tok');
  });
});
