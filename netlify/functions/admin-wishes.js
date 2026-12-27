const { getStore, connectLambda } = require('@netlify/blobs');
const crypto = require('crypto');

function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    },
    body: JSON.stringify(body)
  };
}

function isAuthorized(event) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    return { ok: false, status: 500, error: 'ADMIN_PASSWORD is not configured on the server.' };
  }

  const authHeader = event.headers.authorization || event.headers.Authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) {
    return { ok: false, status: 401, error: 'Unauthorized' };
  }

  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: 'Unauthorized' };
  }

  return { ok: true };
}

async function listFromSupabase() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const res = await fetch(
    `${url.replace(/\/$/, '')}/rest/v1/wishes?select=id,answer,created_at&order=created_at.desc`,
    {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`
      }
    }
  );
  if (!res.ok) {
    throw new Error(`Supabase fetch failed (${res.status})`);
  }
  return res.json();
}

async function deleteFromSupabase(id) {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const res = await fetch(
    `${url.replace(/\/$/, '')}/rest/v1/wishes?id=eq.${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`
      }
    }
  );
  if (!res.ok) {
    throw new Error(`Supabase delete failed (${res.status})`);
  }
}

async function listFromBlobs(event) {
  connectLambda(event);
  const store = getStore('one-last-wish-2026');
  const { blobs } = await store.list({ prefix: 'wish/' });
  const items = await Promise.all(
    blobs.map(async (b) => {
      const data = await store.get(b.key, { type: 'json' });
      return data ? { ...data, _key: b.key } : null;
    })
  );
  return items
    .filter(Boolean)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map(({ _key, ...rest }) => rest);
}

async function deleteFromBlobs(event, id) {
  connectLambda(event);
  const store = getStore('one-last-wish-2026');
  const { blobs } = await store.list({ prefix: 'wish/' });
  const match = blobs.find((b) => b.key.endsWith(`_${id}`));
  if (match) {
    await store.delete(match.key);
  }
}

exports.handler = async (event) => {
  const auth = isAuthorized(event);
  if (!auth.ok) {
    return json(auth.status, { error: auth.error });
  }

  const useSupabase = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

  try {
    if (event.httpMethod === 'GET') {
      const wishes = useSupabase ? await listFromSupabase() : await listFromBlobs(event);
      return json(200, { wishes });
    }

    if (event.httpMethod === 'DELETE') {
      const id = event.queryStringParameters && event.queryStringParameters.id;
      if (!id) {
        return json(400, { error: 'Missing wish id' });
      }
      if (useSupabase) {
        await deleteFromSupabase(id);
      } else {
        await deleteFromBlobs(event, id);
      }
      return json(200, { ok: true });
    }

    return json(405, { error: 'Method not allowed' });
  } catch (err) {
    console.error('Admin function error:', err);
    return json(500, { error: 'Server error while accessing responses.' });
  }
};
