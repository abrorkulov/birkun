/**
 * SMS delivery. Uses Eskiz.uz when ESKIZ_EMAIL / ESKIZ_PASSWORD are set,
 * otherwise runs in dev mode: the code is returned to the client so the
 * app can be tested without an SMS provider.
 */
let eskizToken: string | null = null;

export const smsEnabled = () => !!(process.env.ESKIZ_EMAIL && process.env.ESKIZ_PASSWORD);

async function eskizLogin() {
  const form = new FormData();
  form.set('email', process.env.ESKIZ_EMAIL!);
  form.set('password', process.env.ESKIZ_PASSWORD!);
  const r = await fetch('https://notify.eskiz.uz/api/auth/login', { method: 'POST', body: form });
  if (!r.ok) throw new Error('Eskiz login failed: ' + r.status);
  const j = (await r.json()) as { data?: { token?: string } };
  eskizToken = j.data?.token ?? null;
  if (!eskizToken) throw new Error('Eskiz login: no token');
}

export async function sendSms(phone: string, text: string) {
  if (!smsEnabled()) return;
  if (!eskizToken) await eskizLogin();
  const send = async () => {
    const form = new FormData();
    form.set('mobile_phone', phone.replace('+', ''));
    form.set('message', text);
    form.set('from', process.env.ESKIZ_FROM || '4546');
    return fetch('https://notify.eskiz.uz/api/message/sms/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${eskizToken}` },
      body: form,
    });
  };
  let r = await send();
  if (r.status === 401) { await eskizLogin(); r = await send(); }
  if (!r.ok) throw new Error('SMS send failed: ' + r.status);
}
