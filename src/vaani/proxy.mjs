/**
 * वाणी proxy — OpenAI-कॉम्पैटिबल और NVIDIA जैसे providers के लिए पास-थ्रू।
 * वे CORS बंद रखते हैं, इसलिए कॉल यहाँ से आगे भेजी जाती है।
 * कुंजी सर्वर पर सहेजी नहीं जाती — हर अनुरोख में आती है और आगे ही जाती है।
 */
const DEFAULT_ALLOW = [
  'api.openai.com',
  'api.xkiro.com',
  'integrate.api.nvidia.com',
  'generativelanguage.googleapis.com',
  'api.anthropic.com',
];

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, GET, OPTIONS',
  'access-control-allow-headers': 'content-type, authorization',
  'access-control-max-age': '600',
};

const json = (data, status) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS },
  });

export async function handleVaaniProxy(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'bad_json' }, 400);
  }

  const target = String(body.url || '');
  let parsed;
  try {
    parsed = new URL(target);
  } catch {
    return json({ error: 'bad_url' }, 400);
  }
  if (parsed.protocol !== 'https:') return json({ error: 'https_only' }, 400);

  const list = String(env.VAANI_ALLOWLIST || DEFAULT_ALLOW.join(','))
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (!list.includes(parsed.hostname.toLowerCase())) {
    return json({ error: 'host_not_allowed', host: parsed.hostname }, 403);
  }

  const headers = {};
  for (const [k, v] of Object.entries(body.headers || {})) {
    const key = k.toLowerCase();
    if (key === 'host' || key === 'content-length') continue;
    headers[key] = String(v);
  }

  const method = String(body.method || 'POST').toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const upstream = await fetch(parsed.toString(), {
    method,
    headers,
    body: hasBody ? (typeof body.body === 'string' ? body.body : JSON.stringify(body.body || {})) : undefined,
  });

  const out = new Headers(CORS);
  out.set('content-type', upstream.headers.get('content-type') || 'application/json; charset=utf-8');
  out.set('cache-control', 'no-store');
  return new Response(upstream.body, { status: upstream.status, headers: out });
}
