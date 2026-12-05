const url = Deno.env.get('SUPABASE_URL');
const publicKey = Deno.env.get('SUPABASE_ANON_KEY');
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: cors });
}

async function accountLocked(email: string, result: string) {
  const response = await fetch(url + '/rest/v1/rpc/hapag_login_attempt', {
    method: 'POST',
    headers: {
      apikey: serviceKey!,
      Authorization: 'Bearer ' + serviceKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ login_email: email, result }),
  });
  if (!response.ok) throw new Error('Could not verify lockout state.');
  return await response.json() === true;
}

Deno.serve(async request => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (request.method !== 'POST') return reply({ code: 'method_not_allowed' }, 405);
  if (!url || !publicKey || !serviceKey) return reply({ code: 'login_unavailable' }, 503);

  try {
    const { email, password } = await request.json();
    if (typeof email !== 'string' || typeof password !== 'string' ||
        !email.includes('@') || email.length > 254 || !password || password.length > 256) {
      return reply({ code: 'invalid_credentials' }, 400);
    }

    if (await accountLocked(email, 'check')) return reply({ code: 'account_locked' }, 403);

    const login = await fetch(url + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: { apikey: publicKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await login.json();

    if (!login.ok) {
      if (data.error_code === 'invalid_credentials' || data.code === 'invalid_credentials') {
        if (await accountLocked(email, 'failure')) return reply({ code: 'account_locked' }, 403);
      }
      return reply({ code: data.error_code || data.code || 'login_unavailable' }, login.status);
    }

    if (await accountLocked(email, 'success')) return reply({ code: 'account_locked' }, 403);
    return reply({ access_token: data.access_token, expires_in: data.expires_in });
  } catch {
    return reply({ code: 'login_unavailable' }, 503);
  }
});
